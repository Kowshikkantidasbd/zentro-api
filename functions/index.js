const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");

// Load local functions/.env when running in the Firebase emulator (ignored by git)
const localEnvPath = path.join(__dirname, ".env");
if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath, override: false });
}

// Secret Manager bindings (set via `firebase functions:secrets:set <NAME>`)
// In local emulator, these can also be supplied via `functions/.secret.local` or `functions/.env`.
const MONGODB_URI = defineSecret("MONGODB_URI");
const BETTER_AUTH_SECRET = defineSecret("BETTER_AUTH_SECRET");

let cachedBundle = null;
let cachedApp = null;
let dbInitPromise = null;

function hydrateSecretsIntoEnv() {
  if (!process.env.MONGODB_URI) {
    try {
      const val = MONGODB_URI.value();
      if (val) process.env.MONGODB_URI = val;
    } catch {
      // Secret not bound in local emulator without .secret.local
    }
  }
  if (!process.env.BETTER_AUTH_SECRET) {
    try {
      const val = BETTER_AUTH_SECRET.value();
      if (val) process.env.BETTER_AUTH_SECRET = val;
    } catch {
      // Secret not bound in local emulator without .secret.local
    }
  }
}

function getBundle() {
  if (cachedBundle) return cachedBundle;
  hydrateSecretsIntoEnv();
  // Lazily load the bundled Express app AFTER secrets are hydrated so Firebase
  // deploy-time function discovery never fails on missing runtime secrets.
  cachedBundle = require("./lib/app.cjs");
  return cachedBundle;
}

function getExpressApp() {
  if (cachedApp) return cachedApp;

  const appModule = getBundle();
  const createStandaloneApp =
    appModule.createStandaloneApp || appModule.default?.createStandaloneApp;

  if (typeof createStandaloneApp !== "function") {
    throw new Error(
      "Compiled Express app not found in functions/lib/app.cjs. Run `npm run build` inside Backend/functions."
    );
  }

  cachedApp = createStandaloneApp();
  return cachedApp;
}

async function ensureMongoConnected() {
  if (!process.env.MONGODB_URI) return;
  if (!dbInitPromise) {
    const appModule = getBundle();
    const connectMongo = appModule.connectMongo;
    if (typeof connectMongo === "function") {
      dbInitPromise = connectMongo().catch((err) => {
        dbInitPromise = null;
        throw err;
      });
    }
  }
  if (dbInitPromise) {
    await dbInitPromise;
  }
}

/**
 * Firebase Cloud Functions (2nd gen) HTTPS entry point.
 * - Keeps all Express routes, Helmet, rate limiting, and strict CORS middleware intact
 * - No app.listen() — Firebase Functions manages the HTTP server & scaling
 * - `cors: false` lets our Express strict exact-origin CORS middleware handle headers & preflight
 */
exports.api = onRequest(
  {
    region: "asia-southeast1",
    timeoutSeconds: 60,
    memory: "512MiB",
    cors: false,
    secrets: [MONGODB_URI, BETTER_AUTH_SECRET]
  },
  async (req, res) => {
    try {
      const app = getExpressApp();
      await ensureMongoConnected();

      // Support both `<function-url>/api/products` (frontend default) and `<function-url>/products`
      if (
        req.url &&
        req.url !== "/" &&
        !req.url.startsWith("/api") &&
        !req.url.startsWith("/uploads")
      ) {
        req.url = `/api${req.url.startsWith("/") ? "" : "/"}${req.url}`;
      }

      return app(req, res);
    } catch (err) {
      console.error("[CloudFunction:api] Startup/request failure:", err);
      if (!res.headersSent) {
        return res.status(500).json({
          success: false,
          error: "Internal server error"
        });
      }
    }
  }
);
