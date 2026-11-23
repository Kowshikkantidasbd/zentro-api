import { Router, Request, Response } from "express";
import crypto from "crypto";
import { getBetterAuthSession, SUPER_ADMIN_EMAILS } from "../config/betterAuth.js";
import { listCollection, getDocument, upsertDocument } from "../config/database.js";
import { AuthenticatedRequest, requireAdmin } from "../middleware/auth.js";

export const userRouter = Router();

// Shared handler for POST /api/admin/verify and POST /api/users/admin/verify
export async function handleAdminVerify(req: AuthenticatedRequest, res: Response) {
  try {
    const baSession = req.user ? { user: req.user, isAdmin: req.isAdmin } : await getBetterAuthSession(req);
    if (!baSession?.user) {
      return res.status(401).json({ isAdmin: false, error: "Better Auth session required" });
    }

    const uid = baSession.user.id || baSession.user.uid;
    const email = String(baSession.user.email || "").toLowerCase();
    const isSuperAdmin = SUPER_ADMIN_EMAILS.includes(email);

    if (isSuperAdmin) {
      await upsertDocument("users", uid, {
        role: "admin",
        adminRoleName: "Super Admin",
        permissions: ["*"],
        email,
        name: baSession.user.name || "Super Admin",
        updatedAt: new Date().toISOString()
      });

      return res.json({
        isAdmin: true,
        uid,
        email,
        emailVerified: true,
        isSuperAdmin: true
      });
    }

    const { data: userDoc } = await getDocument("users", uid);
    if (baSession.isAdmin || userDoc?.role === "admin") {
      return res.json({
        isAdmin: true,
        uid,
        email,
        emailVerified: Boolean(baSession.user.emailVerified),
        isSuperAdmin: false
      });
    }

    return res.status(403).json({ isAdmin: false, error: "Account lacks administrative privileges" });
  } catch (err: any) {
    return res.status(500).json({ isAdmin: false, error: err.message });
  }
}

userRouter.post("/admin/verify", handleAdminVerify);

// GET /api/users - list users (Admin)
userRouter.get("/", requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const { docs, source } = await listCollection("users", 500);
    return res.json({
      success: true,
      source,
      count: docs.length,
      users: docs
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/users/:id
userRouter.get("/:id", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { data, source } = await getDocument("users", id);
  if (!data) {
    return res.status(404).json({ success: false, error: "User not found" });
  }
  return res.json({ success: true, source, data });
});

// PUT /api/users/:id - update user profile/role/restrictions (Admin)
userRouter.put("/:id", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { doc } = await upsertDocument("users", id, {
      ...(req.body || {}),
      updatedAt: new Date().toISOString()
    });
    return res.json({ success: true, user: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/users/site-admin - assign or create site admin privileges
userRouter.post("/site-admin", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, email, permissions = [], permissionsLevel = {} } = req.body || {};
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail) {
      return res.status(400).json({ success: false, error: "Email is required" });
    }

    const { docs } = await listCollection("users", 500);
    const existing = docs.find((u) => String(u.email || "").toLowerCase() === cleanEmail);
    const docId = existing?.id || `admin_${crypto.randomBytes(6).toString("hex")}`;

    const { doc } = await upsertDocument("users", docId, {
      id: docId,
      name: name || existing?.name || cleanEmail.split("@")[0],
      email: cleanEmail,
      role: "admin",
      adminRoleName: "Site Admin",
      permissions,
      permissionsLevel,
      status: "active",
      joinedAt: existing?.joinedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    return res.status(201).json({ success: true, user: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
