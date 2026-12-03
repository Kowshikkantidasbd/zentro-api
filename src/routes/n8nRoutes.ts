import crypto from "crypto";
import { Router, Request, Response } from "express";
import { requireAdmin, AuthenticatedRequest } from "../middleware/auth.js";
import { getDocument, upsertDocument } from "../config/database.js";
import {
  dispatchN8nEvent,
  getN8nDeliveryLogs,
  getPublicN8nConfig,
  N8nEventType,
  updateN8nConfig,
  verifyInboundN8nSecret
} from "../services/n8nService.js";

export const n8nRouter = Router();

const ALLOWED_TRIGGER_EVENTS = new Set<N8nEventType>([
  "order.created",
  "order.status_updated",
  "chat.message",
  "return.created",
  "test.ping"
]);

// GET /api/n8n/config - Admin views n8n webhook configuration & recent delivery logs
n8nRouter.get("/config", requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [config, logs] = await Promise.all([
      getPublicN8nConfig(),
      getN8nDeliveryLogs(25)
    ]);
    return res.json({ success: true, config, logs });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/n8n/config - Admin saves n8n webhook URL, secret, and event toggles
n8nRouter.put("/config", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const config = await updateN8nConfig({
      enabled: typeof body.enabled === "boolean" ? body.enabled : undefined,
      webhookUrl: typeof body.webhookUrl === "string" ? body.webhookUrl : undefined,
      secret: typeof body.secret === "string" ? body.secret : undefined,
      clearSecret: body.clearSecret === true,
      events: body.events && typeof body.events === "object" ? body.events : undefined
    });
    return res.json({ success: true, message: "n8n automation config saved", config });
  } catch (err: any) {
    return res.status(400).json({ success: false, error: err.message || "Invalid n8n configuration" });
  }
});

// POST /api/n8n/test - Admin sends a live test ping to the configured n8n webhook
n8nRouter.post("/test", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const overrideUrl =
      typeof req.body?.webhookUrl === "string" ? req.body.webhookUrl.trim() : undefined;
    const result = await dispatchN8nEvent(
      "test.ping",
      {
        message: "Zentro n8n webhook test ping",
        triggeredBy: req.user?.email || "admin",
        environment: process.env.NODE_ENV || "development"
      },
      { force: true, overrideUrl }
    );
    return res.status(result.delivered ? 200 : 502).json({
      success: result.delivered,
      result
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/n8n/trigger - Admin manually dispatches an n8n workflow event
n8nRouter.post("/trigger", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rawEvent = String(req.body?.event || "test.ping") as N8nEventType;
    if (!ALLOWED_TRIGGER_EVENTS.has(rawEvent)) {
      return res.status(400).json({ success: false, error: "Unsupported n8n event type" });
    }
    const payload =
      req.body?.data && typeof req.body.data === "object" ? req.body.data : {};
    const result = await dispatchN8nEvent(rawEvent, payload, { force: true });
    return res.json({ success: result.delivered, result });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/n8n/inbound - Inbound webhook from n8n workflow into Zentro
n8nRouter.post("/inbound", async (req: Request, res: Response) => {
  try {
    const headerSecret = req.headers["x-n8n-secret"];
    const secret = Array.isArray(headerSecret) ? headerSecret[0] : headerSecret;
    const isAuthorized = await verifyInboundN8nSecret(secret);

    if (!isAuthorized) {
      return res.status(401).json({
        success: false,
        error: "Invalid or missing X-N8N-Secret header"
      });
    }

    const body = req.body || {};
    const action = String(body.action || "").trim();

    if (action === "update_order_status") {
      const orderId = String(body.orderId || "").trim();
      const status = String(body.status || "").trim();
      if (!orderId || !status) {
        return res.status(400).json({ success: false, error: "orderId and status are required" });
      }
      const { data: existing } = await getDocument("orders", orderId);
      if (!existing) {
        return res.status(404).json({ success: false, error: "Order not found" });
      }
      const { doc } = await upsertDocument("orders", orderId, {
        status,
        updatedAt: new Date().toISOString()
      });
      return res.json({ success: true, action, order: doc });
    }

    if (action === "send_notification") {
      const id = String(body.id || `notif_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`);
      const { doc } = await upsertDocument("notifications", id, {
        id,
        userId: body.userId || "all",
        title: String(body.title || "Zentro Notification"),
        message: String(body.message || ""),
        type: String(body.type || "info"),
        read: false,
        source: "n8n",
        createdAt: new Date().toISOString()
      });
      return res.status(201).json({ success: true, action, notification: doc });
    }

    if (action === "reply_chat") {
      const chatId = String(body.chatId || "").trim();
      const text = String(body.text || "").trim();
      if (!chatId || !text) {
        return res.status(400).json({ success: false, error: "chatId and text are required" });
      }
      const msgId = `msg_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`;
      const nowIso = new Date().toISOString();
      const msgRecord = {
        id: msgId,
        chatId,
        text,
        sender: "admin",
        senderId: "n8n-bot",
        timestamp: new Date().toLocaleTimeString("en-US", {
          timeZone: "Asia/Dhaka",
          hour: "numeric",
          minute: "2-digit",
          hour12: true
        }),
        createdAt: nowIso
      };
      await upsertDocument("chat_messages", msgId, msgRecord);
      const { data: existingChat } = await getDocument("chats", chatId);
      await upsertDocument("chats", chatId, {
        ...(existingChat || {}),
        id: chatId,
        lastMsg: text,
        lastSender: "admin",
        updatedAt: nowIso
      });
      return res.status(201).json({ success: true, action, message: msgRecord });
    }

    return res.status(400).json({
      success: false,
      error: "Unsupported action. Use update_order_status, send_notification, or reply_chat."
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
