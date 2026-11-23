import { MongoClient, Db, Document, Collection } from "mongodb";
import { env } from "./env.js";

interface GlobalMongoCache {
  client?: MongoClient | null;
  database?: Db | null;
  connectPromise?: Promise<Db | null> | null;
  indexesReady?: boolean;
  lastError?: string | null;
}

const g = globalThis as typeof globalThis & {
  __mongoCache?: GlobalMongoCache;
};

if (!g.__mongoCache) {
  g.__mongoCache = {
    client: null,
    database: null,
    connectPromise: null,
    indexesReady: false,
    lastError: null
  };
}

let client: MongoClient | null = g.__mongoCache.client ?? null;
let database: Db | null = g.__mongoCache.database ?? null;
let connectPromise: Promise<Db | null> | null = g.__mongoCache.connectPromise ?? null;
let connected = Boolean(client && database);
let indexesReady = g.__mongoCache.indexesReady ?? false;
let lastError: string | null = g.__mongoCache.lastError ?? null;
let lastConnectFailureTime = 0;
const RETRY_COOLDOWN_MS = 20_000;

export const COLLECTIONS = {
  products: "products",
  categories: "categories",
  orders: "orders",
  payments: "payments",
  coupons: "coupons",
  siteConfig: "siteConfig",
  banners: "banners",
  adBoards: "adBoards",
  reviews: "reviews",
  productQuestions: "productQuestions",
  chats: "chats",
  chatMessages: "chatMessages",
  returns: "returns",
  notifications: "notifications",
  shops: "shops",
  adminRoles: "adminRoles",
  auditLogs: "auditLogs",
  wishlists: "wishlists",
  carts: "carts",
  users: "users",
  rateLimits: "rateLimits"
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

const UNIQUE_ID_COLLECTIONS: CollectionName[] = [
  COLLECTIONS.products,
  COLLECTIONS.categories,
  COLLECTIONS.orders,
  COLLECTIONS.payments,
  COLLECTIONS.coupons,
  COLLECTIONS.siteConfig,
  COLLECTIONS.banners,
  COLLECTIONS.adBoards,
  COLLECTIONS.reviews,
  COLLECTIONS.productQuestions,
  COLLECTIONS.chats,
  COLLECTIONS.chatMessages,
  COLLECTIONS.returns,
  COLLECTIONS.notifications,
  COLLECTIONS.shops,
  COLLECTIONS.adminRoles,
  COLLECTIONS.auditLogs,
  COLLECTIONS.wishlists,
  COLLECTIONS.carts
];

/**
 * Creates all required MongoDB indexes idempotently at startup.
 */
export async function ensureIndexes(db: Db): Promise<void> {
  if (indexesReady || g.__mongoCache?.indexesReady) return;

  const indexTasks: Promise<unknown>[] = [
    // Unique string `id` indexes across domain collections
    ...UNIQUE_ID_COLLECTIONS.map((col) =>
      db
        .collection(col)
        .createIndex({ id: 1 }, { unique: true, sparse: true, name: `${col}_id_unique` })
    ),

    // Products: category filter + full-text search
    db
      .collection(COLLECTIONS.products)
      .createIndex({ category: 1, status: 1, isDeleted: 1 }, { name: "products_category_status" }),
    db
      .collection(COLLECTIONS.products)
      .createIndex(
        { name: "text", description: "text", brand: "text", category: "text" },
        { name: "products_search_text" }
      ),

    // Orders: user lookup + chronological sorting + status filtering
    db
      .collection(COLLECTIONS.orders)
      .createIndex({ userId: 1, createdAt: -1 }, { name: "orders_user_created" }),
    db
      .collection(COLLECTIONS.orders)
      .createIndex({ createdAt: -1 }, { name: "orders_created_desc" }),
    db
      .collection(COLLECTIONS.orders)
      .createIndex({ status: 1, createdAt: -1 }, { name: "orders_status_created" }),

    // Users: unique email
    db
      .collection(COLLECTIONS.users)
      .createIndex({ email: 1 }, { unique: true, sparse: true, name: "users_email_unique" }),

    // Coupons: unique uppercase code
    db
      .collection(COLLECTIONS.coupons)
      .createIndex({ code: 1 }, { unique: true, sparse: true, name: "coupons_code_unique" }),

    // Chat messages: chat thread lookup
    db
      .collection(COLLECTIONS.chatMessages)
      .createIndex({ chatId: 1, createdAt: 1 }, { name: "chatMessages_chat_created" }),

    // Reviews: product moderation & listing
    db
      .collection(COLLECTIONS.reviews)
      .createIndex({ productId: 1, status: 1, createdAt: -1 }, { name: "reviews_product_status" }),

    // Product Q&A
    db
      .collection(COLLECTIONS.productQuestions)
      .createIndex({ productId: 1, createdAt: -1 }, { name: "questions_product_created" }),

    // Payments: order & transaction lookup
    db
      .collection(COLLECTIONS.payments)
      .createIndex({ orderId: 1 }, { name: "payments_orderId" }),
    db
      .collection(COLLECTIONS.payments)
      .createIndex({ transactionId: 1 }, { sparse: true, name: "payments_transactionId" }),

    // Notifications & Audit Logs
    db
      .collection(COLLECTIONS.notifications)
      .createIndex({ userId: 1, createdAt: -1 }, { name: "notifications_user_created" }),
    db
      .collection(COLLECTIONS.auditLogs)
      .createIndex({ createdAt: -1 }, { name: "auditLogs_created_desc" }),

    // Distributed rate-limit buckets with automatic TTL expiry
    db
      .collection(COLLECTIONS.rateLimits)
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "rateLimits_ttl" }),
    db
      .collection(COLLECTIONS.rateLimits)
      .createIndex({ key: 1 }, { unique: true, name: "rateLimits_key_unique" })
  ];

  const results = await Promise.allSettled(indexTasks);
  const failures = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
  if (failures.length > 0) {
    console.warn(
      `[MongoDB] ${failures.length} index(es) reported warnings:`,
      failures.map((f) => f.reason?.message || String(f.reason))
    );
  } else {
    console.log(`[MongoDB] Startup indexes verified (${indexTasks.length} indexes)`);
  }

  indexesReady = true;
  if (g.__mongoCache) {
    g.__mongoCache.indexesReady = true;
  }
}

