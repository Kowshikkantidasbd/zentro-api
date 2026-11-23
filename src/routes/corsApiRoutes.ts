import { Router, Request, Response } from "express";
import dns from "dns/promises";
import net from "net";
import os from "os";
import {
  CORS_ALLOWED_HEADERS,
  CORS_ALLOWED_METHODS,
  CORS_EXPOSED_HEADERS,
  CORS_MAX_AGE_SECONDS,
  getCorsPolicySummary,
  isOriginAllowed
} from "../middleware/corsConfig.js";
import { isMongoConnected } from "../config/database.js";

export const corsApiRouter = Router();

const SENSITIVE_HEADERS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "x-api-key",
  "x-csrf-token"
]);

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts.length !== 4 || parts.some(Number.isNaN)) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === "::" || normalized === "::1") return true;
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // ULA fc00::/7
    if (normalized.startsWith("fe80")) return true; // Link-local fe80::/10
    if (normalized.startsWith("::ffff:")) {
      const mappedV4 = normalized.slice(7);
      return isPrivateOrReservedIp(mappedV4);
    }
    return false;
  }

  return true;
}

async function validatePublicTargetUrl(rawUrl: string): Promise<{ ok: true; url: URL } | { ok: false; reason: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "Invalid target URL." };
  }

  const allowHttpInDev = process.env.NODE_ENV !== "production";
  if (parsed.protocol !== "https:" && !(allowHttpInDev && parsed.protocol === "http:")) {
    return { ok: false, reason: "Only HTTPS target URLs are permitted." };
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    return { ok: false, reason: "Local or internal hostnames are blocked." };
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      return { ok: false, reason: "Private or reserved IP targets are blocked." };
    }
    return { ok: true, url: parsed };
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records || records.length === 0) {
      return { ok: false, reason: "Target hostname did not resolve." };
    }
    for (const rec of records) {
      if (isPrivateOrReservedIp(rec.address)) {
        return { ok: false, reason: "Resolved target IP is in a restricted private/metadata range." };
      }
    }
  } catch {
    return { ok: false, reason: "DNS lookup failed for target hostname." };
  }

  return { ok: true, url: parsed };
}

// =========================================================================
// 1. NODE.JS RUNTIME API
// =========================================================================

// GET /api/node/ping - Fast Node.js runtime liveness ping
corsApiRouter.get("/node/ping", (req: Request, res: Response) => {
  return res.json({
    success: true,
    pong: true,
    runtime: "nodejs",
    nodeVersion: process.version,
    origin: req.headers.origin || null,
    timestamp: new Date().toISOString()
  });
});

// GET /api/node/info - Live Node.js process, memory, CORS, and datastore info
corsApiRouter.get("/node/info", (req: Request, res: Response) => {
  const mem = process.memoryUsage();
  const toMb = (bytes: number) => Number((bytes / (1024 * 1024)).toFixed(2));
  const reqOrigin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;

  return res.json({
    success: true,
    service: "Digital Shop T.M Node.js & CORS API",
    runtime: {
      engine: "Node.js",
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      pid: process.pid,
      uptimeSeconds: Math.round(process.uptime()),
      environment: process.env.NODE_ENV || "development",
      cpuCount: os.cpus().length
    },
    memoryMB: {
      rss: toMb(mem.rss),
      heapTotal: toMb(mem.heapTotal),
      heapUsed: toMb(mem.heapUsed),
      external: toMb(mem.external)
    },
    cors: getCorsPolicySummary(reqOrigin),
    datastores: {
      authEngine: "better-auth",
      localPersistentStore: true,
      mongoConnected: isMongoConnected()
    },
    endpoints: {
      nodePing: "/api/node/ping",
      nodeInfo: "/api/node/info",
      corsConfig: "/api/cors/config",
      corsCheck: "/api/cors/check",
      corsEcho: "/api/cors/echo",
      corsProxy: "/api/cors/proxy?url=https://..."
    }
  });
});

// =========================================================================
// 2. CORS POLICY, DIAGNOSTIC, ECHO & SAFE BRIDGE API
// =========================================================================

// GET /api/cors/config - Inspect active backend CORS configuration
corsApiRouter.get("/cors/config", (req: Request, res: Response) => {
  const reqOrigin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
  return res.json({
    success: true,
    cors: getCorsPolicySummary(reqOrigin)
  });
});

