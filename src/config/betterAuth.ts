import crypto from "crypto";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { bearer } from "better-auth/plugins";
import { fromNodeHeaders } from "better-auth/node";
import type { Request } from "express";
import { env } from "./env.js";
import { getMongoClient, getMongoDbSync } from "./db.js";
import {
  loadBetterAuthTables,
  scheduleBetterAuthFlush,
  upsertDocument,
  getDocument,
  findOneByField
} from "./database.js";

export const SUPER_ADMIN_EMAILS = (
  process.env.ADMIN_EMAILS ||
  "digitalshoptm.admin@gmail.com,abhimanyudey952@gmail.com,kowshikkantidas@gmail.com"
)
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const AUTH_SECRET = env.BETTER_AUTH_SECRET;
const BASE_URL = env.BETTER_AUTH_URL;
const IS_HTTPS_ENV =
  env.isProduction || Boolean(process.env.VERCEL) || BASE_URL.startsWith("https://");

export const hasGoogleOAuth = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
);

const betterAuthTables = loadBetterAuthTables();

export const persistBetterAuthNow = () => {
  scheduleBetterAuthFlush(betterAuthTables);
};

function createBetterAuthOptions(useMongo: boolean) {
  const db = useMongo ? getMongoDbSync() : null;
  const client = useMongo ? getMongoClient() : null;

  const dynamicAllowedHosts = new Set<string>([
    "localhost:5000",
    "127.0.0.1:5000",
    "localhost:3000",
    "*.vercel.app"
  ]);
  try {
    dynamicAllowedHosts.add(new URL(BASE_URL).host);
  } catch {}

  return {
    appName: "Zentro",
    baseURL: process.env.VERCEL
      ? {
          allowedHosts: Array.from(dynamicAllowedHosts),
          fallback: BASE_URL,
          protocol: "https" as const
        }
      : BASE_URL,
    basePath: "/api/auth",
    secret: AUTH_SECRET,
    database: db
      ? mongodbAdapter(db, {
          client: client ?? undefined,
          transaction: false
        })
      : memoryAdapter(betterAuthTables),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      autoSignIn: true
    },
    ...(hasGoogleOAuth
      ? {
          socialProviders: {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID!,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET!
            }
          }
        }
      : {}),
    plugins: [bearer()],
    user: {
      additionalFields: {
        username: {
          type: "string" as const,
          required: false,
          defaultValue: ""
        },
        phone: {
          type: "string" as const,
          required: false,
          defaultValue: ""
        },
        role: {
          type: "string" as const,
          required: false,
          defaultValue: "user",
          input: false
        },
        avatar: {
          type: "string" as const,
          required: false,
          defaultValue: ""
        },
        status: {
          type: "string" as const,
          required: false,
          defaultValue: "active",
          input: false
        }
      }
    },
    trustedOrigins: (request?: globalThis.Request) => {
      const origins = new Set<string>([BASE_URL, ...env.allowedOrigins]);

      if (!env.isProduction) {
        origins.add("http://localhost:3000");
        origins.add("http://localhost:5173");
        origins.add("http://127.0.0.1:3000");
        origins.add("http://127.0.0.1:5173");
      }

      // Allow local/preview requests only outside production
      const reqOrigin = request?.headers?.get("origin");
      if (!env.isProduction && reqOrigin) {
        try {
          const parsed = new URL(reqOrigin);
          if (
            parsed.hostname === "localhost" ||
            parsed.hostname === "127.0.0.1" ||
            parsed.hostname.endsWith(".run.app")
          ) {
            origins.add(parsed.origin);
          }
        } catch {
          // Ignore malformed Origin header
        }
      }

      return Array.from(origins);
    },
    advanced: {
      trustedProxyHeaders: true,
      cookiePrefix: "better-auth",
      useSecureCookies: IS_HTTPS_ENV,
      defaultCookieAttributes: IS_HTTPS_ENV
        ? {
            sameSite: "none" as const,
            secure: true,
            httpOnly: true,
            partitioned: true
          }
        : {
            sameSite: "lax" as const,
            httpOnly: true
          }
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user: any) => {
            const cleanEmail = String(user.email || "").trim().toLowerCase();
            const isAdmin = SUPER_ADMIN_EMAILS.includes(cleanEmail);
            const seed = encodeURIComponent(cleanEmail || String(Date.now()));
            const fallbackAvatar =
              user.image ||
              user.avatar ||
              `https://api.dicebear.com/7.x/identicon/svg?seed=${seed}`;
            const fallbackUsername =
              user.username ||
              (cleanEmail ? cleanEmail.split("@")[0] : "member");

            return {
              data: {
                ...user,
                email: cleanEmail,
                username: fallbackUsername,
                role: isAdmin ? "admin" : "user",
                status: "active",
                image: fallbackAvatar,
                avatar: fallbackAvatar
              }
            };
          },
          after: async (user: any) => {
            if (!db) scheduleBetterAuthFlush(betterAuthTables);
            const cleanEmail = String(user.email || "").trim().toLowerCase();
            const isAdmin = SUPER_ADMIN_EMAILS.includes(cleanEmail);
            await upsertDocument("users", user.id, {
              id: user.id,
              name: user.name,
              email: cleanEmail,
              username: user.username || cleanEmail.split("@")[0],
              phone: user.phone || "",
              role: isAdmin ? "admin" : (user.role || "user"),
              ...(isAdmin
                ? { adminRoleName: "Super Admin", permissions: ["*"] }
                : {}),
              avatar:
                user.avatar ||
                user.image ||
                `https://api.dicebear.com/7.x/identicon/svg?seed=${user.id}`,
              status: "active",
              addresses: [],
              joinedAt: new Date().toISOString()
            });
          }
        },
        update: {
          after: async () => {
            if (!db) scheduleBetterAuthFlush(betterAuthTables);
          }
        }
      },
      session: {
        create: {
          after: async () => {
            if (!db) scheduleBetterAuthFlush(betterAuthTables);
          }
        },
        update: {
          after: async () => {
            if (!db) scheduleBetterAuthFlush(betterAuthTables);
          }
        },
        delete: {
          after: async () => {
            if (!db) scheduleBetterAuthFlush(betterAuthTables);
          }
        }
      },
      account: {
        create: {
          after: async () => {
            if (!db) scheduleBetterAuthFlush(betterAuthTables);
          }
        },
        update: {
          after: async () => {
            if (!db) scheduleBetterAuthFlush(betterAuthTables);
          }
        }
      }
    }
  };
}