/**
 * Connects the shared pooled MongoClient and initializes startup indexes.
 * In production, throws if MongoDB is unavailable.
 * Caches client and database on globalThis for reuse across serverless invocations.
 */
export async function connectMongo(): Promise<Db | null> {
  const cachedDb = g.__mongoCache?.database || database;
  const cachedClient = g.__mongoCache?.client || client;
  if (cachedDb && cachedClient) {
    client = cachedClient;
    database = cachedDb;
    connected = true;
    return cachedDb;
  }
  if (!env.MONGODB_URI) {
    return null;
  }
  // If recent connection attempt failed within cooldown, do not hang serverless invocation
  if (Date.now() - lastConnectFailureTime < RETRY_COOLDOWN_MS) {
    return null;
  }
  if (g.__mongoCache?.connectPromise) return g.__mongoCache.connectPromise;
  if (connectPromise) return connectPromise;

  const promise = (async () => {
    try {
      const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
      const mongoClient = new MongoClient(env.MONGODB_URI, {
        maxPoolSize: isServerless ? 10 : 20,
        minPoolSize: isServerless ? 0 : 2,
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 5000,
        maxIdleTimeMS: isServerless ? 15000 : 60000
      });

      await mongoClient.connect();
      const db = mongoClient.db(env.MONGODB_DB_NAME);
      await db.command({ ping: 1 });

      client = mongoClient;
      database = db;
      connected = true;
      lastError = null;

      if (g.__mongoCache) {
        g.__mongoCache.client = mongoClient;
        g.__mongoCache.database = db;
        g.__mongoCache.lastError = null;
      }

      console.log(`[MongoDB] Connected (pooled, cached) to database "${env.MONGODB_DB_NAME}"`);
      await ensureIndexes(db).catch((idxErr) => {
        console.warn("[MongoDB] Index setup warning:", idxErr?.message || idxErr);
      });
      return db;
    } catch (err: any) {
      connected = false;
      database = null;
      lastConnectFailureTime = Date.now();
      lastError = err?.message || "MongoDB connection failed";
      if (g.__mongoCache) {
        g.__mongoCache.client = null;
        g.__mongoCache.database = null;
        g.__mongoCache.lastError = lastError;
      }
      console.warn(`[MongoDB] Connection failed: ${lastError}`);
      return null;
    } finally {
      connectPromise = null;
      if (g.__mongoCache) {
        g.__mongoCache.connectPromise = null;
      }
    }
  })();

  connectPromise = promise;
  if (g.__mongoCache) {
    g.__mongoCache.connectPromise = promise;
  }
  return promise;
}

