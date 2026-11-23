import cors, { CorsOptions } from "cors";
import { Request } from "express";
import { env } from "./env.js";
import { AppError } from "../middleware/errorHandler.js";

export const CORS_ALLOWED_METHODS = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS"
];

export const CORS_ALLOWED_HEADERS = [
  "Content-Type",
  "Authorization",
  "X-Requested-With",
  "X-Request-Id"
];

export const CORS_EXPOSED_HEADERS = [
  "Content-Length",
  "Content-Type",
  "set-auth-token",
  "X-Request-Id",
  "X-Response-Time-Ms",
  "RateLimit-Limit",
  "RateLimit-Remaining",
  "RateLimit-Reset"
];

export const CORS_MAX_AGE_SECONDS = 86400;

function isLocalhostOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      (parsed.hostname === "localhost" ||
        parsed.hostname === "127.0.0.1" ||
        parsed.hostname === "[::1]")
    );
  } catch {
    return false;
  }
}

export function isSameHostOrigin(origin: string, reqHost?: string | string[]): boolean {
  if (!origin || !reqHost) return false;
  const hostValue = Array.isArray(reqHost) ? reqHost[0] : reqHost;
  const primaryHost = hostValue.split(",")[0].trim().toLowerCase();
  if (!primaryHost) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === primaryHost;
  } catch {
    return false;
  }
}

function isVercelOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" && parsed.hostname.endsWith(".vercel.app");
  } catch {
    return false;
  }
}

/**
 * Strict exact-origin allow-list check.
 * - No "*" wildcard, no wildcard hosting domains.
 * - Localhost origins are permitted ONLY when NODE_ENV !== "production".
 * - All *.vercel.app origins are permitted when running on Vercel.
 */
export function isOriginAllowed(origin?: string | null, reqHost?: string | string[]): boolean {
  // Non-browser clients (curl, Postman, server-to-server, native mobile) send no Origin header
  if (!origin) return true;

  let normalizedOrigin: string;
  try {
    normalizedOrigin = new URL(origin).origin;
  } catch {
    return false;
  }

  // Exact match against env ALLOWED_ORIGINS allow-list
  if (env.allowedOrigins.includes(normalizedOrigin)) {
    return true;
  }

  // Same-origin requests (including Next.js rewrites or same-host SPA preview)
  if (isSameHostOrigin(normalizedOrigin, reqHost)) {
    return true;
  }

  // Allow *.vercel.app origins when deployed on Vercel
  if (Boolean(process.env.VERCEL) && isVercelOrigin(normalizedOrigin)) {
    return true;
  }

  // Localhost origins permitted ONLY outside production
  if (!env.isProduction && isLocalhostOrigin(normalizedOrigin)) {
    return true;
  }

  return false;
}

export function buildCorsOptions(req?: Request): CorsOptions {
  const reqHost = req ? req.headers["x-forwarded-host"] || req.headers.host : undefined;

  return {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin, reqHost)) {
        return callback(null, true);
      }
      return callback(
        new AppError(403, "Origin not allowed by CORS policy", "CORS_ORIGIN_NOT_ALLOWED")
      );
    },
    credentials: true,
    methods: CORS_ALLOWED_METHODS,
    allowedHeaders: CORS_ALLOWED_HEADERS,
    exposedHeaders: CORS_EXPOSED_HEADERS,
    maxAge: CORS_MAX_AGE_SECONDS,
    preflightContinue: false,
    optionsSuccessStatus: 204
  };
}

const corsFn: any = (cors as any).default || cors;

export function createCorsMiddleware() {
  return corsFn((req: any, callback: any) => {
    callback(null, buildCorsOptions(req as Request));
  });
}

export function getCorsPolicySummary(requestOrigin?: string, reqHost?: string | string[]) {
  const callerOrigin = requestOrigin || null;
  return {
    enabled: true,
    strictMode: true,
    wildcardEnabled: false,
    allowedOrigins: env.allowedOrigins,
    localhostAllowed: !env.isProduction,
    credentials: true,
    methods: CORS_ALLOWED_METHODS,
    allowedHeaders: CORS_ALLOWED_HEADERS,
    exposedHeaders: CORS_EXPOSED_HEADERS,
    maxAgeSeconds: CORS_MAX_AGE_SECONDS,
    callerOrigin,
    callerOriginAllowed: isOriginAllowed(callerOrigin, reqHost)
  };
}
