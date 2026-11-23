import fs from "fs";
import path from "path";
import { Db, Document } from "mongodb";
import { env } from "./env.js";
import {
  connectMongo,
  getMongoDb as getSharedMongoDb,
  isMongoConnected as isSharedMongoConnected
} from "./db.js";
import { DEFAULT_PRODUCTS, DEFAULT_COUPONS, DEFAULT_SITE_CONFIG } from "../data/defaultData.js";

function resolveDataDir(): string {
  const candidates = [
    path.resolve(process.cwd(), "Backend/data"),
    path.resolve(process.cwd(), "data")
  ];
  // If running from monorepo root (has Backend directory), store in Backend/data
  if (fs.existsSync(path.resolve(process.cwd(), "Backend"))) {
    return candidates[0];
  }
  return candidates[1];
}

export const DATA_DIR = resolveDataDir();
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const STORE_FILE = path.join(DATA_DIR, "store.json");
const BETTER_AUTH_FILE = path.join(DATA_DIR, "better-auth.json");

function ensureDataDirs() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  } catch {
    // Cloud Functions has a read-only filesystem outside /tmp.
    // Silently skip: the app works purely in-memory (local-store fallback).
  }
}

// Local Persistent Collection Store (in-memory cache backed by Backend/data/store.json)
const store = new Map<string, Map<string, any>>();
let flushTimer: NodeJS.Timeout | null = null;

function seedDefaultsIfEmpty() {
  if (!store.has("products") || store.get("products")!.size === 0) {
    const map = new Map<string, any>();
    for (const p of DEFAULT_PRODUCTS) {
      map.set(String(p.id), { ...p });
    }
    store.set("products", map);
  } else {
    const map = store.get("products")!;
    const existingCategories = new Set(
      Array.from(map.values()).map((p: any) => String(p?.category || "").toLowerCase())
    );
    let added = false;
    for (const p of DEFAULT_PRODUCTS) {
      const id = String(p.id);
      const catLower = String(p.category || "").toLowerCase();
      if (!map.has(id) && !existingCategories.has(catLower)) {
        map.set(id, { ...p });
        added = true;
      }
    }
    if (added) {
      scheduleStoreFlush();
    }
  }

  if (!store.has("coupons") || store.get("coupons")!.size === 0) {
    const map = new Map<string, any>();
    for (const c of DEFAULT_COUPONS) {
      map.set(String(c.id || c.code).toUpperCase(), { ...c });
    }
    store.set("coupons", map);
  }

  if (!store.has("config") || store.get("config")!.size === 0) {
    const map = new Map<string, any>();
    map.set("general_settings", { id: "general_settings", ...DEFAULT_SITE_CONFIG });
    map.set("site_settings", {
      id: "site_settings",
      tagline: "Premium Comfort Fit Clothing for Everyone",
      metaKeywords: "shopping, ecommerce, gadgets, lifestyle, digital shop tm, authentic products",
      themeSkin: "#F57224",
      glassmorphism: true,
      officialEmail: DEFAULT_SITE_CONFIG.supportEmail,
      hotline: DEFAULT_SITE_CONFIG.hotlinePhone
    });
    map.set("slider_settings", {
      id: "slider_settings",
      cycleSeconds: 5.0,
      enableOverlay: true,
      pauseOnHover: true
    });
    store.set("config", map);
  }

  if (!store.has("banners") || store.get("banners")!.size === 0) {
    const map = new Map<string, any>();
    map.set("banner_1", {
      id: "banner_1",
      title: "Main Hero Slider",
      type: "Hero",
      size: "1200x500",
      status: "active",
      image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=85&w=1200"
    });
    map.set("banner_2", {
      id: "banner_2",
      title: "Winter Collection Promo",
      type: "Promotion",
      size: "600x300",
      status: "active",
      image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=85&w=1200"
    });
    store.set("banners", map);
  }

  if (!store.has("reviews") || store.get("reviews")!.size === 0) {
    const map = new Map<string, any>();
    const today = new Date().toISOString().slice(0, 10);
    map.set("rev_1", {
      id: "rev_1",
      productName: "Premium Cotton T-Shirt",
      userName: "Tanvir Ahmed",
      rating: 5,
      comment: "Exceptional quality t-shirt. The comfort is unmatched!",
      date: today,
      image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80",
      status: "approved"
    });
    map.set("rev_2", {
      id: "rev_2",
      productName: "Oversized Streetwear Hoodie",
      userName: "Sarah Jenkins",
      rating: 4,
      comment: "Love the hoodie but it runs a bit larger than expected.",
      date: today,
      status: "pending"
    });
    map.set("rev_3", {
      id: "rev_3",
      productName: "Classic Slim Fit Denim",
      userName: "Rafiqul Islam",
      rating: 1,
      comment: "Product received with delayed courier delivery. Fabric is good though.",
      date: today,
      status: "flagged"
    });
    store.set("reviews", map);
  }

  if (!store.has("chats") || store.get("chats")!.size === 0) {
    const chatsMap = new Map<string, any>();
    chatsMap.set("chat_merchant_customer1", {
      id: "chat_merchant_customer1",
      customerId: "cust_tanvir_01",
      customerName: "Tanvir Ahmed",
      sellerName: "Merchant Support",
      lastMsg: "Hello! I need help with my order tracking.",
      lastSender: "user",
      status: "active",
      type: "manual",
      updatedAt: new Date().toISOString()
    });
    chatsMap.set("chat_merchant_customer2", {
      id: "chat_merchant_customer2",
      customerId: "cust_sarah_02",
      customerName: "Sarah Jenkins",
      sellerName: "Merchant Support",
      lastMsg: "When will the Oversized Hoodie be restocked in Large?",
      lastSender: "user",
      status: "pending",
      type: "ai-assisted",
      updatedAt: new Date().toISOString()
    });
    store.set("chats", chatsMap);

    const msgMap = new Map<string, any>();
    msgMap.set("msg_seed_1", {
      id: "msg_seed_1",
      chatId: "chat_merchant_customer1",
      text: "Hello! I need help with my order tracking.",
      sender: "user",
      senderId: "cust_tanvir_01",
      timestamp: "10:45 AM",
      createdAt: new Date().toISOString()
    });
    msgMap.set("msg_seed_2", {
      id: "msg_seed_2",
      chatId: "chat_merchant_customer2",
      text: "When will the Oversized Hoodie be restocked in Large?",
      sender: "user",
      senderId: "cust_sarah_02",
      timestamp: "11:15 AM",
      createdAt: new Date().toISOString()
    });
    store.set("chat_messages", msgMap);
  }
}

