import { Router, Request, Response } from "express";
import {
  listCollection,
  getDocument,
  upsertDocument,
  deleteDocument,
  findOneByField,
  getDhakaDateString
} from "../config/database.js";
import { DEFAULT_PRODUCTS, DEFAULT_COUPONS, DEFAULT_SITE_CONFIG } from "../data/defaultData.js";
import { AuthenticatedRequest, requireAdmin } from "../middleware/auth.js";
import { getLiveSiteConfig } from "./configRoutes.js";
import { markPaymentBoundToOrder, normalizeBDPhone } from "./paymentRoutes.js";
import { dispatchN8nEvent } from "../services/n8nService.js";

export const orderRouter = Router();

export async function hasUsedTransactionId(cleanTrx: string): Promise<string | null> {
  if (!cleanTrx) return null;
  const upper = cleanTrx.trim().toUpperCase();

  const match = await findOneByField("orders", "transactionId", upper);
  if (match?.id) return match.id;

  const { docs } = await listCollection("orders", 500);
  const found = docs.find(
    (o) => o.transactionId && String(o.transactionId).trim().toUpperCase() === upper
  );
  return found ? found.id : null;
}

export function resolveDeliveryZone(
  deliveryRegion?: string,
  address?: { division?: string; district?: string; fullAddress?: string }
): "dhaka" | "sub-dhaka" | "outside" {
  const regionStr = String(deliveryRegion || "").trim().toLowerCase();
  const divisionStr = String(address?.division || "").trim().toLowerCase();
  const districtStr = String(address?.district || "").trim().toLowerCase();

  // Explicit zone strings first
  if (regionStr === "dhaka" || regionStr === "dhaka-city") return "dhaka";
  if (regionStr === "sub-dhaka" || regionStr === "subdhaka") return "sub-dhaka";
  if (regionStr === "outside" || regionStr === "outside-dhaka") return "outside";

  // Check structured BD division & district IDs/names
  if (districtStr === "18" || districtStr === "dhaka" || districtStr.includes("dhaka city")) {
    return "dhaka";
  }
  if (divisionStr === "3" || divisionStr.includes("dhaka")) {
    return "sub-dhaka";
  }
  if (
    regionStr === "18" ||
    (regionStr.includes("dhaka") && !regionStr.includes("sub") && !regionStr.includes("outside"))
  ) {
    return "dhaka";
  }
  if (
    regionStr === "3" ||
    regionStr.includes("gazipur") ||
    regionStr.includes("narayanganj") ||
    regionStr.includes("savar") ||
    regionStr.includes("keraniganj") ||
    regionStr.includes("sub")
  ) {
    return "sub-dhaka";
  }
  return "outside";
}

