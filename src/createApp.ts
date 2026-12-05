import express, { Express, Request, Response, NextFunction } from "express";
import compression from "compression";
import helmet from "helmet";

// Unwrap CJS/ESM default exports safely across NodeNext and Vercel's bundler
const expressFn: any = (express as any).default || express;
const compressionMiddleware: any = (compression as any).default || compression;
const helmetMiddleware: any = (helmet as any).default || helmet;
import { toNodeHandler } from "better-auth/node";
import { env } from "./config/env.js";
import { connectMongo } from "./config/db.js";
import { createCorsMiddleware } from "./config/cors.js";
import { getAuth } from "./config/betterAuth.js";
import { UPLOADS_DIR } from "./config/database.js";
import { productRouter, handleListCategories } from "./routes/productRoutes.js";
import { orderRouter } from "./routes/orderRoutes.js";
import { userRouter, handleAdminVerify } from "./routes/userRoutes.js";
import { couponRouter } from "./routes/couponRoutes.js";
import { configRouter } from "./routes/configRoutes.js";
import { healthRouter } from "./routes/healthRoutes.js";
import { storeDataRouter } from "./routes/storeDataRoutes.js";
import { aiRouter } from "./routes/aiRoutes.js";
import { authRouter } from "./routes/authRoutes.js";
import { paymentRouter } from "./routes/paymentRoutes.js";
import { n8nRouter } from "./routes/n8nRoutes.js";
import { corsApiRouter } from "./routes/corsApiRoutes.js";
import {
  aiRateLimiter,
  apiRateLimiter,
  authRateLimiter,
  orderRateLimiter,
  uploadRateLimiter
} from "./middleware/rateLimit.js";
import { verifyToken } from "./middleware/auth.js";
import { requestContextMiddleware } from "./middleware/corsConfig.js";
import { sanitizeNoSqlMiddleware } from "./middleware/validate.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { DEFAULT_PRODUCTS, DEFAULT_CATEGORIES, DEFAULT_COUPONS } from "./data/defaultData.js";
import { renderExplorerHtml } from "./views/explorerPage.js";

export interface BackendMountOptions {
  standalone?: boolean;
}

const CUSTOM_AUTH_SUBPATHS = new Set([
  "/api/auth/providers",
  "/api/auth/profile",
  "/api/auth/addresses",
  "/api/auth/forgot-password",
  "/api/auth/firebase-google",
  "/api/auth/firebase-sign-out"
]);

/**
 * Registers Helmet, Compression, strict CORS, tiered express-rate-limit, Better Auth,
 * 100kb default JSON body limit (larger only on /api/uploads), NoSQL key guard,
 * REST API modules, and centralized JSON error handling.
 */
