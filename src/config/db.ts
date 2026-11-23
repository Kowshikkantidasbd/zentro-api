import { MongoClient, Db, Document, Collection } from "mongodb";
import { env } from "./env.js";

let client: MongoClient | null = null;
let database: Db | null = null;
let connectPromise: Promise<Db | null> | null = null;
let connected = false;
let indexesReady = false;
let lastError: string | null = null;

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
  if (indexesReady) return;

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
}

/**
 * Connects the shared pooled MongoClient and initializes startup indexes.
 * In production, throws if MongoDB is unavailable.
 */
export async function connectMongo(): Promise<Db | null> {
  if (database && connected) return database;
  if (!env.MONGODB_URI) {
    if (env.isProduction) {
      throw new Error("MONGODB_URI is required in production");
    }
    return null;
  }
  if (connectPromise) return connectPromise;

  connectPromise = (async () => {
    try {
      const mongoClient = new MongoClient(env.MONGODB_URI, {
        maxPoolSize: 20,
        minPoolSize: 2,
        serverSelectionTimeoutMS: env.isProduction ? 8000 : 3000,
        connectTimeoutMS: env.isProduction ? 8000 : 3000
      });

      await mongoClient.connect();
      const db = mongoClient.db(env.MONGODB_DB_NAME);
      await db.command({ ping: 1 });

      client = mongoClient;
      database = db;
      connected = true;
      lastError = null;

      console.log(`[MongoDB] Connected (pooled) to database "${env.MONGODB_DB_NAME}"`);
      await ensureIndexes(db);
      return db;
    } catch (err: any) {
      connected = false;
      database = null;
      lastError = err?.message || "MongoDB connection failed";
      console.warn(`[MongoDB] Connection failed: ${lastError}`);
      if (env.isProduction) {
        throw err;
      }
      return null;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}

export function getMongoClient(): MongoClient | null {
  return connected ? client : null;
}

export function getMongoDbSync(): Db | null {
  return connected ? database : null;
}

export async function getMongoDb(): Promise<Db | null> {
  if (database && connected) return database;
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
  if (!database || !connected) return null;
  return database.collection<T>(name);
}

export function isMongoConnected(): boolean {
  return connected && Boolean(database);
}

export async function pingMongo(): Promise<{ ok: boolean; latencyMs: number | null; error?: string }> {
  if (!database || !connected) {
    return {
      ok: false,
      latencyMs: null,
      error: lastError || (env.MONGODB_URI ? "Not connected" : "MONGODB_URI not configured")
    };
  }
  const start = Date.now();
  try {
    await database.command({ ping: 1 });
    return { ok: true, latencyMs: Date.now() - start };
  } catch (err: any) {
    connected = false;
    lastError = err?.message || "Ping failed";
    return { ok: false, latencyMs: null, error: lastError };
  }
}

export async function getDbHealth() {
  const ping = await pingMongo();
  return {
    connected: ping.ok,
    dbName: env.MONGODB_DB_NAME,
    indexesReady,
    latencyMs: ping.latencyMs,
    mode: ping.ok ? "mongodb" : env.isProduction ? "disconnected" : "local-dev-fallback",
    ...(ping.error && !env.isProduction ? { notice: ping.error } : {})
  };
}

export async function closeMongo(): Promise<void> {
  if (client) {
    try {
      await client.close();
      console.log("[MongoDB] Connection pool closed gracefully");
    } catch (err) {
      console.error("[MongoDB] Error closing connection:", err);
    } finally {
      client = null;
      database = null;
      connected = false;
      indexesReady = false;
    }
  }
}