// POST /api/cors/check - Validate whether an Origin + HTTP Method passes CORS
corsApiRouter.post("/cors/check", (req: Request, res: Response) => {
  const rawOrigin = typeof req.body?.origin === "string" ? req.body.origin.trim() : "";
  const rawMethod = typeof req.body?.method === "string" ? req.body.method.trim().toUpperCase() : "GET";

  const originAllowed = rawOrigin ? isOriginAllowed(rawOrigin) : true;
  const methodAllowed = CORS_ALLOWED_METHODS.includes(rawMethod);
  const allowed = originAllowed && methodAllowed;

  return res.status(allowed ? 200 : 403).json({
    success: allowed,
    origin: rawOrigin || null,
    method: rawMethod,
    originAllowed,
    methodAllowed,
    preflightHeaders: allowed
      ? {
          "Access-Control-Allow-Origin": rawOrigin || "*",
          "Access-Control-Allow-Credentials": "true",
          "Access-Control-Allow-Methods": CORS_ALLOWED_METHODS.join(", "),
          "Access-Control-Allow-Headers": CORS_ALLOWED_HEADERS.join(", "),
          "Access-Control-Expose-Headers": CORS_EXPOSED_HEADERS.join(", "),
          "Access-Control-Max-Age": String(CORS_MAX_AGE_SECONDS)
        }
      : null
  });
});

// ALL /api/cors/echo - Cross-origin test echo endpoint for GET/POST/PUT/PATCH/DELETE
corsApiRouter.all("/cors/echo", (req: Request, res: Response) => {
  const sanitizedHeaders: Record<string, string | string[] | undefined> = {};
  for (const [k, v] of Object.entries(req.headers)) {
    sanitizedHeaders[k] = SENSITIVE_HEADERS.has(k.toLowerCase()) ? "[REDACTED]" : v;
  }

  return res.json({
    success: true,
    message: "Node.js CORS API echo succeeded.",
    method: req.method,
    origin: req.headers.origin || null,
    ip: req.ip,
    query: req.query,
    body: req.body ?? null,
    headers: sanitizedHeaders,
    timestamp: new Date().toISOString()
  });
});

// GET /api/cors/proxy?url=... - SSRF-hardened CORS fetch bridge for public JSON/text APIs
corsApiRouter.get("/cors/proxy", async (req: Request, res: Response) => {
  const target = typeof req.query.url === "string" ? req.query.url.trim() : "";
  if (!target) {
    return res.status(400).json({
      success: false,
      error: "Missing required ?url= query parameter."
    });
  }

  const check = await validatePublicTargetUrl(target);
  if ("reason" in check) {
    return res.status(400).json({
      success: false,
      error: check.reason
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const upstream = await fetch(check.url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json, text/plain;q=0.9",
        "User-Agent": `DigitalShopTM-NodeCORSProxy/${process.version}`
      },
      redirect: "error",
      signal: controller.signal
    });

    const contentType = upstream.headers.get("content-type") || "application/octet-stream";
    const isAllowedType =
      contentType.includes("application/json") ||
      contentType.includes("+json") ||
      contentType.startsWith("text/");

    if (!isAllowedType) {
      return res.status(415).json({
        success: false,
        error: `Unsupported upstream content-type "${contentType}". Only JSON and text responses are bridged.`
      });
    }

    const contentLength = Number(upstream.headers.get("content-length") || 0);
    if (contentLength > 1024 * 1024) {
      return res.status(413).json({
        success: false,
        error: "Upstream payload exceeds 1 MB limit."
      });
    }

    const rawText = await upstream.text();
    if (Buffer.byteLength(rawText, "utf8") > 1024 * 1024) {
      return res.status(413).json({
        success: false,
        error: "Upstream payload exceeds 1 MB limit."
      });
    }

    let parsedData: unknown = rawText;
    if (contentType.includes("json")) {
      try {
        parsedData = JSON.parse(rawText);
      } catch {
        parsedData = rawText;
      }
    }

    return res.status(upstream.status).json({
      success: upstream.ok,
      upstreamStatus: upstream.status,
      contentType,
      url: check.url.toString(),
      data: parsedData
    });
  } catch (err: any) {
    const isTimeout = err?.name === "AbortError";
    return res.status(isTimeout ? 504 : 502).json({
      success: false,
      error: isTimeout ? "Upstream request timed out after 6s." : `Upstream fetch failed: ${err?.message || "Unknown error"}`
    });
  } finally {
    clearTimeout(timeout);
  }
});
