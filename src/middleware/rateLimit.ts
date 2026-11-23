import rateLimit, { type Store, type IncrementResponse, type Options } from "express-rate-limit";
import { COLLECTIONS, getCollection } from "../config/db.js";

/**
 * Hybrid MongoDB + in-memory rate-limit store for express-rate-limit.
 * - Uses atomic MongoDB `findOneAndUpdate` with a TTL index when MongoDB is connected.
 * - Falls back seamlessly to an in-memory map during local dev without MongoDB.
 */
class MongoRateLimitStore implements Store {
  private windowMs = 60_000;
  public readonly prefix: string;
  private readonly memoryFallback = new Map<string, { totalHits: number; resetTime: number }>();

  constructor(prefix: string) {
    this.prefix = prefix;
  }

  init(options: Options): void {
    this.windowMs = options.windowMs;
  }

  async increment(key: string): Promise<IncrementResponse> {
    const namespacedKey = `${this.prefix}:${key}`;
    const now = Date.now();
    const col = getCollection(COLLECTIONS.rateLimits);

    if (col) {
      try {
        const nextReset = new Date(now + this.windowMs);
        // Atomic upsert/increment when bucket is still valid; reset expired buckets first
        await col.deleteOne({ key: namespacedKey, expiresAt: { $lte: new Date(now) } });
        const doc = await col.findOneAndUpdate(
          { key: namespacedKey },
          {
            $inc: { hits: 1 },
            $setOnInsert: {
              key: namespacedKey,
              expiresAt: nextReset
            }
          },
          { upsert: true, returnDocument: "after" }
        );

        return {
          totalHits: typeof doc?.hits === "number" ? doc.hits : 1,
          resetTime: doc?.expiresAt instanceof Date ? doc.expiresAt : nextReset
        };
      } catch {
        // Fall back to in-memory counter if MongoDB is transiently unreachable
      }
    }

    const existing = this.memoryFallback.get(namespacedKey);
    if (!existing || existing.resetTime <= now) {
      const fresh = { totalHits: 1, resetTime: now + this.windowMs };
      this.memoryFallback.set(namespacedKey, fresh);
      return { totalHits: 1, resetTime: new Date(fresh.resetTime) };
    }

    existing.totalHits += 1;
    return { totalHits: existing.totalHits, resetTime: new Date(existing.resetTime) };
  }

  async decrement(key: string): Promise<void> {
    const namespacedKey = `${this.prefix}:${key}`;
    const col = getCollection(COLLECTIONS.rateLimits);
    if (col) {
      try {
        await col.updateOne({ key: namespacedKey, hits: { $gt: 0 } }, { $inc: { hits: -1 } });
        return;
      } catch {
        // Ignore transient failure
      }
    }
    const existing = this.memoryFallback.get(namespacedKey);
    if (existing && existing.totalHits > 0) {
      existing.totalHits -= 1;
    }
  }

  async resetKey(key: string): Promise<void> {
    const namespacedKey = `${this.prefix}:${key}`;
    this.memoryFallback.delete(namespacedKey);
    const col = getCollection(COLLECTIONS.rateLimits);
    if (col) {
      try {
        await col.deleteOne({ key: namespacedKey });
      } catch {
        // Ignore transient failure
      }
    }
  }
}

function buildLimiter(options: {
  prefix: string;
  windowMs: number;
  limit: number;
  message: string;
}) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new MongoRateLimitStore(options.prefix),
    keyGenerator: (req) => {
      const forwarded = req.headers["x-forwarded-for"];
      if (typeof forwarded === "string") {
        const ip = forwarded.split(",")[0].trim();
        if (ip) return ip;
      }
      return req.ip || req.socket?.remoteAddress || "127.0.0.1";
    },
    validate: false,
    skip: (req) => req.method === "OPTIONS",
    handler: (_req, res) => {
      return res.status(429).json({
        success: false,
        error: options.message,
        meta: { code: "RATE_LIMIT_EXCEEDED" }
      });
    }
  });
}

// General API rate limit (250 req / minute per IP via Express req.ip with trust proxy)
export const apiRateLimiter = buildLimiter({
  prefix: "api",
  windowMs: 60 * 1000,
  limit: 250,
  message: "Too many requests. Please slow down."
});

// Strict Auth rate limit (sign-in, sign-up, forgot-password: 15 req / 15 min)
export const authRateLimiter = buildLimiter({
  prefix: "auth",
  windowMs: 15 * 60 * 1000,
  limit: 15,
  message: "Too many authentication attempts. Please try again in 15 minutes."
});

// Order creation rate limit (20 req / 15 min)
export const orderRateLimiter = buildLimiter({
  prefix: "order",
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: "Too many order requests. Please wait a few minutes."
});

// Uploads rate limit (25 req / 15 min)
export const uploadRateLimiter = buildLimiter({
  prefix: "upload",
  windowMs: 15 * 60 * 1000,
  limit: 25,
  message: "Too many file uploads. Please try again later."
});

// AI concierge rate limit (30 req / 15 min)
export const aiRateLimiter = buildLimiter({
  prefix: "ai",
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: "AI assistant rate limit reached. Please wait a few minutes."
});
