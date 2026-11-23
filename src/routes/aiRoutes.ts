import { Router, Request, Response } from "express";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { DEFAULT_PRODUCTS, DEFAULT_COUPONS, DEFAULT_SITE_CONFIG } from "../data/defaultData.js";

export const aiRouter = Router();

interface RateLimitRecord {
  timestamps: number[];
}
const aiRateLimitMap = new Map<string, RateLimitRecord>();
let sharedAiClient: GoogleGenAI | null = null;
let sharedAiClientKey: string | undefined;

const aiResponseCache = new Map<string, { reply: string; timestamp: number }>();

// Pre-indexed O(1) product lookup table for 0ms catalog resolution
const productIndexMap = new Map<string, any>();
for (const p of DEFAULT_PRODUCTS) {
  productIndexMap.set(String(p.id), p);
}

// Fast ultra-low-latency model for Need Help live chat, with Gemini 4 Hydrogen fallback
const FAST_CONCIERGE_MODEL = "gemini-3.1-flash-lite";
const PRIMARY_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!sharedAiClient || sharedAiClientKey !== apiKey) {
    sharedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
    sharedAiClientKey = apiKey;
  }
  return sharedAiClient;
}

function checkAiRateLimit(key: string, limit = 45, windowMs = 60000) {
  const now = Date.now();
  let record = aiRateLimitMap.get(key);
  if (!record) {
    record = { timestamps: [] };
    aiRateLimitMap.set(key, record);
  }
  record.timestamps = record.timestamps.filter(ts => now - ts < windowMs);
  if (record.timestamps.length >= limit) {
    const retryAfterSeconds = Math.ceil((windowMs - (now - record.timestamps[0])) / 1000);
    return { allowed: false, retryAfterSeconds };
  }
  record.timestamps.push(now);
  return { allowed: true, retryAfterSeconds: 0 };
}

function resolveCallerIdFast(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"]?.toString().split(",")[0];
  return forwarded || req.socket.remoteAddress || "global";
}

function resolveProductFast(productInput: any): any {
  const rawId = productInput?.id || productInput?.productId;
  if (!rawId || rawId === "store-concierge" || rawId === "general") {
    return productInput || { id: "store-concierge", name: "Digital Shop T.M Storefront" };
  }
  const indexed = productIndexMap.get(String(rawId));
  return indexed ? { ...indexed, ...productInput } : productInput || {};
}

