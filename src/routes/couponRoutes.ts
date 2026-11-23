import { Router, Request, Response } from "express";
import { DEFAULT_COUPONS, CouponItem } from "../data/defaultData.js";
import {
  listCollection,
  getDocument,
  upsertDocument,
  deleteDocument,
  getDhakaDateString
} from "../config/database.js";
import { requireAdmin, AuthenticatedRequest } from "../middleware/auth.js";
import { getLiveSiteConfig } from "./configRoutes.js";

export const couponRouter = Router();

export async function getAllCoupons(): Promise<CouponItem[]> {
  const { docs } = await listCollection("coupons", 200);
  if (docs.length > 0) {
    return docs.map(d => ({ id: d.id || d.code, ...d } as CouponItem));
  }
  return DEFAULT_COUPONS;
}

// GET /api/coupons/public - public active non-secret vouchers
couponRouter.get("/public", async (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  try {
    const coupons = await getAllCoupons();
    const todayDhaka = getDhakaDateString(new Date());

    const publicActive = coupons
      .filter((c: any) =>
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

    return res.json({ success: true, count: publicActive.length, coupons: publicActive });
  } catch (e: any) {
    return res.status(500).json({ error: e.message || "Failed to fetch public coupons" });
  }
});

// POST /api/coupons/validate - validate coupon for checkout
couponRouter.post("/validate", async (req: Request, res: Response) => {
  try {
    const { config } = await getLiveSiteConfig();
    if (config?.showCouponCode !== true) {
      return res.status(403).json({
        valid: false,
        error: "Coupon system is currently turned OFF by Admin."
      });
    }

    const { code, subtotalBDT, subtotal } = req.body || {};
    const cleanCode = String(code || "").trim().toUpperCase();
    if (!cleanCode) {
      return res.status(400).json({ valid: false, error: "Please enter a coupon code" });
    }

    const { data: remoteCoupon } = await getDocument("coupons", cleanCode);
    const coupon =
      remoteCoupon ||
      DEFAULT_COUPONS.find(
        c => c.code.toUpperCase() === cleanCode || c.id.toUpperCase() === cleanCode
      );

    if (!coupon) {
      return res.status(404).json({ valid: false, error: "Invalid coupon code. Please check and try again." });
    }

    if (coupon.status === "disabled") {
      return res.status(400).json({ valid: false, error: "This coupon code is currently disabled." });
    }

    const todayDhaka = getDhakaDateString(new Date());
    if (coupon.validFrom && coupon.validFrom > todayDhaka) {
      return res.status(400).json({ valid: false, error: `This coupon will be valid starting from ${coupon.validFrom}.` });
    }

    if (coupon.validUntil && coupon.validUntil < todayDhaka) {
      return res.status(400).json({ valid: false, error: "This coupon code has expired." });
    }

    if (coupon.usageLimit && (Number(coupon.usage) || 0) >= Number(coupon.usageLimit)) {
      return res.status(400).json({ valid: false, error: "This coupon has reached its maximum usage limit." });
    }

    const orderSubtotal = Math.max(0, Number(subtotalBDT !== undefined ? subtotalBDT : subtotal) || 0);
    if (coupon.minSpend && orderSubtotal < Number(coupon.minSpend)) {
      return res.status(400).json({
        valid: false,
        error: `Minimum spend of ৳${Number(coupon.minSpend).toLocaleString()} required to apply this coupon.`
      });
    }

    let calculatedDiscount = 0;
    if (coupon.discountType === "percentage") {
      calculatedDiscount = Math.round(orderSubtotal * (Number(coupon.discount) / 100));
      if (coupon.maxDiscount && calculatedDiscount > Number(coupon.maxDiscount)) {
        calculatedDiscount = Number(coupon.maxDiscount);
      }
    } else {
      calculatedDiscount = Math.min(Number(coupon.discount), orderSubtotal);
    }

    return res.json({
      valid: true,
      coupon: {
        id: coupon.id || coupon.code,
        code: coupon.code,
        discountType: coupon.discountType,
        discount: coupon.discount,
        maxDiscount: coupon.maxDiscount,
        minSpend: coupon.minSpend,
        freeShipping: Boolean((coupon as any).freeShipping)
      },
      discountBDT: calculatedDiscount
    });
  } catch (e: any) {
    return res.status(500).json({ valid: false, error: e.message || "Failed to validate coupon" });
  }
});

// POST /api/coupons/:code/usage - increment usage after order
couponRouter.post("/:code/usage", async (req: Request, res: Response) => {
  try {
    const cleanCode = String(req.params.code || "").trim().toUpperCase();
    const { discountAmount = 0 } = req.body || {};
    const { data: existing } = await getDocument("coupons", cleanCode);
    if (!existing) {
      return res.status(404).json({ success: false, error: "Coupon not found" });
    }

    const { doc } = await upsertDocument("coupons", cleanCode, {
      usage: (Number(existing.usage) || 0) + 1,
      usedCount: (Number(existing.usedCount) || Number(existing.usage) || 0) + 1,
      totalDiscountGiven: (Number(existing.totalDiscountGiven) || 0) + Number(discountAmount || 0),
      updatedAt: new Date().toISOString()
    });
    return res.json({ success: true, coupon: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/coupons - list coupons
couponRouter.get("/", async (_req: Request, res: Response) => {
  const coupons = await getAllCoupons();
  return res.json({
    success: true,
    count: coupons.length,
    coupons
  });
});

// POST /api/coupons - create or update coupon (Admin required)
couponRouter.post("/", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const body = req.body || {};
  const code = body.code;
  const discount = body.discount !== undefined ? body.discount : body.value;
  if (!code || discount === undefined) {
    return res.status(400).json({ success: false, error: "Code and discount are required" });
  }

  const cleanCode = String(code).trim().toUpperCase();
  const docId = body.id ? String(body.id).toUpperCase() : cleanCode;
  const newCoupon: any = {
    ...body,
    id: docId,
    code: cleanCode,
    discount: Number(discount),
    value: Number(discount),
    discountType: (body.discountType || body.type) === "fixed" ? "fixed" : "percentage",
    type: (body.discountType || body.type) === "fixed" ? "fixed" : "percentage",
    minSpend: body.minSpend ? Number(body.minSpend) : 0,
    ...(body.maxDiscount ? { maxDiscount: Number(body.maxDiscount) } : {}),
    validFrom: body.validFrom || getDhakaDateString(new Date()),
    validUntil: body.validUntil || body.expiry || body.expiryDate || "2027-12-31",
    expiry: body.expiry || body.validUntil || "2027-12-31",
    status: body.status || "active",
    usage: Number(body.usage || 0),
    updatedAt: new Date().toISOString(),
    createdAt: body.createdAt || new Date().toISOString()
  };

  await upsertDocument("coupons", docId, newCoupon);
  return res.status(201).json({ success: true, coupon: newCoupon });
});

// PUT /api/coupons/:code - update coupon (Admin required)
couponRouter.put("/:code", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const cleanCode = String(req.params.code || "").trim().toUpperCase();
  const { doc } = await upsertDocument("coupons", cleanCode, {
    ...(req.body || {}),
    updatedAt: new Date().toISOString()
  });
  return res.json({ success: true, coupon: doc });
});

// DELETE /api/coupons/:code (Admin required)
couponRouter.delete("/:code", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const cleanCode = String(req.params.code || "").trim().toUpperCase();
  await deleteDocument("coupons", cleanCode);
  return res.json({ success: true, message: `Coupon ${cleanCode} deleted` });
});