export function registerBackendRoutes(app: Express, options: BackendMountOptions = {}): Express {
  const standalone = options.standalone === true;

  app.disable("x-powered-by");
  app.set("etag", "weak");

  // Security headers via Helmet (iframe-safe for preview; strict HSTS in production)
  app.use(
    helmetMiddleware({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
      hsts: env.isProduction ? { maxAge: 31536000, includeSubDomains: true } : false
    })
  );

  // Compression (disabled on SSE streams so chunks flush with 0ms delay)
  app.use(
    compressionMiddleware({
      level: 6,
      threshold: 512,
      filter: (req: Request, res: Response) => {
        if (req.path.includes("/stream")) return false;
        return compressionMiddleware.filter ? compressionMiddleware.filter(req, res) : true;
      }
    })
  );

  // Request ID, Vary: Origin & timing headers
  app.use(requestContextMiddleware);

  // Strict exact-origin CORS + Preflight OPTIONS
  const corsMiddleware = createCorsMiddleware();
  app.use(corsMiddleware);
  app.options("*", corsMiddleware);

  // Ensure MongoDB connection after CORS headers are applied (so 503 never lacks CORS)
  app.use(ensureDatabaseMiddleware);

  // Tiered rate limiters scoped to /api (uses Express req.ip via trust proxy)
  app.use("/api", apiRateLimiter);
  app.use("/api/auth/sign-in", authRateLimiter);
  app.use("/api/auth/sign-up", authRateLimiter);
  app.use("/api/auth/forgot-password", authRateLimiter);
  app.use("/api/orders/calculate-and-create", orderRateLimiter);
  app.use("/api/uploads", uploadRateLimiter);
  app.use("/api/gemini", aiRateLimiter);

  // Mount Better Auth core handler BEFORE express.json() so raw body stream stays intact
  let cachedAuthRef: ReturnType<typeof getAuth> | null = null;
  let cachedAuthHandler: ReturnType<typeof toNodeHandler> | null = null;
  app.all("/api/auth/*", (req: Request, res: Response, next: NextFunction) => {
    const cleanPath = req.path.replace(/\/+$/, "");
    if (CUSTOM_AUTH_SUBPATHS.has(cleanPath)) {
      return next();
    }
    const currentAuth = getAuth();
    if (!cachedAuthHandler || cachedAuthRef !== currentAuth) {
      cachedAuthRef = currentAuth;
      cachedAuthHandler = toNodeHandler(currentAuth);
    }
    return cachedAuthHandler(req, res);
  });

  // Larger body parser scoped strictly to upload route (5mb); 100kb default everywhere else
  const uploadBodyParser = expressFn.json({ limit: "5mb" });
  const defaultBodyParser = expressFn.json({ limit: "100kb" });
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === "/api/uploads" || req.path.startsWith("/api/uploads/")) {
      return uploadBodyParser(req, res, next);
    }
    return defaultBodyParser(req, res, next);
  });
  app.use(expressFn.urlencoded({ extended: true, limit: "100kb" }));

  // Block MongoDB operator injection ($gt, $ne, etc.) on API routes
  app.use("/api", sanitizeNoSqlMiddleware);

  // Serve locally uploaded media files in non-production
  if (!env.isProduction) {
    app.use("/uploads", expressFn.static(UPLOADS_DIR, { maxAge: "30d" }));
  }

  // Attach authenticated user from Better Auth session cookie or Bearer token
  app.use("/api", verifyToken);

  // Interactive API Explorer disabled in production (Section 9 item 13)
  if (!env.isProduction) {
    const sendExplorer = (_req: Request, res: Response) => {
      const html = renderExplorerHtml({
        standalone,
        totalProducts: DEFAULT_PRODUCTS.length,
        totalCategories: DEFAULT_CATEGORIES.length - 1,
        totalCoupons: DEFAULT_COUPONS.length
      });
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      return res.send(html);
    };

    app.get("/api", sendExplorer);
    app.get("/api-explorer", sendExplorer);
    if (standalone) {
      app.get("/", sendExplorer);
    }
  } else if (standalone) {
    app.get("/", (_req: Request, res: Response) => {
      return res.json({
        success: true,
        data: { service: "Zentro Backend API", health: "/api/health" }
      });
    });
  }

  // Auth Profile, Addresses, Providers & Password Recovery Routes
  app.use("/api/auth", authRouter);

  // Payment Gateway Verification & Initiation
  app.use("/api/payments", paymentRouter);

  // Health, Time & Store Overview
  app.use("/api", healthRouter);

  // Core E-Commerce REST Endpoints
  app.use("/api/products", productRouter);
  app.get("/api/categories", handleListCategories);
  app.use("/api/categories", productRouter);
  app.use("/api/orders", orderRouter);
  app.use("/api/coupons", couponRouter);
  app.use("/api/site-config", configRouter);
  app.use("/api/users", userRouter);
  app.post("/api/admin/verify", handleAdminVerify);

  // Storefront & Admin Live Data Collections
  app.use("/api", storeDataRouter);

  // Diagnostic / CORS echo & proxy routes ONLY enabled outside production
  if (!env.isProduction) {
    app.use("/api", corsApiRouter);
  }

  // Server-side AI Concierge
  app.use("/api/gemini", aiRouter);

  // n8n Workflow Automation & Webhooks
  app.use("/api/n8n", n8nRouter);

  // Unknown /api/* routes always return clean JSON 404
  app.use("/api/*", notFoundHandler);

  // Centralized error & CORS rejection handler
  app.use(errorHandler);

  return app;
}

/**
 * Normalizes root paths (/health, /products, /orders, /auth/...) to /api/*
 * so requests work seamlessly both at the root and under /api/*.
 */
export function normalizeApiUrl(req: Request): void {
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

/**
 * Ensures MongoDB is connected on each serverless invocation before routes execute.
 */
export async function ensureDatabaseMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.method === "OPTIONS") {
    return next();
  }
  try {
    await connectMongo();
    return next();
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
    console.warn("[Server] Continuing without MongoDB in non-production:", err?.message || err);
    return next();
  }
}

export function createStandaloneApp(): Express {
  const app = expressFn();
  app.set("trust proxy", 1);
  registerBackendRoutes(app, { standalone: true });
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

export default {
  registerBackendRoutes,
  createStandaloneApp,
  normalizeApiUrl,
  ensureDatabaseMiddleware
};