let cachedAuthInstance: ReturnType<typeof betterAuth> | null = null;
let cachedAuthUsesMongo = false;

/**
 * Returns the Better Auth instance backed by MongoDB when connected (required for
 * multi-instance serverless OAuth state/sessions on Vercel), with memory fallback in dev.
 */
export function getAuth() {
  const mongoDb = getMongoDbSync();
  const shouldUseMongo = Boolean(mongoDb);
  if (!cachedAuthInstance || (shouldUseMongo && !cachedAuthUsesMongo)) {
    cachedAuthInstance = betterAuth(createBetterAuthOptions(shouldUseMongo) as any);
    cachedAuthUsesMongo = shouldUseMongo;
  }
  return cachedAuthInstance;
}

export const auth = new Proxy({} as ReturnType<typeof betterAuth>, {
  get(_target, prop, receiver) {
    const instance = getAuth() as any;
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  }
});

const SESSION_CACHE_TTL_MS = 15_000;
const sessionLookupCache = new Map<string, { value: any; expiresAt: number }>();

export function invalidateSessionCache(keyHint?: string) {
  if (!keyHint) {
    sessionLookupCache.clear();
    return;
  }
  for (const k of sessionLookupCache.keys()) {
    if (k.includes(keyHint)) sessionLookupCache.delete(k);
  }
}

