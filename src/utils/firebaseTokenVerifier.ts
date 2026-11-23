import crypto from "crypto";
import fs from "fs";
import path from "path";

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name: string;
  picture: string;
  emailVerified: boolean;
}

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiryMs = 0;

function readFirebaseConfigFile(): { projectId?: string; apiKey?: string } | null {
  const candidates = [
    path.resolve(process.cwd(), "firebase-applet-config.json"),
    path.resolve(process.cwd(), "..", "firebase-applet-config.json")
  ];

  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        if (parsed && typeof parsed.projectId === "string") {
          return parsed;
        }
      }
    } catch {
      // Continue trying next candidate path
    }
  }
  return null;
}

export function getFirebaseProjectId(): string | null {
  const fromEnv =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    process.env.GCLOUD_PROJECT ||
    process.env.GOOGLE_CLOUD_PROJECT;
  if (fromEnv && fromEnv !== "remixed-project-id") {
    return fromEnv.trim();
  }
  const cfg = readFirebaseConfigFile();
  if (cfg?.projectId && cfg.projectId !== "remixed-project-id") {
    return cfg.projectId.trim();
  }
  return null;
}

export function isFirebaseGoogleConfigured(): boolean {
  return Boolean(getFirebaseProjectId());
}

function decodeBase64UrlJson<T = Record<string, any>>(segment: string): T {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const jsonStr = Buffer.from(padded, "base64").toString("utf8");
  return JSON.parse(jsonStr) as T;
}

async function fetchGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCertsExpiryMs) {
    return cachedCerts;
  }

  const response = await fetch(GOOGLE_CERTS_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch Firebase public signing certificates (${response.status}).`);
  }

  const certs = (await response.json()) as Record<string, string>;
  const cacheControl = response.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, parseInt(maxAgeMatch[1], 10)) : 3600;

  cachedCerts = certs;
  cachedCertsExpiryMs = now + maxAgeSec * 1000;
  return certs;
}

/**
 * Cryptographically verifies a Firebase Authentication ID token (RS256)
 * against Google's official public X.509 signing certificates without requiring IAM.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser> {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new Error("Firebase project is not configured on this server.");
  }

  if (typeof idToken !== "string" || !idToken.trim()) {
    throw new Error("Missing Firebase ID token.");
  }

  const parts = idToken.trim().split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed Firebase ID token.");
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  let header: { alg?: string; kid?: string };
  let payload: Record<string, any>;

  try {
    header = decodeBase64UrlJson(headerB64);
    payload = decodeBase64UrlJson(payloadB64);
  } catch {
    throw new Error("Unable to decode Firebase ID token.");
  }

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Invalid Firebase ID token algorithm or key identifier.");
  }

  let certs = await fetchGooglePublicCerts(false);
  let cert = certs[header.kid];
  if (!cert) {
    certs = await fetchGooglePublicCerts(true);
    cert = certs[header.kid];
  }
  if (!cert) {
    throw new Error("Unable to match Firebase ID token signing key.");
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signatureBuf = Buffer.from(
    signatureB64.replace(/-/g, "+").replace(/_/g, "/"),
    "base64"
  );
  const signatureValid = verifier.verify(cert, signatureBuf);
  if (!signatureValid) {
    throw new Error("Invalid Firebase ID token signature.");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (payload.aud !== projectId) {
    throw new Error("Firebase ID token audience mismatch.");
  }
  if (payload.iss !== expectedIssuer) {
    throw new Error("Firebase ID token issuer mismatch.");
  }
  if (typeof payload.sub !== "string" || !payload.sub.trim() || payload.sub.length > 128) {
    throw new Error("Firebase ID token subject (uid) is invalid.");
  }
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) {
    throw new Error("Firebase ID token has expired. Please sign in again.");
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
    throw new Error("Firebase ID token issued-at time is invalid.");
  }
  if (typeof payload.auth_time === "number" && payload.auth_time > nowSec + 300) {
    throw new Error("Firebase ID token auth_time is invalid.");
  }

  const email = String(payload.email || "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Google account did not provide a valid email address.");
  }
  if (payload.email_verified !== true) {
    throw new Error("Your Google account email must be verified to sign in.");
  }

  const name =
    String(payload.name || "").trim().slice(0, 120) || email.split("@")[0] || "Member";
  const picture = String(payload.picture || "").trim().slice(0, 1024);

  return {
    uid: payload.sub.trim(),
    email,
    name,
    picture,
    emailVerified: true
  };
}
