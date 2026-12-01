import { MongoClient, Db, Document, Collection } from "mongodb";
import { env } from "./env.js";

interface GlobalMongoCache {
  client: MongoClient | null;
  database: Db | null;
  connectPromise: Promise<Db | null> | null;
  connected: boolean;
  indexesReady: boolean;
  lastError: string | null;
  lastFailedAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __eloraMongoCache: GlobalMongoCache | undefined;
}

const mongoCache: GlobalMongoCache =
  globalThis.__eloraMongoCache ??
  (globalThis.__eloraMongoCache = {
    client: null,
    database: null,
    connectPromise: null,
    connected: false,
    indexesReady: false,
    lastError: null,
    lastFailedAt: 0
  });

const MONGO_RETRY_COOLDOWN_MS = env.isProduction ? 5_000 : 30_000;

const isServerlessRuntime = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.FUNCTION_TARGET
);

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
 * Creates all required MongoDB indexes idempotently once per warm container.
 */
export async function ensureIndexes(db: Db): Promise<void> {
  if (mongoCache.indexesReady) return;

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

  mongoCache.indexesReady = true;
}

/**
 * Connects the globally cached pooled MongoClient and initializes startup indexes once.
 * Reuses the warm connection across serverless invocations (Vercel) and long-lived servers (Render).
 * In production, throws if MongoDB is unavailable.
 */
export async function connectMongo(): Promise<Db | null> {
  if (mongoCache.database && mongoCache.connected) return mongoCache.database;
  if (!env.MONGODB_URI) {
    if (env.isProduction) {
      throw new Error("MONGODB_URI is required in production");
    }
    return null;
  }
  if (mongoCache.connectPromise) return mongoCache.connectPromise;

  // Fail fast if a recent connection attempt just failed so requests don't stall 3-5s each
  if (
    mongoCache.lastFailedAt > 0 &&
    Date.now() - mongoCache.lastFailedAt < MONGO_RETRY_COOLDOWN_MS
  ) {
    if (env.isProduction) {
      throw new Error(mongoCache.lastError || "MongoDB temporarily unavailable");
    }
    return null;
  }

  mongoCache.connectPromise = (async () => {
    let mongoClient: MongoClient | null = null;
    try {
      mongoClient = new MongoClient(env.MONGODB_URI, {
        maxPoolSize: isServerlessRuntime ? 10 : 25,
        minPoolSize: isServerlessRuntime ? 0 : 2,
        maxIdleTimeMS: isServerlessRuntime ? 30_000 : 60_000,
        serverSelectionTimeoutMS: isServerlessRuntime ? 3500 : env.isProduction ? 5000 : 2000,
        connectTimeoutMS: isServerlessRuntime ? 3500 : env.isProduction ? 5000 : 2000,
        socketTimeoutMS: 10_000,
        compressors: ["zlib"]
      });

      await mongoClient.connect();
      const db = mongoClient.db(env.MONGODB_DB_NAME);
      await db.command({ ping: 1 });

      mongoCache.client = mongoClient;
      mongoCache.database = db;
      mongoCache.connected = true;
      mongoCache.lastError = null;
      mongoCache.lastFailedAt = 0;

      console.log(
        `[MongoDB] Connected (${isServerlessRuntime ? "serverless-cached" : "pooled"}) to database "${env.MONGODB_DB_NAME}"`
      );
      // Run index creation in background so cold starts respond immediately
      void ensureIndexes(db).catch((idxErr) => {
        console.warn("[MongoDB] Background index init warning:", idxErr?.message || idxErr);
      });
      return db;
    } catch (err: any) {
      if (mongoClient) {
        await mongoClient.close().catch(() => {});
      }
      mongoCache.client = null;
      mongoCache.connected = false;
      mongoCache.database = null;
      mongoCache.lastError = err?.message || "MongoDB connection failed";
      mongoCache.lastFailedAt = Date.now();
      console.warn(`[MongoDB] Connection failed: ${mongoCache.lastError}`);
      if (env.isProduction) {
        throw err;
      }
      return null;
    } finally {
      mongoCache.connectPromise = null;
    }
  })();

  return mongoCache.connectPromise;
}

export function getMongoClient(): MongoClient | null {
  return mongoCache.connected ? mongoCache.client : null;
}

export function getMongoDbSync(): Db | null {
  return mongoCache.connected ? mongoCache.database : null;
}

export async function getMongoDb(): Promise<Db | null> {
  if (mongoCache.database && mongoCache.connected) return mongoCache.database;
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
  if (!mongoCache.database || !mongoCache.connected) return null;
  return mongoCache.database.collection<T>(name);
}

export function isMongoConnected(): boolean {
  return mongoCache.connected && Boolean(mongoCache.database);
}

export async function pingMongo(): Promise<{ ok: boolean; latencyMs: number | null; error?: string }> {
  if (!mongoCache.database || !mongoCache.connected) {
    return {
      ok: false,
      latencyMs: null,
      error: mongoCache.lastError || (env.MONGODB_URI ? "Not connected" : "MONGODB_URI not configured")
    };
  }
  const start = Date.now();
  try {
    await mongoCache.database.command({ ping: 1 });
    return { ok: true, latencyMs: Date.now() - start };
  } catch (err: any) {
    mongoCache.connected = false;
    mongoCache.lastError = err?.message || "Ping failed";
    return { ok: false, latencyMs: null, error: mongoCache.lastError };
  }
}

export async function getDbHealth() {
  const ping = await pingMongo();
  return {
    connected: ping.ok,
    dbName: env.MONGODB_DB_NAME,
    indexesReady: mongoCache.indexesReady,
    latencyMs: ping.latencyMs,
    mode: ping.ok ? "mongodb" : env.isProduction ? "disconnected" : "local-dev-fallback",
    ...(ping.error && !env.isProduction ? { notice: ping.error } : {})
  };
}

export async function closeMongo(): Promise<void> {
  if (mongoCache.client) {
    try {
      await mongoCache.client.close();
      console.log("[MongoDB] Connection pool closed gracefully");
    } catch (err) {
      console.error("[MongoDB] Error closing connection:", err);
    } finally {
      mongoCache.client = null;
      mongoCache.database = null;
      mongoCache.connectPromise = null;
      mongoCache.connected = false;
      mongoCache.indexesReady = false;
    }
  }
}