export async function getBetterAuthSession(req: Request) {
  try {
    const authHeader = req.headers.authorization || "";
    const cookieHeader = req.headers.cookie || "";
    const cacheKey = `${authHeader}|${cookieHeader}`;
    if (cacheKey.length > 1) {
      const cached = sessionLookupCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.value;
      }
    }

    let sessionObj: any = null;
    let userObj: any = null;

    const result = await getAuth().api.getSession({
      headers: fromNodeHeaders(req.headers)
    });
    if (result?.user) {
      sessionObj = result.session;
      userObj = result.user;
    } else {
      // Fallback for Bearer tokens issued via Firebase Google Sign-In bridge
      if (authHeader.startsWith("Bearer ")) {
        const bearerToken = authHeader.slice(7).trim();
        if (bearerToken) {
          const matchedSession = betterAuthTables.session.find(
            (s: any) =>
              s?.token === bearerToken &&
              (!s.expiresAt || new Date(s.expiresAt).getTime() > Date.now())
          );
          if (matchedSession) {
            const matchedUser = betterAuthTables.user.find(
              (u: any) => u.id === matchedSession.userId
            );
            if (matchedUser) {
              sessionObj = matchedSession;
              userObj = matchedUser;
            }
          }
        }
      }
    }

    if (!userObj) return null;

    const cleanEmail = String(userObj.email || "").toLowerCase();
    let { data: profile } = await getDocument("users", userObj.id);
    if (!profile && cleanEmail) {
      profile = await findOneByField("users", "email", cleanEmail);
    }
    if (profile?.restricted === true || profile?.status === "suspended") {
      return null;
    }
    const isAdmin =
      SUPER_ADMIN_EMAILS.includes(cleanEmail) ||
      (userObj as any).role === "admin" ||
      profile?.role === "admin";

    const resolved = {
      session: sessionObj,
      user: {
        ...(profile || {}),
        id: userObj.id,
        uid: userObj.id,
        name: profile?.name || userObj.name,
        email: cleanEmail,
        username: profile?.username || (userObj as any).username || cleanEmail.split("@")[0],
        phone: profile?.phone || (userObj as any).phone || "",
        avatar:
          profile?.avatar ||
          (userObj as any).avatar ||
          userObj.image ||
          `https://api.dicebear.com/7.x/identicon/svg?seed=${userObj.id}`,
        role: isAdmin ? "admin" : (profile?.role || "user"),
        addresses: Array.isArray(profile?.addresses) ? profile.addresses : [],
        restricted: Boolean(profile?.restricted),
        emailVerified: Boolean(userObj.emailVerified)
      },
      isAdmin
    };

    if (cacheKey.length > 1) {
      if (sessionLookupCache.size > 500) sessionLookupCache.clear();
      sessionLookupCache.set(cacheKey, { value: resolved, expiresAt: Date.now() + SESSION_CACHE_TTL_MS });
    }
    return resolved;
  } catch {
    return null;
  }
}

