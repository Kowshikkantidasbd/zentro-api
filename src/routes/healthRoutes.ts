import { Router, Request, Response } from "express";
import { isMongoConnected, listCollection } from "../config/database.js";
import { getDbHealth } from "../config/db.js";
import { env } from "../config/env.js";
import { getMergedProducts } from "./productRoutes.js";
import { getAllCoupons } from "./couponRoutes.js";
import { getLiveSiteConfig } from "./configRoutes.js";

export const healthRouter = Router();

healthRouter.get("/health", async (_req: Request, res: Response) => {
  const db = await getDbHealth();
  const healthy = env.isProduction ? db.connected : true;
  const payload = {
    status: healthy ? "ok" : "degraded",
    healthy,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
    db,
    mongoConnected: db.connected,
    localStoreEnabled: !env.isProduction,
    databaseMode: db.mode,
    betterAuthEnabled: true,
    corsEnabled: true,
    version: "2.1.0",
    service: "Zentro Backend API"
  };

  return res.status(healthy ? 200 : 503).json({
    success: healthy,
    data: payload,
    ...payload
  });
});

healthRouter.get("/time", (_req: Request, res: Response) => {
  const now = new Date();
  const dhakaTime = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now);

  return res.json({
    serverTime: now.getTime(),
    iso: now.toISOString(),
    utc: now.toISOString(),
    dhakaTime,
    epochMs: now.getTime()
  });
});

// GET /api/bootstrap - Single-roundtrip storefront hydration (products + config + public coupons + time)
healthRouter.get("/bootstrap", async (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  try {
    const [prodRes, coupons, cfgRes] = await Promise.all([
      getMergedProducts(),
      getAllCoupons(),
      getLiveSiteConfig()
    ]);

    const visibleProducts = prodRes.products
      .filter((p) => !p.isDeleted && (!p.status || p.status === "approved"))
      .sort((a, b) => (b.isSponsored ? 1 : 0) - (a.isSponsored ? 1 : 0));

    const todayDhaka = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());

    const publicCoupons = coupons
      .filter(
        (c: any) =>
          (c.status === "active" || c.active === true) &&
          !c.isSecret &&
          (!c.validFrom || c.validFrom <= todayDhaka) &&
          (!c.validUntil || c.validUntil >= todayDhaka) &&
          (!c.usageLimit || (Number(c.usage) || 0) < Number(c.usageLimit))
      )
      .map((c: any) => ({
        id: c.id || c.code,
        code: c.code,
        discountType: c.discountType,
        discount: c.discount,
        maxDiscount: c.maxDiscount,
        minSpend: c.minSpend,
        validUntil: c.validUntil
      }));

    return res.json({
      success: true,
      serverTime: Date.now(),
      config: cfgRes.config,
      products: visibleProducts,
      coupons: publicCoupons
    });
  } catch (err: any) {
    console.error("[Bootstrap] /api/bootstrap error:", err);
    return res.status(500).json({ success: false, error: "Failed to bootstrap storefront" });
  }
});

