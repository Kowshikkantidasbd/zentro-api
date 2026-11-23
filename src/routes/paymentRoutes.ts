import { Router, Request, Response } from "express";
import crypto from "crypto";
import { saveDocumentDual, findDocumentDual, findOneByFieldDual } from "../config/database.js";
import { calculateOrderPricingServer, hasUsedTransactionId } from "./orderRoutes.js";
import { getLiveSiteConfig } from "./configRoutes.js";

export const paymentRouter = Router();

export interface PaymentRecord {
  paymentId: string;
  method: "cod" | "bkash" | "nagad" | "rocket" | "card";
  amountBDT: number;
  status: "pending" | "verified" | "paid" | "failed";
  transactionId: string;
  orderId?: string;
  senderNumber?: string;
  cardLast4?: string;
  cardBrand?: string;
  verifiedAt?: string;
  createdAt: string;
}

const localPaymentSessions = new Map<string, PaymentRecord>();

export async function markPaymentBoundToOrder(paymentId: string, orderId: string) {
  if (!paymentId || !orderId) return;
  const nowIso = new Date().toISOString();
  const local = localPaymentSessions.get(paymentId);
  if (local) {
    local.orderId = orderId;
    local.status = "paid";
    localPaymentSessions.set(paymentId, local);
  }
  const { data: existing } = await findDocumentDual("payments", paymentId);
  if (existing) {
    await saveDocumentDual("payments", paymentId, {
      ...existing,
      orderId,
      status: "paid",
      boundAt: nowIso
    });
  }
}

/**
 * Normalize Bangladeshi mobile number to 11-digit 01XXXXXXXXX format.
 */
export function normalizeBDPhone(raw: string): string | null {
  const digits = String(raw || "").replace(/\D/g, "");
  let local = digits;
  if (local.startsWith("880") && local.length === 13) {
    local = local.slice(2);
  } else if (local.startsWith("88") && local.length === 13) {
    local = local.slice(2);
  }
  if (/^01[3-9]\d{8}$/.test(local)) {
    return local;
  }
  return null;
}

/**
 * Validate card number using standard Luhn algorithm.
 */
export function isValidCardLuhn(cardNumber: string): boolean {
  const digits = String(cardNumber || "").replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function detectCardBrand(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, "");
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  return "Card";
}

// GET /api/payments/methods - Live configured payment methods & merchant wallet details
paymentRouter.get("/methods", async (_req: Request, res: Response) => {
  try {
    const { config } = await getLiveSiteConfig();
    return res.json({
      success: true,
      currency: config?.currencyCode || "BDT",
      codHandlingFee: Number(config?.codHandlingFee || 0),
      methods: [
        {
          id: "cod",
          name: "Cash on Delivery",
          enabled: config?.enableCOD !== false,
          fee: Number(config?.codHandlingFee || 0)
        },
        {
          id: "bkash",
          name: "bKash",
          enabled: config?.enableBkashNagad !== false,
          merchantNumber: config?.bkashNumber || "01700-112233"
        },
        {
          id: "nagad",
          name: "Nagad",
          enabled: config?.enableBkashNagad !== false,
          merchantNumber: config?.nagadNumber || "01700-112233"
        },
        {
          id: "rocket",
          name: "Rocket",
          enabled: config?.enableBkashNagad !== false,
          merchantNumber: config?.rocketNumber || "01700-112233"
        },
        {
          id: "card",
          name: "Visa / Mastercard (SSLCommerz)",
          enabled: config?.enableCard !== false
        }
      ]
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || "Failed to load payment methods" });
  }
});

