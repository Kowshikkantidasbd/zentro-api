import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Router, Request, Response } from "express";
import {
  UPLOADS_DIR,
  deleteDocument,
  getDhakaDateString,
  getDocument,
  listCollection,
  upsertDocument
} from "../config/database.js";
import { AuthenticatedRequest, requireAdmin, requireAuth } from "../middleware/auth.js";
import { dispatchN8nEvent } from "../services/n8nService.js";

export const storeDataRouter = Router();

// =========================================================================
// 1. PERSISTENT USER CART (/api/cart)
// =========================================================================

storeDataRouter.get("/cart", async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.json({ success: true, items: [], count: 0 });
    }
    const { data } = await getDocument("carts", req.user.id);
    const items = Array.isArray(data?.items) ? data.items : [];
    return res.json({ success: true, items, count: items.length });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.put("/cart", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const { doc } = await upsertDocument("carts", req.user!.id, {
      userId: req.user!.id,
      items,
      updatedAt: new Date().toISOString()
    });
    return res.json({ success: true, items: doc.items, count: doc.items.length });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 2. SHOPS / MERCHANTS (/api/shops)
// =========================================================================

storeDataRouter.get("/shops", async (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  try {
    const { docs, source } = await listCollection("shops", 200);
    return res.json({ success: true, source, count: docs.length, data: docs });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/shops", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const isAdmin = req.user?.role === "admin";
    const id = String(body.id || `shop_${Date.now()}`).trim();
    const record = {
      ...body,
      id,
      ownerId: isAdmin ? (body.ownerId || req.user!.id) : req.user!.id,
      ownerEmail: isAdmin ? (body.ownerEmail || req.user!.email) : req.user!.email,
      status: isAdmin ? (body.status || "active") : "pending",
      updatedAt: new Date().toISOString(),
      createdAt: body.createdAt || new Date().toISOString()
    };
    const { doc } = await upsertDocument("shops", id, record);
    return res.status(201).json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.put("/shops/:id", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id).trim();
    const { data: existing } = await getDocument("shops", id);
    if (!existing) {
      return res.status(404).json({ success: false, error: "Shop not found" });
    }
    if (req.user?.role !== "admin" && existing.ownerId !== req.user?.id) {
      return res.status(403).json({ success: false, error: "Forbidden" });
    }
    const { doc } = await upsertDocument("shops", id, {
      ...existing,
      ...req.body,
      id,
      updatedAt: new Date().toISOString()
    });
    return res.json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.delete("/shops/:id", requireAdmin, async (req: Request, res: Response) => {
  try {
    await deleteDocument("shops", String(req.params.id).trim());
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 3. PRODUCT REVIEWS (/api/reviews)
// =========================================================================

storeDataRouter.get("/reviews", async (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  try {
    const { docs, source } = await listCollection("reviews", 500);
    const { productId } = req.query;
    const filtered = productId
      ? docs.filter((r) => String(r.productId) === String(productId))
      : docs;
    filtered.sort((a, b) => String(b.createdAt || b.date || "").localeCompare(String(a.createdAt || a.date || "")));
    return res.json({ success: true, source, count: filtered.length, data: filtered });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/reviews", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const isAdmin = req.user?.role === "admin";
    const id = String(body.id || `rev_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`);
    const record = {
      ...body,
      id,
      userId: isAdmin ? (body.userId || req.user!.id) : req.user!.id,
      userName: body.userName || req.user!.name || "Customer",
      date: body.date || getDhakaDateString(),
      status: isAdmin ? (body.status || "approved") : "approved",
      createdAt: new Date().toISOString()
    };
    const { doc } = await upsertDocument("reviews", id, record);
    return res.status(201).json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.put("/reviews/:id", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id).trim();
    const { data: existing } = await getDocument("reviews", id);
    if (!existing) return res.status(404).json({ success: false, error: "Review not found" });
    if (req.user?.role !== "admin" && existing.userId !== req.user?.id) {
      return res.status(403).json({ success: false, error: "Forbidden" });
    }
    const { doc } = await upsertDocument("reviews", id, {
      ...existing,
      ...req.body,
      id,
      updatedAt: new Date().toISOString()
    });
    return res.json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.delete("/reviews/:id", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id).trim();
    const { data: existing } = await getDocument("reviews", id);
    if (existing && req.user?.role !== "admin" && existing.userId !== req.user?.id) {
      return res.status(403).json({ success: false, error: "Forbidden" });
    }
    await deleteDocument("reviews", id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 4. PRODUCT Q&A (/api/questions)
// =========================================================================

storeDataRouter.get("/questions", async (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  try {
    const { docs, source } = await listCollection("productQuestions", 500);
    const { productId } = req.query;
    const filtered = productId
      ? docs.filter((q) => String(q.productId) === String(productId))
      : docs;
    filtered.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    return res.json({ success: true, source, count: filtered.length, data: filtered });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/questions", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    if (!body.question || !String(body.question).trim()) {
      return res.status(400).json({ success: false, error: "Question text is required." });
    }
    const id = String(body.id || `qa_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`);
    const record = {
      id,
      productId: String(body.productId || ""),
      productName: body.productName || "",
      question: String(body.question).trim(),
      answer: body.answer || null,
      answeredBy: body.answeredBy || null,
      authorName: body.authorName || req.user?.name || "Verified Shopper",
      userId: req.user?.id || null,
      upvotes: Number(body.upvotes || 0),
      upvotedBy: Array.isArray(body.upvotedBy) ? body.upvotedBy : [],
      createdAt: new Date().toISOString()
    };
    const { doc } = await upsertDocument("productQuestions", id, record);
    return res.status(201).json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.put("/questions/:id", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id).trim();
    const { data: existing } = await getDocument("productQuestions", id);
    if (!existing) return res.status(404).json({ success: false, error: "Question not found" });
    const { doc } = await upsertDocument("productQuestions", id, {
      ...existing,
      ...req.body,
      answeredAt: req.body?.answer ? new Date().toISOString() : existing.answeredAt
    });
    return res.json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/questions/:id/upvote", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id).trim();
    const { data: existing } = await getDocument("productQuestions", id);
    if (!existing) return res.status(404).json({ success: false, error: "Question not found" });
    const actor = req.user?.id || String(req.body?.voterId || req.ip || "guest");
    const upvotedBy: string[] = Array.isArray(existing.upvotedBy) ? existing.upvotedBy : [];
    if (!upvotedBy.includes(actor)) {
      upvotedBy.push(actor);
    }
    const { doc } = await upsertDocument("productQuestions", id, {
      ...existing,
      upvotedBy,
      upvotes: upvotedBy.length
    });
    return res.json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 5. LIVE CUSTOMER SUPPORT CHAT (/api/chats)
// =========================================================================

storeDataRouter.get("/chats", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { docs } = await listCollection("chats", 200);
    const { chatId, customerId } = req.query;
    let filtered = docs;
    if (chatId) {
      filtered = filtered.filter((c) => c.id === String(chatId));
    } else if (customerId) {
      filtered = filtered.filter((c) => c.customerId === String(customerId));
    } else if (req.user?.role !== "admin") {
      if (!req.user?.id) {
        return res.json({ success: true, data: [] });
      }
      filtered = filtered.filter((c) => c.customerId === req.user!.id);
    }
    filtered.sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    return res.json({ success: true, count: filtered.length, data: filtered });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/chats", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const id = String(body.id || `chat_${Date.now()}`).trim();
    const { data: existing } = await getDocument("chats", id);
    const record = {
      ...(existing || {}),
      ...body,
      id,
      customerId: body.customerId || existing?.customerId || req.user?.id || `guest_${Date.now()}`,
      customerName: body.customerName || existing?.customerName || req.user?.name || "Guest Customer",
      sellerName: body.sellerName || existing?.sellerName || "Zentro Support",
      status: body.status || existing?.status || "active",
      updatedAt: new Date().toISOString()
    };
    const { doc } = await upsertDocument("chats", id, record);
    return res.json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.get("/chats/:chatId/messages", async (req: Request, res: Response) => {
  try {
    const chatId = String(req.params.chatId).trim();
    const { docs } = await listCollection("chat_messages", 500);
    const messages = docs
      .filter((m) => String(m.chatId) === chatId)
      .sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
    return res.json({ success: true, count: messages.length, data: messages });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/chats/:chatId/messages", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const chatId = String(req.params.chatId).trim();
    const body = req.body || {};
    const text = String(body.text || "").trim();
    const hasMedia = Boolean(body.imageUrl || body.audioUrl);
    if (!text && !hasMedia) {
      return res.status(400).json({ success: false, error: "Message text or attachment required." });
    }

    const msgId = String(body.id || `msg_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`);
    const nowIso = new Date().toISOString();
    const timeLabel = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dhaka",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    }).format(new Date());

    const msgRecord = {
      id: msgId,
      chatId,
      text: text || (body.imageUrl ? "Sent an image" : "Sent a voice message"),
      sender: body.sender || (req.user?.role === "admin" ? "admin" : "user"),
      senderId: body.senderId || req.user?.id || "guest",
      imageUrl: body.imageUrl || null,
      audioUrl: body.audioUrl || null,
      timestamp: body.timestamp || timeLabel,
      createdAt: nowIso
    };

    await upsertDocument("chat_messages", msgId, msgRecord);

    const { data: existingChat } = await getDocument("chats", chatId);
    await upsertDocument("chats", chatId, {
      ...(existingChat || {}),
      id: chatId,
      customerId: body.customerId || existingChat?.customerId || req.user?.id || chatId,
      customerName: body.customerName || existingChat?.customerName || req.user?.name || "Customer",
      sellerName: body.sellerName || existingChat?.sellerName || "Zentro Support",
      lastMsg: msgRecord.text,
      lastSender: msgRecord.sender,
      status: body.status || "active",
      updatedAt: nowIso
    });

    if (msgRecord.sender !== "admin") {
      void dispatchN8nEvent("chat.message", {
        chatId,
        messageId: msgId,
        customerName: body.customerName || existingChat?.customerName || req.user?.name || "Customer",
        text: msgRecord.text,
        createdAt: nowIso
      });
    }

    return res.status(201).json({ success: true, data: msgRecord });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.put("/chats/:chatId", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const chatId = String(req.params.chatId).trim();
    const { data: existing } = await getDocument("chats", chatId);
    if (!existing) return res.status(404).json({ success: false, error: "Chat session not found" });
    const isAdmin = req.user?.role === "admin";
    const isGuestChat =
      !existing.customerId ||
      String(existing.customerId).startsWith("guest") ||
      String(chatId).startsWith("chat_guest");
    if (!isAdmin && !isGuestChat && existing.customerId !== req.user?.id) {
      return res.status(403).json({ success: false, error: "Forbidden" });
    }
    const { doc } = await upsertDocument("chats", chatId, {
      ...existing,
      ...req.body,
      id: chatId,
      updatedAt: new Date().toISOString()
    });
    return res.json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.delete("/chats/:chatId", requireAdmin, async (req: Request, res: Response) => {
  try {
    const chatId = String(req.params.chatId).trim();
    await deleteDocument("chats", chatId);
    const { docs } = await listCollection("chat_messages", 500);
    await Promise.all(
      docs.filter((m) => m.chatId === chatId).map((m) => deleteDocument("chat_messages", m.id))
    );
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 6. NOTIFICATIONS (/api/notifications)
// =========================================================================

storeDataRouter.get("/notifications", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { docs } = await listCollection("notifications", 200);
    const mine = docs
      .filter((n) => n.userId === req.user!.id || n.userId === "all")
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    return res.json({ success: true, count: mine.length, data: mine });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/notifications", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const isAdmin = req.user?.role === "admin";
    const id = String(body.id || `notif_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`);
    const record = {
      ...body,
      id,
      userId: isAdmin ? (body.userId || req.user!.id) : req.user!.id,
      read: Boolean(body.read),
      createdAt: body.createdAt || new Date().toISOString()
    };
    const { doc } = await upsertDocument("notifications", id, record);
    return res.status(201).json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.put("/notifications/:id/read", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id).trim();
    if (id === "all") {
      const { docs } = await listCollection("notifications", 200);
      await Promise.all(
        docs
          .filter((n) => n.userId === req.user!.id && !n.read)
          .map((n) => upsertDocument("notifications", n.id, { ...n, read: true }))
      );
      return res.json({ success: true });
    }
    const { data: existing } = await getDocument("notifications", id);
    if (!existing) return res.status(404).json({ success: false, error: "Notification not found" });
    if (
      req.user?.role !== "admin" &&
      existing.userId !== req.user!.id &&
      existing.userId !== "all"
    ) {
      return res.status(403).json({ success: false, error: "Forbidden" });
    }
    const { doc } = await upsertDocument("notifications", id, { ...existing, read: true });
    return res.json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 7. RETURNS & REFUNDS (/api/returns)
// =========================================================================

storeDataRouter.get("/returns", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { docs } = await listCollection("returns", 300);
    const visible =
      req.user?.role === "admin"
        ? docs
        : docs.filter((r) => r.userId === req.user!.id || r.customerEmail === req.user!.email);
    return res.json({ success: true, count: visible.length, data: visible });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/returns", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const isAdmin = req.user?.role === "admin";
    const id = String(body.id || `RET-${Math.floor(100000 + Math.random() * 900000)}`);
    const record = {
      ...body,
      id,
      userId: isAdmin ? (body.userId || req.user!.id) : req.user!.id,
      customerEmail: isAdmin ? (body.customerEmail || req.user!.email) : req.user!.email,
      status: isAdmin ? (body.status || "pending") : "pending",
      date: body.date || getDhakaDateString(),
      createdAt: new Date().toISOString()
    };
    const { doc } = await upsertDocument("returns", id, record);

    void dispatchN8nEvent("return.created", {
      returnId: id,
      orderId: record.orderId,
      customerEmail: record.customerEmail,
      reason: record.reason,
      createdAt: record.createdAt
    });

    return res.status(201).json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.put("/returns/:id", requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id).trim();
    const { data: existing } = await getDocument("returns", id);
    if (!existing) return res.status(404).json({ success: false, error: "Return request not found" });
    const { doc } = await upsertDocument("returns", id, {
      ...existing,
      ...req.body,
      id,
      updatedAt: new Date().toISOString()
    });
    return res.json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 8. AD BOARDS (/api/ad-boards)
// =========================================================================

storeDataRouter.get("/ad-boards", async (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  try {
    const { docs } = await listCollection("ad_boards", 100);
    return res.json({ success: true, count: docs.length, data: docs });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/ad-boards", requireAdmin, async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const id = String(body.id || `ad_${Date.now()}`);
    const { doc } = await upsertDocument("ad_boards", id, { ...body, id });
    return res.status(201).json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.delete("/ad-boards/:id", requireAdmin, async (req: Request, res: Response) => {
  try {
    await deleteDocument("ad_boards", String(req.params.id).trim());
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 9. ADMIN ROLES, AUDIT LOGS & STATS (/api/admin/*)
// =========================================================================

storeDataRouter.get("/admin/roles", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const { docs } = await listCollection("admin_roles", 100);
    return res.json({ success: true, data: docs });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/admin/roles", requireAdmin, async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const email = String(body.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ success: false, error: "Email required" });
    const id = String(body.id || `role_${email.replace(/[^a-z0-9]/g, "_")}`);
    const { doc } = await upsertDocument("admin_roles", id, {
      ...body,
      id,
      email,
      updatedAt: new Date().toISOString()
    });
    return res.json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.delete("/admin/roles/:id", requireAdmin, async (req: Request, res: Response) => {
  try {
    await deleteDocument("admin_roles", String(req.params.id).trim());
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.get("/admin/audit-logs", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const { docs } = await listCollection("admin_audit_logs", 300);
    docs.sort((a, b) => String(b.timestamp || "").localeCompare(String(a.timestamp || "")));
    return res.json({ success: true, data: docs });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.post("/admin/audit-logs", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const id = String(body.id || `log_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`);
    const record = {
      ...body,
      id,
      actor: body.actor || req.user?.email || "admin",
      timestamp: body.timestamp || new Date().toISOString()
    };
    const { doc } = await upsertDocument("admin_audit_logs", id, record);
    return res.status(201).json({ success: true, data: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

storeDataRouter.get("/admin/stats", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const [ordersRes, productsRes, usersRes, reviewsRes] = await Promise.all([
      listCollection("orders", 1000),
      listCollection("products", 1000),
      listCollection("users", 1000),
      listCollection("reviews", 1000)
    ]);
    const orders = ordersRes.docs;
    const totalRevenue = orders
      .filter((o) => o.status !== "cancelled" && o.status !== "returned")
      .reduce((acc, o) => acc + Number(o.total || 0), 0);

    return res.json({
      success: true,
      data: {
        totalRevenue,
        totalOrders: orders.length,
        totalProducts: productsRes.docs.filter((p) => !p.isDeleted).length,
        totalUsers: usersRes.docs.length,
        totalReviews: reviewsRes.docs.length
      }
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// =========================================================================
// 10. BASE64 MEDIA UPLOADS (/api/uploads)
// =========================================================================

storeDataRouter.post("/uploads", async (req: Request, res: Response) => {
  try {
    const { filename, dataUrl } = req.body || {};
    if (!dataUrl || typeof dataUrl !== "string") {
      return res.status(400).json({ success: false, error: "dataUrl is required." });
    }
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ success: false, error: "Invalid base64 dataUrl format." });
    }
    const mimeType = match[1].toLowerCase();
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, "base64");
    if (buffer.byteLength > 10 * 1024 * 1024) {
      return res.status(413).json({ success: false, error: "File exceeds 10 MB limit." });
    }

    const extFromMime: Record<string, string> = {
      "image/png": "png",
      "image/jpeg": "jpg",
      "image/jpg": "jpg",
      "image/webp": "webp",
      "image/gif": "gif",
      "audio/webm": "webm",
      "audio/mpeg": "mp3",
      "audio/mp4": "m4a",
      "audio/ogg": "ogg"
    };
    const safeExt = extFromMime[mimeType];
    if (!safeExt) {
      return res.status(400).json({
        success: false,
        error: "Unsupported file type. Only PNG, JPG, WEBP, GIF images and audio clips are allowed."
      });
    }
    const baseName = String(filename || "media")
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 40) || "media";
    const outName = `${Date.now()}_${crypto.randomBytes(3).toString("hex")}_${baseName}.${safeExt}`;

    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    const resolvedUploadsDir = path.resolve(UPLOADS_DIR);
    const resolvedTarget = path.resolve(resolvedUploadsDir, outName);
    if (!resolvedTarget.startsWith(resolvedUploadsDir + path.sep)) {
      return res.status(400).json({ success: false, error: "Invalid file path." });
    }
    fs.writeFileSync(resolvedTarget, buffer);

    return res.status(201).json({
      success: true,
      url: `/uploads/${outName}`,
      mimeType,
      sizeBytes: buffer.byteLength
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