function writeStoreToDiskNow() {
  try {
    ensureDataDirs();
    const serializable: Record<string, Record<string, any>> = {};
    for (const [colName, map] of store.entries()) {
      serializable[colName] = Object.fromEntries(map.entries());
    }
    const tmpFile = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(serializable, null, 2), "utf-8");
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    console.warn("[Store] Persist warning:", err);
  }
}

function loadStoreFromDisk() {
  ensureDataDirs();
  let needsInitialPersist = false;
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, "utf-8");
      const parsed = JSON.parse(raw) as Record<string, Record<string, any>>;
      for (const [colName, docs] of Object.entries(parsed || {})) {
        const map = new Map<string, any>();
        for (const [docId, docVal] of Object.entries(docs || {})) {
          map.set(docId, docVal);
        }
        store.set(colName, map);
      }
    } else {
      needsInitialPersist = true;
    }
  } catch (err) {
    console.warn("[Store] Could not read store.json, initializing fresh store:", err);
    needsInitialPersist = true;
  }
  seedDefaultsIfEmpty();
  if (needsInitialPersist) {
    writeStoreToDiskNow();
  }
}

function scheduleStoreFlush() {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    writeStoreToDiskNow();
  }, 150);
}

// Load local store (safe on read-only filesystems: errors are caught inside)
try {
  loadStoreFromDisk();
} catch {
  // In-memory store only
}

// Better Auth persistent memory tables
export interface BetterAuthMemoryTables {
  user: any[];
  session: any[];
  account: any[];
  verification: any[];
  [key: string]: any[];
}

export function loadBetterAuthTables(): BetterAuthMemoryTables {
  ensureDataDirs();
  try {
    if (fs.existsSync(BETTER_AUTH_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(BETTER_AUTH_FILE, "utf-8"));
      return {
        user: Array.isArray(parsed?.user) ? parsed.user : [],
        session: Array.isArray(parsed?.session) ? parsed.session : [],
        account: Array.isArray(parsed?.account) ? parsed.account : [],
        verification: Array.isArray(parsed?.verification) ? parsed.verification : []
      };
    }
  } catch (err) {
    console.warn("[BetterAuth] Could not read better-auth.json:", err);
  }
  return { user: [], session: [], account: [], verification: [] };
}

