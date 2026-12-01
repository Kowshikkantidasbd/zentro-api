import rateLimit, {
  ipKeyGenerator,
  type Store,
  type IncrementResponse,
  type Options
} from "express-rate-limit";
import type { Request } from "express";
import { COLLECTIONS, getCollection } from "../config/db.js";

function resolveClientIp(req: Request): string {
  if (req.ip) return ipKeyGenerator(req.ip);
  const forwarded = req.headers["x-forwarded-for"];
  const rawForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (rawForwarded) {
    const first = rawForwarded.split(",")[0]?.trim();
    if (first) return ipKeyGenerator(first);
  }
  const realIp = req.headers["x-real-ip"];
  const rawReal = Array.isArray(realIp) ? realIp[0] : realIp;
  if (rawReal?.trim()) return ipKeyGenerator(rawReal.trim());
  if (req.socket?.remoteAddress) return ipKeyGenerator(req.socket.remoteAddress);
  return "unknown";
}

/**
 * Ultra-fast O(1) in-memory rate-limit store (0ms DB overhead per request).
 * Used for high-frequency general API endpoints so reads never wait on a DB write.
 */
class FastMemoryRateLimitStore implements Store {
  private windowMs = 60_000;
  public readonly prefix: string;
  private readonly buckets = new Map<string, { totalHits: number; resetTime: number }>();
  private lastPruneAt = Date.now();

  constructor(prefix: string) {
    this.prefix = prefix;
  }

  init(options: Options): void {
    this.windowMs = options.windowMs;
  }

  private pruneIfNeeded(now: number) {
    if (this.buckets.size < 500 && now - this.lastPruneAt < 60_000) return;
    this.lastPruneAt = now;
    for (const [k, entry] of this.buckets.entries()) {
      if (entry.resetTime <= now) {
        this.buckets.delete(k);
      }
    }
  }

  increment(key: string): IncrementResponse {
    const now = Date.now();
    this.pruneIfNeeded(now);
    const namespacedKey = `${this.prefix}:${key}`;
    const existing = this.buckets.get(namespacedKey);
    if (!existing || existing.resetTime <= now) {
      const fresh = { totalHits: 1, resetTime: now + this.windowMs };
      this.buckets.set(namespacedKey, fresh);
      return { totalHits: 1, resetTime: new Date(fresh.resetTime) };
    }
    existing.totalHits += 1;
    return { totalHits: existing.totalHits, resetTime: new Date(existing.resetTime) };
  }

  decrement(key: string): void {
    const existing = this.buckets.get(`${this.prefix}:${key}`);
    if (existing && existing.totalHits > 0) {
      existing.totalHits -= 1;
    }
  }

  resetKey(key: string): void {
    this.buckets.delete(`${this.prefix}:${key}`);
  }
}

/**
 * Single-roundtrip hybrid MongoDB + in-memory rate-limit store for sensitive endpoints
 * (auth, checkout orders, uploads, AI). Uses one atomic pipeline update (no double DB hit).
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
    const nowDate = new Date(now);
    const nextReset = new Date(now + this.windowMs);
    const col = getCollection(COLLECTIONS.rateLimits);

    if (col) {
      try {
        // Single atomic roundtrip: resets expired bucket or increments active bucket in one DB op
        const doc = await col.findOneAndUpdate(
          { key: namespacedKey },
          [
            {
              $set: {
                key: namespacedKey,
                hits: {
                  $cond: [
                    { $or: [{ $not: ["$expiresAt"] }, { $lte: ["$expiresAt", nowDate] }] },
                    1,
                    { $add: [{ $ifNull: ["$hits", 0] }, 1] }
                  ]
                },
                expiresAt: {
                  $cond: [
                    { $or: [{ $not: ["$expiresAt"] }, { $lte: ["$expiresAt", nowDate] }] },
                    nextReset,
                    "$expiresAt"
                  ]
                }
              }
            }
          ],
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

const rateLimitFn: any =
  (rateLimit as any).default || (rateLimit as any).rateLimit || rateLimit;

function buildLimiter(options: {
  prefix: string;
  windowMs: number;
  limit: number;
  message: string;
  useMongo?: boolean;
}) {
  return rateLimitFn({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => resolveClientIp(req),
    validate: { ip: false },
    store: options.useMongo
      ? new MongoRateLimitStore(options.prefix)
      : new FastMemoryRateLimitStore(options.prefix),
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

// General API rate limit (400 req / minute per IP, 0ms in-memory check)
export const apiRateLimiter = buildLimiter({
  prefix: "api",
  windowMs: 60 * 1000,
  limit: 400,
  message: "Too many requests. Please slow down.",
  useMongo: false
});

// Strict Auth rate limit (sign-in, sign-up, forgot-password: 15 req / 15 min)
export const authRateLimiter = buildLimiter({
  prefix: "auth",
  windowMs: 15 * 60 * 1000,
  limit: 15,
  message: "Too many authentication attempts. Please try again in 15 minutes.",
  useMongo: true
});

// Order creation rate limit (20 req / 15 min)
export const orderRateLimiter = buildLimiter({
  prefix: "order",
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: "Too many order requests. Please wait a few minutes.",
  useMongo: true
});

// Uploads rate limit (25 req / 15 min)
export const uploadRateLimiter = buildLimiter({
  prefix: "upload",
  windowMs: 15 * 60 * 1000,
  limit: 25,
  message: "Too many file uploads. Please try again later.",
  useMongo: true
});

// AI concierge rate limit (45 req / 15 min)
export const aiRateLimiter = buildLimiter({
  prefix: "ai",
  windowMs: 15 * 60 * 1000,
  limit: 45,
  message: "AI assistant rate limit reached. Please wait a few minutes.",
  useMongo: true
});
