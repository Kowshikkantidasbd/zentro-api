import { Request, Response, NextFunction } from "express";
import { getBetterAuthSession, SUPER_ADMIN_EMAILS } from "../config/betterAuth.js";
import { getDocument } from "../config/database.js";

export interface AuthenticatedRequest extends Request {
  user?: any;
  session?: any;
  isAdmin?: boolean;
  bearerToken?: string;
}

/**
 * Fast-path token/session verifier:
 * Immediately skips Better Auth + DB lookup on anonymous public requests
 * (zero Cookie & zero Authorization header) so catalog/config APIs respond in <1ms.
 */
export async function verifyToken(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const cookieHeader = req.headers.cookie;

  const hasBearer = Boolean(authHeader && authHeader.startsWith("Bearer ") && authHeader.length > 7);
  const hasAuthCookie = Boolean(cookieHeader && cookieHeader.includes("better-auth"));

  if (!hasBearer && !hasAuthCookie) {
    return next();
  }

  if (hasBearer && authHeader) {
    const token = authHeader.slice(7).trim();
    if (token) req.bearerToken = token;
  }

  const baSession = await getBetterAuthSession(req);
  if (baSession?.user) {
    req.user = baSession.user;
    req.session = baSession.session;
    req.isAdmin =
      baSession.isAdmin ||
      SUPER_ADMIN_EMAILS.includes((baSession.user.email || "").toLowerCase());
  }

  return next();
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: "Authentication required. Please sign in with Better Auth to continue."
    });
  }
  return next();
}

export async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: "Authentication required. Please sign in as an Administrator."
    });
  }

  if (req.isAdmin) {
    return next();
  }

  const uid = req.user.uid || req.user.id;
  if (uid) {
    const { data } = await getDocument("users", uid);
    if (data?.role === "admin") {
      req.isAdmin = true;
      return next();
    }
  }

  return res.status(403).json({
    success: false,
    error: "Administrative privileges required."
  });
}