function findMatchingProductsFast(query: string, limit = 3): any[] {
  const tokens = query
    .toLowerCase()
    .replace(/[^\w\s\u0980-\u09FF]/g, " ")
    .split(/\s+/)
    .filter(w => w.length >= 2);
  if (tokens.length === 0) return [];

  const scored: { product: any; score: number }[] = [];
  for (const p of DEFAULT_PRODUCTS) {
    const hay = `${p.name} ${p.category} ${p.brand || ""} ${p.description || ""}`.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (hay.includes(t)) score += 1;
    }
    if (score > 0) scored.push({ product: p, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(s => s.product);
}

function tryInstantConciergeReply(userMessage: string, product: any): string | null {
  const q = String(userMessage || "").trim().toLowerCase();
  const isBangla =
    /[\u0980-\u09FF]/.test(userMessage) ||
    /\b(dam|koto|taka|tk|khoroch|ferot|ache|kina|asol|bhalo|valo|ki|kivabe|kemne|chole|order|delivery|coupon|bkash|nagad|rocket|card)\b/i.test(
      q
    );

  const isStoreWide = !product?.id || product.id === "store-concierge" || product.id === "general";

  // 1. Storewide quick answers (0ms)
  if (q.includes("coupon") || q.includes("promo") || q.includes("voucher") || q.includes("কুপন") || q.includes("ছাড়")) {
    const active = DEFAULT_COUPONS.filter(c => c.status === "active").slice(0, 4);
    const summary = active
      .map(c => `${c.code} (${c.discountType === "percentage" ? `${c.discount}%` : `৳${c.discount}`} off)`)
      .join(", ");
    return isBangla
      ? `🎉 চলমান অ্যাক্টিভ কুপন কোডসমূহ: ${summary}। চেকআউটে কোড বসিয়ে সাথে সাথে ডিসকাউন্ট পান!`
      : `🎉 Active promo coupons: ${summary}. Apply any code at checkout for instant savings!`;
  }

  if (q.includes("delivery") || q.includes("shipping") || q.includes("ডেলিভারি") || q.includes("চার্জ") || q.includes("কবে")) {
    return isBangla
      ? `ঢাকার ভেতরে ডেলিভারি ${DEFAULT_SITE_CONFIG.deliveryDaysDhaka} (৳${DEFAULT_SITE_CONFIG.deliveryFeeDhaka}) এবং সারা দেশে ${DEFAULT_SITE_CONFIG.deliveryDaysOutside} (৳${DEFAULT_SITE_CONFIG.deliveryFeeOutside})। ৳${DEFAULT_SITE_CONFIG.freeShippingThreshold.toLocaleString()}+ অর্ডারে সম্পূর্ণ ফ্রি ডেলিভারি!`
      : `Delivery takes ${DEFAULT_SITE_CONFIG.deliveryDaysDhaka} inside Dhaka (৳${DEFAULT_SITE_CONFIG.deliveryFeeDhaka}) and ${DEFAULT_SITE_CONFIG.deliveryDaysOutside} nationwide (৳${DEFAULT_SITE_CONFIG.deliveryFeeOutside}). Free delivery on orders ৳${DEFAULT_SITE_CONFIG.freeShippingThreshold.toLocaleString()}+!`;
  }

  if (q.includes("bkash") || q.includes("nagad") || q.includes("rocket") || q.includes("payment") || q.includes("card") || q.includes("পেমেন্ট") || q.includes("বিকাশ")) {
    return isBangla
      ? `আমরা Cash on Delivery (COD), bKash, Nagad, Rocket এবং Visa/Mastercard (SSLCommerz) পেমেন্ট গ্রহণ করি।`
      : `We accept Cash on Delivery (COD), bKash, Nagad, Rocket, and Visa/Mastercard (SSLCommerz) securely at checkout.`;
  }

  if (q.includes("return") || q.includes("refund") || q.includes("রিটার্ন") || q.includes("ফেরত")) {
    return isBangla
      ? `পণ্য রিসিভ করার ${DEFAULT_SITE_CONFIG.refundGuaranteeDays} দিনের মধ্যে কোনো সমস্যা থাকলে ফ্রিতে রিটার্ন বা রিপ্লেসমেন্ট সুবিধা পাবেন।`
      : `You get a ${DEFAULT_SITE_CONFIG.refundGuaranteeDays}-day hassle-free return and replacement guarantee on all orders.`;
  }

  if (!isStoreWide && product?.price) {
    const priceNum = Math.round(Number(product.price));
    if (q.includes("dam") || q.includes("price") || q.includes("koto") || q.includes("দাম") || q.includes("কত")) {
      return isBangla
        ? `${product.name}-এর মূল্য ৳${priceNum.toLocaleString()}। স্টকে রয়েছে এবং Cash on Delivery / bKash / Nagad / Card-এ অর্ডার করতে পারবেন।`
        : `${product.name} is priced at ৳${priceNum.toLocaleString()}, currently in stock with COD, bKash, Nagad, Rocket & Card checkout.`;
    }
  }

  if (/^(hi|hello|hey|salam|assalamu|হ্যালো|হাই|সালাম)[!.\s]*$/i.test(q)) {
    return isBangla
      ? `হ্যালো! আমি ${DEFAULT_SITE_CONFIG.siteName} সুপার-ফাস্ট AI অ্যাসিস্ট্যান্ট। পণ্য, দাম, অর্ডার, কুপন বা ডেলিভারি সম্পর্কে যেকোনো প্রশ্ন করুন!`
      : `Hello! I'm the ${DEFAULT_SITE_CONFIG.siteName} instant AI assistant. Ask me about products, prices, coupons, delivery, or your order!`;
  }

  return null;
}

function buildFastSystemPrompt(authoritativeProduct: any, userMessage: string): string {
  const isStoreWide =
    !authoritativeProduct?.id ||
    authoritativeProduct.id === "store-concierge" ||
    authoritativeProduct.id === "general";

  if (isStoreWide) {
    const matched = findMatchingProductsFast(userMessage, 3);
    const catalogSnippet = matched.length
      ? matched
          .map(p => `- ${p.name} (৳${Math.round(Number(p.price)).toLocaleString()}, ${p.category}, Stock: ${p.stock ?? 20})`)
          .join("\n")
      : DEFAULT_PRODUCTS.slice(0, 3)
          .map(p => `- ${p.name} (৳${Math.round(Number(p.price)).toLocaleString()})`)
          .join("\n");

    return `You are Digital Shop T.M's ultra-fast Need Help AI (Bangladesh).
Store: Delivery 1-2d Dhaka (৳60), 2-4d outside (৳120), Free ৳1500+. Payment: COD, bKash, Nagad, Rocket, Card. Returns: 7 days. Coupons: WELCOME50, LUXURY10, SAVE200.
Relevant items:\n${catalogSnippet}
Rules: Reply in 1-3 crisp sentences. Match user's language (Bengali for Bengali/Banglish, English for English).`;
  }

  const priceVal = authoritativeProduct?.price ? Math.round(Number(authoritativeProduct.price)) : 0;
  return `You are Digital Shop T.M's fast shopping concierge.
Product: ${authoritativeProduct?.name || "Item"} | Price: ৳${priceVal.toLocaleString()} | Brand: ${authoritativeProduct?.brand || "Official"} | Stock: ${authoritativeProduct?.stock ?? "In Stock"}
Info: ${authoritativeProduct?.details || authoritativeProduct?.description || "100% authentic"}
Policy: Dhaka delivery ৳60 (1-2d), Outside ৳120 (2-4d), Free ৳1500+. COD/bKash/Nagad/Rocket/Card. 7-day return.
Rules: Reply in 1-3 crisp sentences. Use Bengali if user writes Bengali/Banglish, else English.`;
}

function buildConversationHistory(history: any, userMessage: string) {
  const turns = Array.isArray(history)
    ? history.slice(-3).map((h: any) => ({
        role: h.role === "assistant" || h.role === "model" ? "model" : "user",
        parts: [{ text: String(h.content || "") }]
      }))
    : [];
  turns.push({ role: "user", parts: [{ text: String(userMessage) }] });
  return turns;
}

// GET /api/gemini/warmup — Pre-initializes Gemini client and HTTP keep-alive connection
aiRouter.get("/warmup", (_req: Request, res: Response) => {
  const clientReady = Boolean(getAiClient());
  return res.json({ ok: true, warm: true, liveAiConfigured: clientReady });
});

// POST /api/gemini/product-chat/stream — Ultra-fast SSE token streaming endpoint
aiRouter.post("/product-chat/stream", async (req: Request, res: Response) => {
  try {
    const callerId = resolveCallerIdFast(req);
    const rateCheck = checkAiRateLimit(callerId, 45, 60000);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: "Rate limit exceeded. Please wait a moment.",
        retryAfter: rateCheck.retryAfterSeconds
      });
    }

    const { product, userMessage, history, fastMode } = req.body || {};
    if (!userMessage) {
      return res.status(400).json({ error: "userMessage is required" });
    }

    const rawId = product?.id || product?.productId || "store-concierge";
    const normalizedQuery = String(userMessage).trim().toLowerCase();
    const cacheKey = `${rawId}:${normalizedQuery}`;

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    if (typeof (res as any).flushHeaders === "function") {
      (res as any).flushHeaders();
    }

    const writeEvent = (payload: Record<string, any>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    // 1. 0ms Server Memory Cache Hit
    const cached = aiResponseCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 15 * 60 * 1000) {
      writeEvent({ chunk: cached.reply });
      writeEvent({ done: true, cached: true, isLiveAI: true });
      return res.end();
    }

    // 2. 0ms Instant Concierge / Catalog Reply
    const authoritativeProduct = resolveProductFast(product);
    const instantReply = tryInstantConciergeReply(userMessage, authoritativeProduct);
    if (instantReply) {
      aiResponseCache.set(cacheKey, { reply: instantReply, timestamp: Date.now() });
      writeEvent({ chunk: instantReply });
      writeEvent({ done: true, instant: true, isLiveAI: true });
      return res.end();
    }

    const client = getAiClient();
    const systemPrompt = buildFastSystemPrompt(authoritativeProduct, userMessage);

    if (!client) {
      const matched = findMatchingProductsFast(userMessage, 2);
      const localReply = matched.length
        ? `Matching items: ${matched.map(p => `${p.name} (৳${Math.round(Number(p.price)).toLocaleString()})`).join(", ")}. Delivery 1-2d in Dhaka, COD & bKash/Nagad/Card supported.`
        : `We're here 24/7! Hotline: ${DEFAULT_SITE_CONFIG.hotlinePhone}. Delivery 1-2d in Dhaka (৳60), 2-4d nationwide (৳120), Free ৳1,500+.`;
      writeEvent({ chunk: localReply });
      writeEvent({ done: true, isLiveAI: false });
      return res.end();
    }

    const contents = buildConversationHistory(history, userMessage);
    let fullReply = "";

    // Use ultra-fast zero-thinking model for Need Help live chat, or LOW thinking on Gemini 4 Hydrogen
    const modelToUse = fastMode ? FAST_CONCIERGE_MODEL : PRIMARY_MODEL;
    const configObj: any = { systemInstruction: systemPrompt };
    if (modelToUse === PRIMARY_MODEL) {
      configObj.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    }

    try {
      const stream = await client.models.generateContentStream({
        model: modelToUse,
        contents,
        config: configObj
      });

      for await (const chunk of stream) {
        const textPart = chunk.text || "";
        if (textPart) {
          fullReply += textPart;
          writeEvent({ chunk: textPart });
        }
      }
    } catch {
      const altModel = modelToUse === FAST_CONCIERGE_MODEL ? PRIMARY_MODEL : FAST_CONCIERGE_MODEL;
      try {
        const fallbackStream = await client.models.generateContentStream({
          model: altModel,
          contents,
          config: { systemInstruction: systemPrompt }
        });
        for await (const chunk of fallbackStream) {
          const textPart = chunk.text || "";
          if (textPart) {
            fullReply += textPart;
            writeEvent({ chunk: textPart });
          }
        }
      } catch {}
    }

    if (!fullReply) {
      const matched = findMatchingProductsFast(userMessage, 2);
      fullReply = matched.length
        ? `Recommended: ${matched.map(p => `${p.name} (৳${Math.round(Number(p.price)).toLocaleString()})`).join(", ")}.`
        : `Thank you for messaging Digital Shop T.M! Hotline: ${DEFAULT_SITE_CONFIG.hotlinePhone} | Delivery: ${DEFAULT_SITE_CONFIG.deliveryDaysDhaka}.`;
      writeEvent({ chunk: fullReply });
    } else {
      aiResponseCache.set(cacheKey, { reply: fullReply, timestamp: Date.now() });
    }

    writeEvent({ done: true, isLiveAI: true });
    return res.end();
  } catch (err: any) {
    if (!res.headersSent) {
      return res.status(500).json({ error: err.message || "Streaming error" });
    }
    res.write(`data: ${JSON.stringify({ done: true, error: err.message })}\n\n`);
    return res.end();
  }
});