export async function calculateOrderPricingServer(
  items: any[],
  couponCode?: string,
  deliveryRegion: string = "dhaka",
  paymentMethod: string = "cod",
  address?: { division?: string; district?: string; fullAddress?: string }
) {
  const cleanCode = couponCode && typeof couponCode === "string" ? couponCode.trim().toUpperCase() : "";

  const [productDocs, couponRes, configRes] = await Promise.all([
    Promise.all(
      items.map((item) => {
        const rawId = item?.productId || item?.product?.id || item?.id;
        return getDocument("products", String(rawId));
      })
    ),
    cleanCode ? getDocument("coupons", cleanCode) : Promise.resolve({ data: null, source: "none" }),
    getLiveSiteConfig()
  ]);

  let calculatedSubtotal = 0;
  const verifiedItems: any[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const rawId = item?.productId || item?.product?.id || item?.id;
    const productId = String(rawId);

    const dbProd = productDocs[i]?.data;
    const catalogProduct: any =
      dbProd || DEFAULT_PRODUCTS.find((p: any) => String(p.id) === productId) || null;

    const liveStock =
      catalogProduct && catalogProduct.stock !== undefined ? Number(catalogProduct.stock) : 50;
    const requestedQty = Math.max(1, Math.floor(Number(item.quantity) || 1));

    if (liveStock < requestedQty) {
      throw new Error(
        `Insufficient stock for "${catalogProduct?.name || item.name || "item"}". Available: ${liveStock}, requested: ${requestedQty}`
      );
    }

    const quantity = Math.min(requestedQty, liveStock, 99);

    let price = catalogProduct ? Math.round(Number(catalogProduct.price)) : 0;
    if (!price || price <= 0) {
      price = Math.round(Number(item.price || item.product?.price || 0));
    }
    if (price <= 0) {
      throw new Error(`Invalid price for product "${catalogProduct?.name || item.name || productId}".`);
    }

    const itemSubtotal = price * quantity;
    calculatedSubtotal += itemSubtotal;

    verifiedItems.push({
      ...item,
      id: productId,
      productId,
      name: catalogProduct?.name || item.name || "Product",
      image: catalogProduct?.image || item.image || "",
      quantity,
      price,
      subtotal: itemSubtotal,
      product: catalogProduct || item.product || { id: productId, name: item.name || "Product", price }
    });
  }

  let calculatedDiscount = 0;
  let verifiedCoupon: any = null;
  let couponFreeShipping = false;

  if (cleanCode) {
    const remoteCoupon = couponRes?.data;
    const foundCoupon =
      remoteCoupon ||
      DEFAULT_COUPONS.find(
        (c: any) => c.code.toUpperCase() === cleanCode || c.id.toUpperCase() === cleanCode
      );

    if (foundCoupon && foundCoupon.status === "active") {
      const todayDhaka = getDhakaDateString(new Date());
      const isDateValid =
        (!foundCoupon.validFrom || foundCoupon.validFrom <= todayDhaka) &&
        (!foundCoupon.validUntil || foundCoupon.validUntil >= todayDhaka);
      const isUsageValid =
        !foundCoupon.usageLimit || (Number(foundCoupon.usage) || 0) < Number(foundCoupon.usageLimit);
      const isSpendValid = calculatedSubtotal >= (Number(foundCoupon.minSpend) || 0);

      if (isDateValid && isUsageValid && isSpendValid) {
        verifiedCoupon = foundCoupon;
        if (foundCoupon.freeShipping) {
          couponFreeShipping = true;
        }
        if (foundCoupon.discountType === "percentage") {
          let discountBDT = (calculatedSubtotal * Number(foundCoupon.discount)) / 100;
          if (foundCoupon.maxDiscount && discountBDT > Number(foundCoupon.maxDiscount)) {
            discountBDT = Number(foundCoupon.maxDiscount);
          }
          calculatedDiscount = Math.round(discountBDT);
        } else {
          calculatedDiscount = Math.round(
            Math.min(Number(foundCoupon.discount || 0), calculatedSubtotal)
          );
        }
      }
    }
  }

  const siteCfg = configRes.config || DEFAULT_SITE_CONFIG;

  const deliveryZone = resolveDeliveryZone(deliveryRegion, address);

  const freeShippingThreshold = Number(
    siteCfg.freeShippingThreshold ?? DEFAULT_SITE_CONFIG.freeShippingThreshold ?? 1500
  );
  const qualifiesForFreeShipping =
    couponFreeShipping || (freeShippingThreshold > 0 && calculatedSubtotal >= freeShippingThreshold);

  let deliveryCharge = 0;
  if (!qualifiesForFreeShipping) {
    if (deliveryZone === "dhaka") deliveryCharge = Number(siteCfg.deliveryFeeDhaka ?? 60);
    else if (deliveryZone === "sub-dhaka") deliveryCharge = Number(siteCfg.deliveryFeeSubDhaka ?? 100);
    else deliveryCharge = Number(siteCfg.deliveryFeeOutside ?? 120);
  }

  const codFee =
    String(paymentMethod || "cod").toLowerCase() === "cod" ? Number(siteCfg.codHandlingFee ?? 0) : 0;

  const calculatedTotal = Math.round(
    Math.max(0, calculatedSubtotal + deliveryCharge + codFee - calculatedDiscount)
  );

  return {
    verifiedItems,
    deliveryZone,
    subtotal: Math.round(calculatedSubtotal),
    deliveryCharge: Math.round(deliveryCharge + codFee),
    baseDeliveryFee: Math.round(deliveryCharge),
    codFee: Math.round(codFee),
    discount: Math.round(calculatedDiscount),
    total: Math.round(calculatedTotal),
    paymentAmountBDT: Math.round(calculatedTotal),
    couponApplied: verifiedCoupon ? verifiedCoupon.code : null
  };
}

// POST /api/orders/calculate
orderRouter.post("/calculate", async (req: Request, res: Response) => {
  try {
    const { items, couponCode, deliveryRegion, deliveryZone, address, paymentMethod } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "items array is required" });
    }
    const pricing = await calculateOrderPricingServer(
      items,
      couponCode,
      deliveryZone || deliveryRegion,
      paymentMethod,
      address
    );
    return res.json(pricing);
  } catch (err: any) {
    return res.status(500).json({ error: err.message || "Failed to calculate pricing" });
  }
});

