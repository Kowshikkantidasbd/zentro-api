import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { z } from "zod";

// Load .env as early as possible (supports running from workspace root or Backend/)
const candidateEnvFiles = [
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), "Backend/.env")
];
for (const envFile of candidateEnvFiles) {
  if (fs.existsSync(envFile)) {
    dotenv.config({ path: envFile, override: false });
  }
}

const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine((val) => !val || /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(val), {
    message: "Must be a valid http:// or https:// URL"
  });

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),

    // MongoDB
    MONGODB_URI: z.string().trim().optional().default(""),
    MONGODB_DB_NAME: z.string().trim().min(1).default("digital_shop_tm"),

    // Better Auth
    BETTER_AUTH_SECRET: z.string().trim().optional().default(""),
    BETTER_AUTH_URL: optionalUrlSchema,

    // Google OAuth & Firebase Auth token verification
    GOOGLE_CLIENT_ID: z.string().trim().optional().default(""),
    GOOGLE_CLIENT_SECRET: z.string().trim().optional().default(""),
    FIREBASE_PROJECT_ID: z.string().trim().optional().default(""),

    // CORS & App URL (primary: CORS_ORIGINS; compatible aliases: ALLOWED_ORIGINS, FRONTEND_URL)
    CORS_ORIGINS: z.string().trim().optional().default(""),
    ALLOWED_ORIGINS: z.string().trim().optional().default(""),
    FRONTEND_URL: optionalUrlSchema,
    APP_URL: optionalUrlSchema,

    // Admin emails
    ADMIN_EMAILS: z.string().trim().optional().default(""),

    // Gemini AI
    GEMINI_API_KEY: z.string().trim().optional().default(""),
    GEMINI_MODEL: z.string().trim().optional().default("gemini-2.5-flash"),

    // n8n Workflow Automation & Webhooks (optional)
    N8N_WEBHOOK_URL: optionalUrlSchema,
    N8N_WEBHOOK_SECRET: z.string().trim().optional().default("")
  })
  .superRefine((data, ctx) => {
    const isProd = data.NODE_ENV === "production";

    if (data.MONGODB_URI && !/^mongodb(\+srv)?:\/\//i.test(data.MONGODB_URI)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["MONGODB_URI"],
        message: "MONGODB_URI must start with mongodb:// or mongodb+srv://"
      });
    }

    // Validate exact origins across CORS_ORIGINS / ALLOWED_ORIGINS / FRONTEND_URL (reject wildcards)
    const rawOriginList = [data.CORS_ORIGINS, data.ALLOWED_ORIGINS, data.FRONTEND_URL]
      .filter(Boolean)
      .join(",");
    const origins = rawOriginList
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    for (const origin of origins) {
      if (origin === "*" || origin.includes("*")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["CORS_ORIGINS"],
          message: `Wildcard origin "${origin}" is forbidden. Provide exact origins only.`
        });
        continue;
      }
      try {
        const parsed = new URL(origin);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["CORS_ORIGINS"],
            message: `Origin "${origin}" must use http:// or https://`
          });
        }
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["CORS_ORIGINS"],
          message: `Origin "${origin}" is not a valid URL`
        });
      }
    }

    if (isProd) {
      const hasVercelUrl = Boolean(
        process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
      );
      if (!data.MONGODB_URI) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["MONGODB_URI"],
          message: "MONGODB_URI is required in production (no local JSON fallback)"
        });
      }
      if (!data.BETTER_AUTH_SECRET || data.BETTER_AUTH_SECRET.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["BETTER_AUTH_SECRET"],
          message: "BETTER_AUTH_SECRET must be at least 32 characters in production"
        });
      }
      if (!data.BETTER_AUTH_URL && !hasVercelUrl) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["BETTER_AUTH_URL"],
          message: "BETTER_AUTH_URL is required in production"
        });
      }
      if (origins.length === 0 && !process.env.VERCEL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["CORS_ORIGINS"],
          message: "CORS_ORIGINS must contain at least one exact origin in production"
        });
      }
    }
  });

function loadEnv() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("\n");
    const errorMsg = `[ENV] Invalid backend environment configuration:\n${details}`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  const data = parsed.data;
  const effectiveAuthSecret =
    data.BETTER_AUTH_SECRET.length >= 32
      ? data.BETTER_AUTH_SECRET
      : crypto.randomBytes(32).toString("hex");

  const vercelAutoUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "";
  const rawAuthUrl = (data.BETTER_AUTH_URL || "").replace(/\/+$/, "");
  const isLocalAuthUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(rawAuthUrl);
  const effectiveAuthUrl =
    process.env.VERCEL && (!rawAuthUrl || isLocalAuthUrl) && vercelAutoUrl
      ? vercelAutoUrl
      : rawAuthUrl || vercelAutoUrl || `http://localhost:${data.PORT}`;

  const combinedOriginRaw = [data.CORS_ORIGINS, data.ALLOWED_ORIGINS, data.FRONTEND_URL]
    .filter(Boolean)
    .join(",");

  const fallbackDevOrigins =
    data.NODE_ENV !== "production" && !combinedOriginRaw
      ? ["http://localhost:5173", "http://localhost:3000"]
      : [];

  const fallbackVercelOrigins =
    process.env.VERCEL &&
    (!combinedOriginRaw || combinedOriginRaw.includes("zenro-frontend.web.app"))
      ? ["https://zentro-hq.web.app", "https://zentro-hq.firebaseapp.com"]
      : [];

  const allowedOrigins = Array.from(
    new Set([
      ...combinedOriginRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => new URL(s).origin),
      ...fallbackDevOrigins,
      ...fallbackVercelOrigins
    ])
  );

  if (data.APP_URL) {
    try {
      const appOrigin = new URL(data.APP_URL).origin;
      if (!allowedOrigins.includes(appOrigin)) {
        allowedOrigins.push(appOrigin);
      }
    } catch {
      // Already validated by schema
    }
  }

  const bootstrapAdminEmails = Array.from(
    new Set(
      data.ADMIN_EMAILS.split(",")
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
    )
  );

  return {
    ...data,
    BETTER_AUTH_SECRET: effectiveAuthSecret,
    BETTER_AUTH_URL: effectiveAuthUrl,
    allowedOrigins,
    bootstrapAdminEmails,
    isProduction: data.NODE_ENV === "production",
    isDevelopment: data.NODE_ENV === "development",
    isTest: data.NODE_ENV === "test"
  };
}

export const env = loadEnv();
export type AppEnv = typeof env;
