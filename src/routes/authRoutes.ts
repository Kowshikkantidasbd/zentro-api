import { Router, Request, Response } from "express";
import {
  auth,
  hasGoogleOAuth,
  SUPER_ADMIN_EMAILS,
  getBetterAuthTablesRef,
  persistBetterAuthNow,
  createSessionForVerifiedFirebaseUser,
  revokeBearerSession,
  invalidateSessionCache
} from "../config/betterAuth.js";
import { getDocument, upsertDocument, findOneByField } from "../config/database.js";
import { AuthenticatedRequest, requireAuth } from "../middleware/auth.js";
import {
  isFirebaseGoogleConfigured,
  verifyFirebaseIdToken
} from "../utils/firebaseTokenVerifier.js";

export const authRouter = Router();

// GET /api/auth/providers - Expose configured social providers
authRouter.get("/providers", (req: Request, res: Response) => {
  const firebaseGoogle = isFirebaseGoogleConfigured();
  const fwdHost = req.headers["x-forwarded-host"] || req.headers.host;
  const hostStr = Array.isArray(fwdHost) ? fwdHost[0] : fwdHost;
  const proto = req.headers["x-forwarded-proto"] === "https" || process.env.VERCEL ? "https" : req.protocol || "http";
  const resolvedOrigin = hostStr ? `${proto}://${hostStr.split(",")[0].trim()}` : "";
  return res.json({
    success: true,
    emailAndPassword: true,
    google: hasGoogleOAuth || firebaseGoogle,
    betterAuthGoogle: hasGoogleOAuth,
    firebaseGoogle,
    googleCallbackUrl: resolvedOrigin ? `${resolvedOrigin}/api/auth/callback/google` : undefined,
    engine: hasGoogleOAuth ? "better-auth" : firebaseGoogle ? "firebase+better-auth" : "better-auth"
  });
});

// POST /api/auth/firebase-google - Verify Firebase Google ID Token & issue app session
authRouter.post("/firebase-google", async (req: Request, res: Response) => {
  try {
    const idToken = String(req.body?.idToken || "").trim();
    if (!idToken) {
      return res.status(400).json({
        success: false,
        error: "Firebase Google ID token is required."
      });
    }

    const verified = await verifyFirebaseIdToken(idToken);
    const { user, session, token } = await createSessionForVerifiedFirebaseUser(verified, req);

    res.setHeader("set-auth-token", token);
    return res.json({
      success: true,
      token,
      user,
      session: {
        token,
        expiresAt:
          session?.expiresAt instanceof Date
            ? session.expiresAt.toISOString()
            : String(session?.expiresAt || ""),
        provider: "firebase-google"
      }
    });
  } catch (err: any) {
    const status = err?.statusCode === 403 ? 403 : 401;
    return res.status(status).json({
      success: false,
      error: err?.message || "Firebase Google authentication failed."
    });
  }
});

// POST /api/auth/firebase-sign-out - Revoke Bearer session token on sign-out
authRouter.post("/firebase-sign-out", (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const revoked = token ? revokeBearerSession(token) : false;
  return res.json({ success: true, revoked });
});

// GET /api/auth/profile - Get authenticated user's merged profile & addresses
authRouter.get("/profile", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = req.user.id || req.user.uid;
    const { data: profile } = await getDocument("users", uid);
    const email = String(req.user.email || profile?.email || "").toLowerCase();
    const isAdmin = SUPER_ADMIN_EMAILS.includes(email) || profile?.role === "admin" || req.user.role === "admin";

    const merged = {
      ...req.user,
      ...(profile || {}),
      id: uid,
      email,
      role: isAdmin ? "admin" : (profile?.role || "user"),
      addresses: Array.isArray(profile?.addresses) ? profile.addresses : []
    };

    return res.json({ success: true, user: merged });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || "Failed to fetch profile" });
  }
});

// PUT /api/auth/profile - Update authenticated user's profile & addresses
authRouter.put("/profile", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const uid = req.user.id || req.user.uid;
    const body = req.body || {};

    // Never allow client to self-escalate role
    const { role: _ignoredRole, permissions: _ignoredPerms, adminRoleId: _ignoredAdminId, ...safeFields } = body;

    const { doc } = await upsertDocument("users", uid, {
      ...safeFields,
      updatedAt: new Date().toISOString()
    });

    // Mirror name/phone/avatar changes back into Better Auth user table if present
    const tables = getBetterAuthTablesRef();
    const baUser = tables.user.find((u: any) => u.id === uid);
    if (baUser) {
      if (safeFields.name !== undefined) baUser.name = safeFields.name;
      if (safeFields.phone !== undefined) baUser.phone = safeFields.phone;
      if (safeFields.avatar !== undefined) {
        baUser.avatar = safeFields.avatar;
        baUser.image = safeFields.avatar;
      }
      baUser.updatedAt = new Date();
      persistBetterAuthNow();
    }

    invalidateSessionCache();
    return res.json({ success: true, user: doc });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || "Failed to update profile" });
  }
});

// GET /api/auth/addresses
authRouter.get("/addresses", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const uid = req.user.id || req.user.uid;
  const { data: profile } = await getDocument("users", uid);
  return res.json({
    success: true,
    addresses: Array.isArray(profile?.addresses) ? profile.addresses : []
  });
});

// PUT /api/auth/addresses - Replace user addresses list
authRouter.put("/addresses", requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const uid = req.user.id || req.user.uid;
  const addresses = Array.isArray(req.body?.addresses) ? req.body.addresses : [];
  const { doc } = await upsertDocument("users", uid, {
    addresses,
    updatedAt: new Date().toISOString()
  });
  invalidateSessionCache();
  return res.json({ success: true, addresses: doc.addresses || [] });
});

// POST /api/auth/forgot-password - Better Auth password recovery trigger
authRouter.post("/forgot-password", async (req: Request, res: Response) => {
  try {
    const cleanEmail = String(req.body?.email || "").trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, error: "Please enter a valid email address." });
    }

    const tables = getBetterAuthTablesRef();
    const existsInBa = tables.user.some((u: any) => String(u.email || "").toLowerCase() === cleanEmail);
    const existsInUsers = await findOneByField("users", "email", cleanEmail);

    if (!existsInBa && !existsInUsers) {
      return res.status(404).json({
        success: false,
        error: "No account was found with this email address."
      });
    }

    // Dispatch via Better Auth API if configured
    try {
      await (auth.api as any).requestPasswordReset?.({
        body: { email: cleanEmail, redirectTo: "/auth" }
      });
    } catch {}

    return res.json({
      success: true,
      message: `Password recovery instructions prepared for ${cleanEmail}.`
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || "Password reset failed" });
  }
});