export async function createSessionForVerifiedFirebaseUser(
  verified: { uid: string; email: string; name: string; picture: string },
  req: Request
) {
  const cleanEmail = verified.email.trim().toLowerCase();
  const now = new Date();
  const isSuperAdmin = SUPER_ADMIN_EMAILS.includes(cleanEmail);

  let baUser = betterAuthTables.user.find(
    (u: any) =>
      String(u.email || "").toLowerCase() === cleanEmail || u.id === verified.uid
  );

  const existingProfileRes = baUser
    ? await getDocument("users", baUser.id)
    : await getDocument("users", verified.uid);
  const existingProfile = existingProfileRes?.data || null;

  if (existingProfile?.restricted === true || existingProfile?.status === "suspended") {
    const err: any = new Error("Your account has been suspended. Please contact support.");
    err.statusCode = 403;
    throw err;
  }

  const effectiveRole =
    isSuperAdmin || baUser?.role === "admin" || existingProfile?.role === "admin"
      ? "admin"
      : "user";

  const avatarUrl =
    verified.picture ||
    existingProfile?.avatar ||
    baUser?.avatar ||
    baUser?.image ||
    `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(cleanEmail)}`;

  if (!baUser) {
    const userId = existingProfile?.id || verified.uid;
    baUser = {
      id: userId,
      email: cleanEmail,
      emailVerified: true,
      name: verified.name || cleanEmail.split("@")[0],
      username: existingProfile?.username || cleanEmail.split("@")[0],
      phone: existingProfile?.phone || "",
      role: effectiveRole,
      status: "active",
      image: avatarUrl,
      avatar: avatarUrl,
      createdAt: now,
      updatedAt: now
    };
    betterAuthTables.user.push(baUser);
  } else {
    baUser.emailVerified = true;
    if (!baUser.name && verified.name) baUser.name = verified.name;
    if (verified.picture) {
      baUser.image = verified.picture;
      baUser.avatar = verified.picture;
    }
    if (isSuperAdmin) baUser.role = "admin";
    baUser.updatedAt = now;
  }

  // Ensure Google account link record exists
  const existingAccount = betterAuthTables.account.find(
    (a: any) => a.userId === baUser.id && a.providerId === "google"
  );
  if (!existingAccount) {
    betterAuthTables.account.push({
      id: `acc_${crypto.randomBytes(12).toString("hex")}`,
      accountId: verified.uid,
      providerId: "google",
      userId: baUser.id,
      createdAt: now,
      updatedAt: now
    });
  }

  // Upsert merged profile in persistent users store
  const mergedProfilePayload: Record<string, any> = {
    ...(existingProfile || {}),
    id: baUser.id,
    uid: baUser.id,
    firebaseUid: verified.uid,
    name: existingProfile?.name || verified.name || baUser.name,
    email: cleanEmail,
    username: existingProfile?.username || baUser.username || cleanEmail.split("@")[0],
    phone: existingProfile?.phone || baUser.phone || "",
    avatar: existingProfile?.avatar || avatarUrl,
    role: effectiveRole,
    ...(effectiveRole === "admin"
      ? {
          adminRoleName: existingProfile?.adminRoleName || "Super Admin",
          permissions: Array.isArray(existingProfile?.permissions)
            ? existingProfile.permissions
            : ["*"]
        }
      : {}),
    status: existingProfile?.status || "active",
    addresses: Array.isArray(existingProfile?.addresses) ? existingProfile.addresses : [],
    authProvider: "firebase-google",
    emailVerified: true,
    joinedAt: existingProfile?.joinedAt || now.toISOString(),
    updatedAt: now.toISOString()
  };

  await upsertDocument("users", baUser.id, mergedProfilePayload);

  // Create Better Auth session natively when possible, or directly in session store
  let createdSession: any = null;
  try {
    const ctx = await (getAuth() as any).$context;
    if (ctx?.internalAdapter?.createSession) {
      createdSession = await ctx.internalAdapter.createSession(baUser.id, req);
    }
  } catch {
    createdSession = null;
  }

  if (!createdSession?.token) {
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    createdSession = {
      id: `sess_${crypto.randomBytes(12).toString("hex")}`,
      token,
      userId: baUser.id,
      expiresAt,
      createdAt: now,
      updatedAt: now,
      ipAddress: req.ip || null,
      userAgent: req.headers["user-agent"] || null
    };
    betterAuthTables.session.push(createdSession);
  }

  scheduleBetterAuthFlush(betterAuthTables);

  return {
    session: createdSession,
    token: String(createdSession.token),
    user: mergedProfilePayload
  };
}

export function revokeBearerSession(token: string): boolean {
  const cleanToken = String(token || "").trim();
  if (!cleanToken) return false;
  invalidateSessionCache(cleanToken);
  const beforeLen = betterAuthTables.session.length;
  betterAuthTables.session = betterAuthTables.session.filter(
    (s: any) => s?.token !== cleanToken
  );
  const removed = betterAuthTables.session.length < beforeLen;
  if (removed) {
    scheduleBetterAuthFlush(betterAuthTables);
  }
  return removed;
}

export function getBetterAuthTablesRef() {
  return betterAuthTables;
}