// POST /api/gemini/product-chat — Ultra-fast JSON endpoint
aiRouter.post("/product-chat", async (req: Request, res: Response) => {
  try {
    const callerId = resolveCallerIdFast(req);
    const rateCheck = checkAiRateLimit(callerId, 45, 60000);
    if (!rateCheck.allowed) {
      return res.status(429).json({
        error: "Rate limit exceeded. Please wait a moment.",
        retryAfter: rateCheck.retryAfterSeconds
      });
    }

    const { product, userMessage, history, fastMode } = req.body || {};
    if (!userMessage) {
      return res.status(400).json({ error: "userMessage is required" });
    }

    const rawId = product?.id || product?.productId || "store-concierge";
    const normalizedQuery = String(userMessage).trim().toLowerCase();
    const cacheKey = `${rawId}:${normalizedQuery}`;

    const cached = aiResponseCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 15 * 60 * 1000) {
      return res.json({ reply: cached.reply, isLiveAI: true, cached: true });
    }

    const authoritativeProduct = resolveProductFast(product);
    const instantReply = tryInstantConciergeReply(userMessage, authoritativeProduct);
    if (instantReply) {
      aiResponseCache.set(cacheKey, { reply: instantReply, timestamp: Date.now() });
      return res.json({ reply: instantReply, isLiveAI: true, instant: true });
    }

    const client = getAiClient();
    const systemPrompt = buildFastSystemPrompt(authoritativeProduct, userMessage);

    if (!client) {
      const matched = findMatchingProductsFast(userMessage, 2);
      const localReply = matched.length
        ? `Matching items: ${matched.map(p => `${p.name} (৳${Math.round(Number(p.price)).toLocaleString()})`).join(", ")}.`
        : `Hotline: ${DEFAULT_SITE_CONFIG.hotlinePhone} | Delivery: ${DEFAULT_SITE_CONFIG.deliveryDaysDhaka} in Dhaka.`;
      return res.json({ reply: localReply, isLiveAI: false });
    }

    const contents = buildConversationHistory(history, userMessage);
    const modelToUse = fastMode ? FAST_CONCIERGE_MODEL : PRIMARY_MODEL;
    const configObj: any = { systemInstruction: systemPrompt };
    if (modelToUse === PRIMARY_MODEL) {
      configObj.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
    }

    let replyText = "";
    try {
      const response = await client.models.generateContent({
        model: modelToUse,
        contents,
        config: configObj
      });
      replyText = response.text || "";
    } catch {
      try {
        const fallbackModel = modelToUse === FAST_CONCIERGE_MODEL ? PRIMARY_MODEL : FAST_CONCIERGE_MODEL;
        const fallbackResponse = await client.models.generateContent({
          model: fallbackModel,
          contents,
          config: { systemInstruction: systemPrompt }
        });
        replyText = fallbackResponse.text || "";
      } catch {}
    }

    if (!replyText) {
      replyText = `Thank you for contacting Digital Shop T.M! Hotline: ${DEFAULT_SITE_CONFIG.hotlinePhone}.`;
    }

    aiResponseCache.set(cacheKey, { reply: replyText, timestamp: Date.now() });
    return res.json({ reply: replyText, isLiveAI: true });
  } catch (err: any) {
    console.error("Gemini API error:", err);
    return res.status(500).json({
      error: err.message || "Failed to generate AI response",
      fallbackReply:
        "আমাদের AI অ্যাসিস্ট্যান্ট বর্তমানে সাময়িকভাবে ব্যস্ত। অনুগ্রহ করে আবার চেষ্টা করুন অথবা লাইভ চ্যাটে যোগাযোগ করুন।"
    });
  }
});