// POST /api/orders/calculate-and-create (also aliased at POST /api/orders)
async function handleCreateOrder(req: AuthenticatedRequest, res: Response) {
  try {
    const {
      items,
      couponCode,
      address,
      paymentMethod,
      transactionId,
      senderNumber,
      deliveryRegion,
      deliveryZone,
      paymentId,
      paymentStatus,
      cardBrand,
      cardLast4
    } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Order must contain at least one valid item" });
    }

    if (!address || (!address.fullName && !address.name) || !address.phone || !address.fullAddress) {
      return res.status(400).json({ error: "Valid delivery recipient name, phone number, and address are required." });
    }

    const userId = req.user?.uid || req.user?.id || "guest";

    if (userId !== "guest") {
      const { data: userDoc } = await getDocument("users", userId);
      if (userDoc?.restricted === true) {
        return res.status(403).json({
          error: "Your account has been restricted from placing orders. Please contact customer support."
        });
      }
    }

    const { config } = await getLiveSiteConfig();
    const cleanMethod = String(paymentMethod || "cod").toLowerCase();
    const cleanTrx = transactionId ? String(transactionId).trim().toUpperCase() : "";
    const normalizedSender = senderNumber ? normalizeBDPhone(senderNumber) || String(senderNumber).trim() : "";

    if (cleanMethod === "cod" && config?.enableCOD === false) {
      return res.status(403).json({ error: "Cash on Delivery is currently disabled." });
    }
    if ((cleanMethod === "bkash" || cleanMethod === "nagad" || cleanMethod === "rocket") && config?.enableBkashNagad === false) {
      return res.status(403).json({ error: "Mobile banking payments are currently disabled." });
    }
    if (cleanMethod === "card" && config?.enableCard === false) {
      return res.status(403).json({ error: "Card payments are currently disabled." });
    }

    if (cleanMethod === "bkash" || cleanMethod === "nagad" || cleanMethod === "rocket") {
      if (!normalizeBDPhone(normalizedSender)) {
        return res.status(400).json({ error: "Please enter a valid 11-digit BD mobile wallet number." });
      }
      if (!/^[A-Z0-9]{6,24}$/.test(cleanTrx)) {
        return res.status(400).json({ error: "Please enter a valid Transaction ID (6-24 characters)." });
      }
      const duplicateOrderId = await hasUsedTransactionId(cleanTrx);
      if (duplicateOrderId) {
        return res.status(409).json({
          error: `Transaction ID "${cleanTrx}" has already been verified for order #${duplicateOrderId}. Duplicate transaction IDs cannot be reused.`
        });
      }
    } else if (cleanMethod === "card") {
      if (!cleanTrx || !paymentId) {
        return res.status(400).json({ error: "Card payment verification is required before placing order." });
      }
      const duplicateOrderId = await hasUsedTransactionId(cleanTrx);
      if (duplicateOrderId) {
        return res.status(409).json({
          error: `Payment transaction "${cleanTrx}" is already linked to order #${duplicateOrderId}.`
        });
      }
    }

    const regionHint = deliveryZone || deliveryRegion;
    const pricing = await calculateOrderPricingServer(items, couponCode, regionHint, cleanMethod, address);

    const orderId = `LSM-${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
    const resolvedPaymentStatus =
      paymentStatus || (cleanMethod === "cod" ? "unpaid" : cleanTrx ? "paid" : "unpaid");

    const verifiedOrder = {
      id: orderId,
      userId,
      items: pricing.verifiedItems,
      address: address || {},
      deliveryZone: pricing.deliveryZone,
      subtotal: pricing.subtotal,
      baseDeliveryFee: pricing.baseDeliveryFee,
      codFee: pricing.codFee,
      deliveryCharge: pricing.deliveryCharge,
      discount: pricing.discount,
      total: pricing.total,
      paymentMethod: cleanMethod,
      paymentStatus: resolvedPaymentStatus,
      paymentId: paymentId || "",
      ...(cardBrand ? { cardBrand } : {}),
      ...(cardLast4 ? { cardLast4 } : {}),
      status: "pending",
      createdAt: new Date().toISOString(),
      transactionId: cleanTrx,
      senderNumber: normalizedSender,
      paymentAmount: pricing.paymentAmountBDT,
      couponCode: pricing.couponApplied,
      serverVerified: true
    };

    // Decrement product stock, increment coupon usage, save order & bind payment in parallel
    const nowIso = new Date().toISOString();
    const postWriteTasks: Promise<unknown>[] = [
      upsertDocument("orders", orderId, verifiedOrder),
      ...pricing.verifiedItems.map(async (item) => {
        const { data: prod } = await getDocument("products", String(item.productId));
        if (prod) {
          const nextStock = Math.max(0, Number(prod.stock ?? 50) - item.quantity);
          const nextSold = (Number(prod.soldCount) || 0) + item.quantity;
          await upsertDocument("products", String(item.productId), {
            stock: nextStock,
            soldCount: nextSold,
            updatedAt: nowIso
          });
        }
      })
    ];

    if (pricing.couponApplied) {
      const codeUpper = pricing.couponApplied.toUpperCase();
      postWriteTasks.push(
        (async () => {
          const { data: coup } = await getDocument("coupons", codeUpper);
          if (coup) {
            await upsertDocument("coupons", codeUpper, {
              usage: (Number(coup.usage) || 0) + 1,
              totalDiscountGiven: (Number(coup.totalDiscountGiven) || 0) + pricing.discount,
              updatedAt: nowIso
            });
          }
        })()
      );
    }

    if (paymentId) {
      postWriteTasks.push(markPaymentBoundToOrder(String(paymentId), orderId));
    }

    await Promise.all(postWriteTasks);

    // Non-blocking n8n webhook notification for newly placed orders
    void dispatchN8nEvent("order.created", {
      orderId,
      total: pricing.total,
      paymentMethod: cleanMethod,
      paymentStatus: resolvedPaymentStatus,
      customerName: address?.fullName || address?.name || "",
      customerEmail: address?.email || "",
      phone: address?.phone || normalizedSender || "",
      itemCount: pricing.verifiedItems.length,
      createdAt: verifiedOrder.createdAt
    });

    return res.status(201).json({
      success: true,
      order: verifiedOrder
    });
  } catch (err: any) {
    console.error("Order calculation and creation error:", err);
    return res.status(400).json({ error: err.message || "Failed to calculate and create order" });
  }
}

orderRouter.post("/calculate-and-create", handleCreateOrder);
orderRouter.post("/", handleCreateOrder);

// GET /api/orders - list orders
orderRouter.get("/", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { docs, source } = await listCollection("orders", 500);
    let orders = [...docs].sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );

    const { status, phone, email, userId } = req.query;
    if (userId) {
      orders = orders.filter(o => String(o.userId) === String(userId));
    } else if (req.user && !req.isAdmin && !req.query.all) {
      // If authenticated non-admin requests orders without filter, scope to their userId
      orders = orders.filter(o => String(o.userId) === String(req.user.id || req.user.uid));
    }
    if (status) orders = orders.filter(o => o.status === status);
    if (phone) orders = orders.filter(o => (o.address?.phone || o.customer?.phone || "").includes(String(phone)));
    if (email) orders = orders.filter(o => (o.address?.email || o.customer?.email || "").includes(String(email)));

    return res.json({
      success: true,
      source,
      count: orders.length,
      orders
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/orders/track/:query
orderRouter.get("/track/:query", async (req: Request, res: Response) => {
  try {
    const rawQuery = (req.params.query || "").trim();
    if (!rawQuery) return res.status(400).json({ found: false, error: "Query is required" });

    const queryUpper = rawQuery.toUpperCase();
    const cleanPhone = rawQuery.replace(/\D/g, "");

    const { data: directMatch } = await getDocument("orders", queryUpper);
    if (directMatch) {
      return res.json({ success: true, found: true, order: directMatch });
    }

    const { docs } = await listCollection("orders", 500);
    const found = docs.find(o => {
      if (String(o.id).toUpperCase() === queryUpper) return true;
      if (cleanPhone.length >= 7) {
        const p1 = (o.address?.phone || "").replace(/\D/g, "");
        return p1 && p1.includes(cleanPhone);
      }
      return false;
    });

    if (found) {
      return res.json({ success: true, found: true, order: found });
    }

    return res.status(404).json({ success: false, found: false, error: "Order not found" });
  } catch (e: any) {
    return res.status(500).json({ success: false, error: e.message || "Tracking lookup failed" });
  }
});

// GET /api/orders/invoice/:orderId
orderRouter.get("/invoice/:orderId", async (req: Request, res: Response) => {
  try {
    const rawId = (req.params.orderId || "").trim().replace(/^#/, "");
    if (!rawId) return res.status(400).json({ found: false, error: "Order ID required" });

    const upper = rawId.toUpperCase();
    const strippedPrefix = upper.replace(/^(INV|BNK)-/, "");

    const matchesId = (candidate: any) => {
      const idStr = String(candidate?.id || "").toUpperCase();
      if (!idStr) return false;
      if (idStr === upper) return true;
      const cleanId = idStr.replace(/[^A-Z0-9]/g, "");
      if (strippedPrefix.length >= 6 && cleanId.startsWith(strippedPrefix)) return true;
      if (strippedPrefix.length >= 6 && idStr.endsWith(strippedPrefix)) return true;
      return false;
    };

    let { data: foundOrder } = await getDocument("orders", rawId);
    if (!foundOrder && upper !== rawId) {
      const alt = await getDocument("orders", upper);
      foundOrder = alt.data;
    }

    if (!foundOrder) {
      const { docs: allOrders } = await listCollection("orders", 500);
      foundOrder = allOrders.find(matchesId) || null;
    }

    if (!foundOrder) {
      return res.status(404).json({ found: false, error: "Order not found" });
    }

    if (req.query.format === "html") {
      const { config: storeCfg } = await getLiveSiteConfig();
      const storeName = storeCfg?.siteName || "Zentro";
      const storeAddr = storeCfg?.officeAddress || "Suite 6B, Navana Tower, 45 Gulshan Avenue, Dhaka-1212";
      const storePhone = storeCfg?.hotlinePhone || "+880 9612-880000";
      const items = Array.isArray(foundOrder.items) ? foundOrder.items : [];
      const esc = (s: any) =>
        String(s ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      const subtotalNum = Number(foundOrder.subtotal ?? items.reduce((sum: number, it: any) => sum + Number(it.price || 0) * Math.max(1, Number(it.quantity) || 1), 0));
      const deliveryNum = Number(foundOrder.deliveryCharge || 0);
      const codFeeNum = Number(foundOrder.codFee || 0);
      const baseDelivNum = foundOrder.baseDeliveryFee !== undefined ? Number(foundOrder.baseDeliveryFee) : Math.max(0, deliveryNum - codFeeNum);
      const discountNum = Number(foundOrder.discount || 0);
      const totalNum = Number(foundOrder.total ?? Math.max(0, subtotalNum + deliveryNum - discountNum));
      const isPaid = String(foundOrder.paymentStatus || "").toLowerCase() === "paid" || ["delivered", "completed"].includes(String(foundOrder.status || "").toLowerCase());
      const addr = foundOrder.address || {};
      const itemsHtml = items
        .map((it: any) => {
          const qty = Math.max(1, Number(it.quantity) || 1);
          const price = Number(it.price || it.product?.price || 0);
          return `
          <tr>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;">${esc(it.name || it.product?.name || "Product")}${it.selectedSize ? ` <small style="color:#6b7280;">(${esc(it.selectedSize)})</small>` : ""}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:center;">${qty}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">৳${Math.round(price).toLocaleString()}</td>
            <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:700;">৳${Math.round(price * qty).toLocaleString()}</td>
          </tr>`;
        })
        .join("");

      return res.send(
        `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Official Bill #${esc(foundOrder.id)}</title><style>@media print{.no-print{display:none!important}body{padding:0!important}}</style></head><body style="font-family:system-ui,-apple-system,sans-serif;padding:32px;max-width:780px;margin:auto;color:#111827;background:#fff;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111827;padding-bottom:16px;margin-bottom:20px;">
            <div>
              <h1 style="margin:0;font-size:22px;font-weight:900;">${esc(storeName)}</h1>
              <p style="margin:4px 0 0;font-size:12px;color:#4b5563;">${esc(storeAddr)}</p>
              <p style="margin:2px 0 0;font-size:12px;color:#4b5563;">Hotline: ${esc(storePhone)}</p>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#6b7280;font-weight:700;">Official Digital Bill</div>
              <div style="font-size:18px;font-weight:900;font-family:monospace;">#${esc(foundOrder.id)}</div>
              <div style="display:inline-block;margin-top:6px;padding:3px 10px;border-radius:6px;font-size:11px;font-weight:800;background:${isPaid ? "#dcfce7;color:#166534" : "#fef3c7;color:#92400e"};">${isPaid ? "PAID" : "DUE ON DELIVERY"}</div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;gap:20px;margin-bottom:20px;font-size:13px;">
            <div style="flex:1;background:#f9fafb;padding:12px 14px;border-radius:8px;border:1px solid #e5e7eb;">
              <div style="font-size:10px;text-transform:uppercase;font-weight:800;color:#6b7280;margin-bottom:4px;">Billed To</div>
              <div style="font-weight:800;">${esc(addr.fullName || addr.name || "Customer")}</div>
              <div>${esc(addr.phone || "")}</div>
              <div style="color:#4b5563;margin-top:4px;">${esc(addr.fullAddress || "")}</div>
            </div>
            <div style="flex:1;background:#f9fafb;padding:12px 14px;border-radius:8px;border:1px solid #e5e7eb;">
              <div style="font-size:10px;text-transform:uppercase;font-weight:800;color:#6b7280;margin-bottom:4px;">Payment Details</div>
              <div>Method: <strong>${esc(String(foundOrder.paymentMethod || "cod").toUpperCase())}</strong></div>
              ${foundOrder.transactionId ? `<div>TrxID: <strong style="font-family:monospace;">${esc(foundOrder.transactionId)}</strong></div>` : ""}
              ${foundOrder.senderNumber ? `<div>Sender: <strong>${esc(foundOrder.senderNumber)}</strong></div>` : ""}
              <div>Date: ${esc(new Date(foundOrder.createdAt || Date.now()).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }))}</div>
            </div>
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <thead><tr style="background:#111827;color:#fff;"><th align="left" style="padding:10px 12px;">Item</th><th style="padding:10px 12px;">Qty</th><th align="right" style="padding:10px 12px;">Unit Price</th><th align="right" style="padding:10px 12px;">Amount</th></tr></thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <div style="margin-top:18px;margin-left:auto;max-width:300px;font-size:13px;">
            <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Subtotal</span><strong>৳${Math.round(subtotalNum).toLocaleString()}</strong></div>
            <div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Delivery Charge</span><strong>${baseDelivNum === 0 ? "FREE" : `৳${Math.round(baseDelivNum).toLocaleString()}`}</strong></div>
            ${codFeeNum > 0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>COD Handling Fee</span><strong>৳${Math.round(codFeeNum).toLocaleString()}</strong></div>` : ""}
            ${discountNum > 0 ? `<div style="display:flex;justify-content:space-between;padding:4px 0;color:#059669;"><span>Discount${foundOrder.couponCode ? ` (${esc(foundOrder.couponCode)})` : ""}</span><strong>-৳${Math.round(discountNum).toLocaleString()}</strong></div>` : ""}
            <div style="display:flex;justify-content:space-between;padding:10px 0 4px;margin-top:6px;border-top:2px solid #111827;font-size:16px;font-weight:900;"><span>Grand Total</span><span>৳${Math.round(totalNum).toLocaleString()}</span></div>
          </div>
          <div class="no-print" style="margin-top:24px;text-align:right;">
            <button onclick="window.print()" style="background:#FF6B00;color:#fff;border:none;padding:10px 18px;border-radius:8px;font-weight:800;cursor:pointer;">Print Official Bill</button>
          </div>
        </body></html>`
      );
    }

    return res.json({ found: true, order: foundOrder });
  } catch (e: any) {
    return res.status(500).json({ found: false, error: e.message || "Failed to retrieve invoice" });
  }
});

// PUT /api/orders/:id - update any order fields (Admin or order owner cancellation)
orderRouter.put("/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { data: existing } = await getDocument("orders", id);
    if (!existing) {
      return res.status(404).json({ success: false, error: "Order not found" });
    }

    const uid = req.user?.id || req.user?.uid;
    if (!req.isAdmin && uid && existing.userId !== uid) {
      return res.status(403).json({ success: false, error: "Permission denied" });
    }

    const updates = { ...(req.body || {}), updatedAt: new Date().toISOString() };
    const { doc } = await upsertDocument("orders", id, updates);
    return res.json({ success: true, order: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/orders/:id/status (Admin required)
orderRouter.put("/:id/status", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    const updates = { status, updatedAt: new Date().toISOString() };
    const { doc } = await upsertDocument("orders", id, updates);

    void dispatchN8nEvent("order.status_updated", {
      orderId: id,
      status,
      updatedBy: req.user?.email || "admin",
      updatedAt: updates.updatedAt
    });

    return res.json({ success: true, message: "Order status updated", updates, order: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE /api/orders/:id (Admin required)
orderRouter.delete("/:id", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    await deleteDocument("orders", id);
    return res.json({ success: true, message: "Order deleted" });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