export function getMongoClient(): MongoClient | null {
  return g.__mongoCache?.client || (connected ? client : null);
}

export function getMongoDbSync(): Db | null {
  return g.__mongoCache?.database || (connected ? database : null);
}

export async function getMongoDb(): Promise<Db | null> {
  const existing = g.__mongoCache?.database || (database && connected ? database : null);
  if (existing) return existing;
  return connectMongo();
}

export async function requireMongoDb(): Promise<Db> {
  const db = await getMongoDb();
  if (!db) {
    throw new Error("MongoDB is not connected");
  }
  return db;
}

export function getCollection<T extends Document = Document>(name: CollectionName | string): Collection<T> | null {
  const db = g.__mongoCache?.database || database;
  if (!db) return null;
  return db.collection<T>(name);
}

export function isMongoConnected(): boolean {
  return Boolean(
    (g.__mongoCache?.client && g.__mongoCache?.database) ||
    (connected && Boolean(database))
  );
}

export async function pingMongo(): Promise<{ ok: boolean; latencyMs: number | null; error?: string }> {
  const db = g.__mongoCache?.database || database;
  if (!db || !isMongoConnected()) {
    return {
      ok: false,
      latencyMs: null,
      error: lastError || (env.MONGODB_URI ? "Not connected" : "MONGODB_URI not configured")
    };
  }
  const start = Date.now();
  try {
    await db.command({ ping: 1 });
    return { ok: true, latencyMs: Date.now() - start };
  } catch (err: any) {
    connected = false;
    lastError = err?.message || "Ping failed";
    if (g.__mongoCache) {
      g.__mongoCache.lastError = lastError;
    }
    return { ok: false, latencyMs: null, error: lastError };
  }
}

export async function getDbHealth() {
  const ping = await pingMongo();
  return {
    connected: ping.ok,
    dbName: env.MONGODB_DB_NAME,
    indexesReady: Boolean(indexesReady || g.__mongoCache?.indexesReady),
    latencyMs: ping.latencyMs,
    mode: ping.ok ? "mongodb" : env.isProduction ? "disconnected" : "local-dev-fallback",
    ...(ping.error && !env.isProduction ? { notice: ping.error } : {})
  };
}

export async function closeMongo(): Promise<void> {
  const targetClient = g.__mongoCache?.client || client;
  if (targetClient) {
    try {
      await targetClient.close();
      console.log("[MongoDB] Connection pool closed gracefully");
    } catch (err) {
      console.error("[MongoDB] Error closing connection:", err);
    } finally {
      client = null;
      database = null;
      connected = false;
      indexesReady = false;
      if (g.__mongoCache) {
        g.__mongoCache.client = null;
        g.__mongoCache.database = null;
        g.__mongoCache.connectPromise = null;
        g.__mongoCache.indexesReady = false;
        g.__mongoCache.lastError = null;
      }
    }
  }
}
