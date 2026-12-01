import "../src/config/env.js";
import type { Express, Request, Response } from "express";
import { createStandaloneApp } from "../src/createApp.js";
import { connectMongo } from "../src/config/db.js";
import { env } from "../src/config/env.js";

declare global {
  // eslint-disable-next-line no-var
  var __eloraExpressApp: Express | undefined;
}

function getApp(): Express {
  if (!globalThis.__eloraExpressApp) {
    globalThis.__eloraExpressApp = createStandaloneApp();
  }
  return globalThis.__eloraExpressApp;
}

/**
 * Normalizes root paths (/health, /products, /orders, /auth/...) to /api/*
 * so requests work seamlessly both at the root and under /api/*.
 */
function normalizeVercelUrl(req: Request): void {
  const rawUrl = req.url || "/";
  const queryIdx = rawUrl.indexOf("?");
  const pathname = queryIdx >= 0 ? rawUrl.slice(0, queryIdx) : rawUrl;
  const search = queryIdx >= 0 ? rawUrl.slice(queryIdx) : "";

  if (
    pathname !== "/" &&
    pathname !== "/api" &&
    !pathname.startsWith("/api/") &&
    pathname !== "/api-explorer" &&
    !pathname.startsWith("/uploads/")
  ) {
    req.url = `/api${pathname.startsWith("/") ? pathname : `/${pathname}`}${search}`;
  }
}

export default async function handler(req: Request, res: Response) {
  try {
    await connectMongo();
  } catch (err: any) {
    if (env.isProduction) {
      return res.status(503).json({
        success: false,
        error: {
          code: "DATABASE_UNAVAILABLE",
          message: "Database connection is temporarily unavailable"
        }
      });
    }
    console.warn("[Vercel] Continuing without MongoDB in non-production:", err?.message || err);
  }

  normalizeVercelUrl(req);

  const app = getApp();
  return app(req, res);
}