// GET /api/overview - Aggregated live overview of all store data & endpoints
healthRouter.get("/overview", async (_req: Request, res: Response) => {
  try {
    const [prodRes, coupons, cfgRes, shopsRes, reviewsRes] = await Promise.all([
      getMergedProducts(),
      getAllCoupons(),
      getLiveSiteConfig(),
      listCollection("shops", 50),
      listCollection("reviews", 50)
    ]);

    const visibleProducts = prodRes.products.filter((p) => !p.isDeleted && (!p.status || p.status === "approved"));
    const activeCoupons = coupons.filter((c: any) => c.status === "active");

    return res.json({
      success: true,
      service: "Zentro Live Data API",
      mongoConnected: isMongoConnected(),
      betterAuthEnabled: true,
      dataSources: {
        products: prodRes.source,
        config: cfgRes.source,
        shops: shopsRes.source,
        reviews: reviewsRes.source
      },
      summary: {
        totalProducts: visibleProducts.length,
        activeCoupons: activeCoupons.length,
        registeredShops: shopsRes.docs.length,
        customerReviews: reviewsRes.docs.length,
        siteName: cfgRes.config?.siteName || "Zentro",
        currency: cfgRes.config?.currencyCode || "BDT"
      },
      endpoints: [
        { method: "GET", path: "/api/overview", description: "Aggregated store statistics & links" },
        { method: "GET", path: "/api/auth/get-session", description: "Better Auth session verification" },
        { method: "POST", path: "/api/auth/sign-up/email", description: "Better Auth email & password registration" },
        { method: "POST", path: "/api/auth/sign-in/email", description: "Better Auth email & password login" },
        { method: "POST", path: "/api/auth/sign-in/social", description: "Better Auth social OAuth login" },
        { method: "POST", path: "/api/auth/sign-out", description: "Clear Better Auth session" },
        { method: "GET", path: "/api/payments/methods", description: "Active payment methods (COD, bKash, Nagad, Rocket, Card)" },
        { method: "POST", path: "/api/payments/initiate", description: "Initialize a payment session" },
        { method: "POST", path: "/api/payments/verify", description: "Verify mobile wallet TrxID or card details before order creation" },
        { method: "GET", path: "/api/payments/status/:paymentId", description: "Check payment verification status" },
        { method: "GET", path: "/api/products", description: "Full product catalog (supports ?category, ?brand, ?search, ?sort, ?limit)" },
        { method: "GET", path: "/api/products/:id", description: "Single product details by ID" },
        { method: "GET", path: "/api/categories", description: "Product departments with live item counts" },
        { method: "GET", path: "/api/coupons/public", description: "Active public discount coupons" },
        { method: "POST", path: "/api/coupons/validate", description: "Validate coupon code against order subtotal" },
        { method: "GET", path: "/api/site-config", description: "Store announcement, delivery charges, and policies" },
        { method: "GET", path: "/api/site-config/banners", description: "Active storefront hero & promo banners" },
        { method: "GET", path: "/api/shops", description: "Live merchant storefronts" },
        { method: "GET", path: "/api/reviews", description: "Live customer product reviews" },
        { method: "GET", path: "/api/questions", description: "Live product Q&A" },
        { method: "GET", path: "/api/orders", description: "Orders list (requires Bearer token or Better Auth cookie)" },
        { method: "GET", path: "/api/orders/track/:query", description: "Track order by ID or phone number" },
        { method: "GET", path: "/api/orders/invoice/:orderId", description: "Get JSON or ?format=html invoice" },
        { method: "POST", path: "/api/orders/calculate", description: "Server-side order total & delivery fee calculator" },
        { method: "POST", path: "/api/orders/calculate-and-create", description: "Authoritative order calculation & creation" },
        { method: "GET", path: "/api/gemini/warmup", description: "Pre-warm fast AI concierge index" },
        { method: "POST", path: "/api/gemini/product-chat/stream", description: "Ultra-fast SSE streaming AI response" },
        { method: "GET", path: "/api/node/ping", description: "Fast Node.js runtime ping with caller origin" },
        { method: "GET", path: "/api/node/info", description: "Node.js process, memory, CORS policy & datastore status" },
        { method: "GET", path: "/api/cors/config", description: "Inspect active backend CORS policy" },
        { method: "POST", path: "/api/cors/check", description: "Validate Origin & HTTP method against CORS rules" },
        { method: "GET", path: "/api/health", description: "Server health, Node.js, CORS, MongoDB & Better Auth status" },
        { method: "GET", path: "/api/time", description: "Synchronized UTC & Asia/Dhaka server time" }
      ],
      sampleData: {
        featuredProducts: visibleProducts.slice(0, 5).map((p) => ({
          id: p.id,
          name: p.name,
          price: p.price,
          category: p.category,
          brand: p.brand,
          stock: p.stock
        })),
        activeCoupons: activeCoupons.map((c: any) => ({
          code: c.code,
          discount: c.discount,
          discountType: c.discountType,
          minSpend: c.minSpend
        }))
      }
    });
  } catch (err: any) {
    console.error("[Health] /api/overview error:", err);
    return res.status(500).json({ success: false, error: "Failed to load store overview" });
  }
});