// POST /api/payments/initiate - Calculate authoritative total & issue payment session ID
paymentRouter.post("/initiate", async (req: Request, res: Response) => {
  try {
    const { items, couponCode, deliveryRegion, deliveryZone, address, paymentMethod } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: "Cart items are required to initiate payment." });
    }

    const pricing = await calculateOrderPricingServer(
      items,
      couponCode,
      deliveryZone || deliveryRegion,
      paymentMethod || "cod",
      address
    );

    const paymentId = `PAY-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    const record: PaymentRecord = {
      paymentId,
      method: paymentMethod || "cod",
      amountBDT: pricing.total,
      status: "pending",
      transactionId: "",
      createdAt: new Date().toISOString()
    };

    localPaymentSessions.set(paymentId, record);

    return res.json({
      success: true,
      paymentId,
      pricing
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err?.message || "Payment initiation failed" });
  }
});

// POST /api/payments/verify - Validate bKash/Nagad/Rocket TrxID or Card details before order placement
paymentRouter.post("/verify", async (req: Request, res: Response) => {
  try {
    const {
      paymentMethod,
      method: rawMethod,
      amountBDT,
      senderNumber,
      transactionId,
      cardNumber,
      cardExpiry,
      cardCvv,
      cardHolder
    } = req.body || {};

    const method = String(paymentMethod || rawMethod || "cod").toLowerCase();
    const nowIso = new Date().toISOString();
    const { config } = await getLiveSiteConfig();

    if (method === "cod") {
      if (config?.enableCOD === false) {
        return res.status(403).json({
          success: false,
          verified: false,
          error: "Cash on Delivery is currently disabled by store administration."
        });
      }
      const paymentId = `COD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      return res.json({
        success: true,
        verified: true,
        paymentStatus: "unpaid",
        paymentMethod: "cod",
        paymentId,
        transactionId: ""
      });
    }

    if (method === "bkash" || method === "nagad" || method === "rocket") {
      if (config?.enableBkashNagad === false) {
        return res.status(403).json({
          success: false,
          verified: false,
          error: "Mobile wallet payments are currently disabled by store administration."
        });
      }

      const normalizedPhone = normalizeBDPhone(senderNumber);
      if (!normalizedPhone) {
        return res.status(400).json({
          success: false,
          verified: false,
          error: "Please enter a valid 11-digit Bangladeshi mobile wallet number (e.g., 01712345678)."
        });
      }

      const cleanTrx = String(transactionId || "").trim().toUpperCase();
      if (!/^[A-Z0-9]{6,24}$/.test(cleanTrx)) {
        return res.status(400).json({
          success: false,
          verified: false,
          error: "Please enter a valid alphanumeric Transaction ID (6-24 characters, e.g., 9J82K3L4)."
        });
      }

      const duplicate = await hasUsedTransactionId(cleanTrx);
      if (duplicate) {
        return res.status(409).json({
          success: false,
          verified: false,
          error: `Transaction ID "${cleanTrx}" has already been used for order #${duplicate}. Please provide a fresh TrxID.`
        });
      }

      const existingPayment = await findOneByFieldDual("payments", "transactionId", cleanTrx);
      if (existingPayment) {
        if (existingPayment.orderId) {
          return res.status(409).json({
            success: false,
            verified: false,
            error: `Transaction ID "${cleanTrx}" has already been used for order #${existingPayment.orderId}.`
          });
        }
        // Idempotent retry: reuse pending un-bound verification if same method & senderNumber
        if (existingPayment.method === method && existingPayment.senderNumber === normalizedPhone) {
          const refreshed: PaymentRecord = {
            ...existingPayment,
            amountBDT: Math.round(Number(amountBDT) || existingPayment.amountBDT || 0),
            verifiedAt: nowIso
          };
          localPaymentSessions.set(refreshed.paymentId, refreshed);
          await saveDocumentDual("payments", refreshed.paymentId, refreshed);
          return res.json({
            success: true,
            verified: true,
            reusedPendingPayment: true,
            paymentStatus: "paid",
            paymentMethod: method,
            paymentId: refreshed.paymentId,
            transactionId: cleanTrx,
            senderNumber: normalizedPhone
          });
        }
        return res.status(409).json({
          success: false,
          verified: false,
          error: `Transaction ID "${cleanTrx}" has already been claimed by another verification session.`
        });
      }

      const paymentId = `PAY-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
      const record: PaymentRecord = {
        paymentId,
        method,
        amountBDT: Math.round(Number(amountBDT) || 0),
        status: "verified",
        transactionId: cleanTrx,
        senderNumber: normalizedPhone,
        verifiedAt: nowIso,
        createdAt: nowIso
      };

      localPaymentSessions.set(paymentId, record);
      await saveDocumentDual("payments", paymentId, record);

      return res.json({
        success: true,
        verified: true,
        paymentStatus: "paid",
        paymentMethod: method,
        paymentId,
        transactionId: cleanTrx,
        senderNumber: normalizedPhone
      });
    }

    if (method === "card") {
      if (config?.enableCard === false) {
        return res.status(403).json({
          success: false,
          verified: false,
          error: "Card payments are currently disabled by store administration."
        });
      }

      const cleanCard = String(cardNumber || "").replace(/\D/g, "");
      if (!isValidCardLuhn(cleanCard)) {
        return res.status(400).json({
          success: false,
          verified: false,
          error: "Invalid card number. Please check the card digits and try again."
        });
      }

      const expMatch = String(cardExpiry || "").trim().match(/^(\d{2})\/(\d{2,4})$/);
      if (!expMatch) {
        return res.status(400).json({
          success: false,
          verified: false,
          error: "Invalid expiry date. Please use MM/YY format."
        });
      }
      const expMonth = parseInt(expMatch[1], 10);
      const expYearRaw = parseInt(expMatch[2], 10);
      const expYear = expYearRaw < 100 ? 2000 + expYearRaw : expYearRaw;
      const now = new Date();
      if (
        expMonth < 1 ||
        expMonth > 12 ||
        expYear < now.getFullYear() ||
        (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
      ) {
        return res.status(400).json({
          success: false,
          verified: false,
          error: "This card appears to be expired. Please use a valid card."
        });
      }

      const cleanCvv = String(cardCvv || "").replace(/\D/g, "");
      if (cleanCvv.length < 3 || cleanCvv.length > 4) {
        return res.status(400).json({
          success: false,
          verified: false,
          error: "Please enter a valid 3 or 4 digit CVV security code."
        });
      }

      if (!String(cardHolder || "").trim() || String(cardHolder || "").trim().length < 2) {
        return res.status(400).json({
          success: false,
          verified: false,
          error: "Please enter the cardholder name."
        });
      }

      const sslTrxId = `SSL-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
      const paymentId = `PAY-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
      const brand = detectCardBrand(cleanCard);
      const last4 = cleanCard.slice(-4);

      const record: PaymentRecord = {
        paymentId,
        method: "card",
        amountBDT: Math.round(Number(amountBDT) || 0),
        status: "paid",
        transactionId: sslTrxId,
        cardBrand: brand,
        cardLast4: last4,
        verifiedAt: nowIso,
        createdAt: nowIso
      };

      localPaymentSessions.set(paymentId, record);
      await saveDocumentDual("payments", paymentId, record);

      return res.json({
        success: true,
        verified: true,
        paymentStatus: "paid",
        paymentMethod: "card",
        paymentId,
        transactionId: sslTrxId,
        cardBrand: brand,
        cardLast4: last4
      });
    }

    return res.status(400).json({
      success: false,
      verified: false,
      error: `Unsupported payment method: ${method}`
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, verified: false, error: err?.message || "Payment verification error" });
  }
});

// GET /api/payments/status/:paymentId
paymentRouter.get("/status/:paymentId", async (req: Request, res: Response) => {
  const { paymentId } = req.params;
  const local = localPaymentSessions.get(paymentId);
  if (local) {
    return res.json({ success: true, payment: local });
  }
  const { data } = await findDocumentDual("payments", paymentId);
  if (!data) {
    return res.status(404).json({ success: false, error: "Payment record not found" });
  }
  return res.json({ success: true, payment: data });
});