let baFlushTimer: NodeJS.Timeout | null = null;
export function scheduleBetterAuthFlush(tables: BetterAuthMemoryTables) {
  if (baFlushTimer) clearTimeout(baFlushTimer);
  baFlushTimer = setTimeout(() => {
    try {
      ensureDataDirs();
      const tmpFile = `${BETTER_AUTH_FILE}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(tables, null, 2), "utf-8");
      fs.renameSync(tmpFile, BETTER_AUTH_FILE);
    } catch (err) {
      console.warn("[BetterAuth] Flush warning:", err);
    }
  }, 100);
}

export function getDhakaDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

export async function getMongoDb(): Promise<Db | null> {
  return getSharedMongoDb();
}

export function isMongoConnected(): boolean {
  return isSharedMongoConnected();
}

function getCollectionMap(name: string): Map<string, any> {
  let map = store.get(name);
  if (!map) {
    map = new Map<string, any>();
    store.set(name, map);
  }
  return map;
}

export async function listCollection(
  collectionName: string,
  limitCount: number = 100
): Promise<{ docs: any[]; source: string }> {
  const safeLimit = Math.min(Math.max(1, Number(limitCount) || 50), 100);
  const db = await getMongoDb();
  if (db) {
    try {
      const items = await db.collection<Document>(collectionName).find({}).limit(safeLimit).toArray();
      if (items.length > 0 || env.isProduction) {
        return {
          docs: items.map(({ _id, ...rest }: any) => rest),
          source: "mongodb"
        };
      }
    } catch (err) {
      if (env.isProduction) throw err;
    }
  } else if (env.isProduction) {
    throw new Error("MongoDB connection required in production");
  }

  const localMap = getCollectionMap(collectionName);
  const docs = Array.from(localMap.values()).slice(0, safeLimit);
  return { docs, source: "local-store" };
}

export async function getDocument(
  collectionName: string,
  docId: string
): Promise<{ data: any | null; source: string }> {
  const db = await getMongoDb();
  if (db) {
    try {
      const found = await db.collection<Document>(collectionName).findOne({ id: docId });
      if (found) {
        const { _id, ...rest } = found as any;
        return { data: rest, source: "mongodb" };
      }
      if (env.isProduction) {
        return { data: null, source: "mongodb" };
      }
    } catch (err) {
      if (env.isProduction) throw err;
    }
  } else if (env.isProduction) {
    throw new Error("MongoDB connection required in production");
  }

  const local = getCollectionMap(collectionName).get(docId) || null;
  return { data: local, source: local ? "local-store" : "none" };
}

export async function upsertDocument(
  collectionName: string,
  docId: string,
  payload: Record<string, any>
): Promise<{ savedMongo: boolean; savedLocal: boolean; doc: any }> {
  let savedMongo = false;
  let savedLocal = false;
  const db = await getMongoDb();

  if (env.isProduction) {
    if (!db) {
      throw new Error("MongoDB connection required in production");
    }
    const existingMongo = await db.collection<Document>(collectionName).findOne({ id: docId });
    const { _id, ...existingClean } = (existingMongo || {}) as any;
    const merged = { ...existingClean, ...payload, id: docId };
    await db
      .collection<Document>(collectionName)
      .updateOne({ id: docId }, { $set: merged }, { upsert: true });
    return { savedMongo: true, savedLocal: false, doc: merged };
  }

  const map = getCollectionMap(collectionName);
  const existing = map.get(docId) || {};
  const merged = { ...existing, ...payload, id: docId };
  map.set(docId, merged);
  scheduleStoreFlush();
  savedLocal = true;

  if (db) {
    try {
      await db
        .collection<Document>(collectionName)
        .updateOne({ id: docId }, { $set: merged }, { upsert: true });
      savedMongo = true;
    } catch (err) {
      console.warn(`[MongoDB] Write ${collectionName}/${docId} notice:`, err);
    }
  }

  return { savedMongo, savedLocal, doc: merged };
}

export async function deleteDocument(collectionName: string, docId: string): Promise<boolean> {
  const db = await getMongoDb();
  if (env.isProduction) {
    if (!db) {
      throw new Error("MongoDB connection required in production");
    }
    const res = await db.collection<Document>(collectionName).deleteOne({ id: docId });
    return res.deletedCount > 0;
  }

  const map = getCollectionMap(collectionName);
  const existed = map.delete(docId);
  if (existed) scheduleStoreFlush();

  if (db) {
    try {
      const res = await db.collection<Document>(collectionName).deleteOne({ id: docId });
      return existed || res.deletedCount > 0;
    } catch {}
  }

  return existed;
}

export async function findOneByField(
  collectionName: string,
  field: string,
  value: string
): Promise<any | null> {
  const db = await getMongoDb();
  if (db) {
    try {
      const found = await db.collection<Document>(collectionName).findOne({ [field]: value });
      if (found) {
        const { _id, ...rest } = found as any;
        return rest;
      }
      if (env.isProduction) {
        return null;
      }
    } catch (err) {
      if (env.isProduction) throw err;
    }
  } else if (env.isProduction) {
    throw new Error("MongoDB connection required in production");
  }

  const map = getCollectionMap(collectionName);
  for (const item of map.values()) {
    if (item && String(item[field] ?? "") === String(value)) {
      return item;
    }
  }
  return null;
}

// Clean aliases preserving compatibility across route modules
export async function saveDocumentDual(
  collectionName: string,
  docId: string,
  payload: Record<string, any>
) {
  return upsertDocument(collectionName, docId, payload);
}

export async function findDocumentDual(collectionName: string, docId: string) {
  return getDocument(collectionName, docId);
}

export async function findCollectionDual(collectionName: string, limitCount: number = 100) {
  return listCollection(collectionName, limitCount);
}

export async function findOneByFieldDual(collectionName: string, field: string, value: string) {
  return findOneByField(collectionName, field, value);
}

if (env.MONGODB_URI && !env.isTest) {
  connectMongo().catch(() => {});
}
