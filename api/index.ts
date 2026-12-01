import "../src/config/env.js";
import type { Express, Request, Response } from "express";
import { createStandaloneApp, normalizeApiUrl } from "../src/createApp.js";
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

  normalizeApiUrl(req);

  const app = getApp();
  return app(req, res);
}
