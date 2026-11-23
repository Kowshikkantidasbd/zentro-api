/**
 * Elora (Digital Shop T.M) Backend API — Firebase Cloud Functions (2nd gen)
 *
 * Preserves all routes, controllers, middleware, and CORS policies as-is.
 * Replaces app.listen() with Firebase onRequest export.
 */

const { onRequest } = require("firebase-functions/v2/https");
const express = require("express");
const path = require("path");
const logger = require("firebase-functions/logger");

// Load environment variables (.env in functions folder, fallback to backend/.env)
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
require("dotenv").config({ path: path.resolve(__dirname, "../.env"), override: false });

if (!process.env.NODE_ENV) process.env.NODE_ENV = "development";

/**
 * Normalizes incoming request paths:
 * Cloud Functions strips the function name (/api) from the path.
 * Prepending /api ensures all backend routes (/api/products, /api/health, etc.)
 * match seamlessly. If the path already has /api, leave it unchanged.
 */
function wrapWithApiPrefix(app) {
  const wrapped = express();
  wrapped.set("trust proxy", 1);
  wrapped.use((req, res, next) => {
    if (!req.url.startsWith("/api")) {
      req.url = "/api" + req.url;
    }
    return app(req, res, next);
  });
  return wrapped;
}

const { createStandaloneApp } = require("./dist/app.js");
const app = wrapWithApiPrefix(createStandaloneApp());

// Export 2nd gen HTTP Cloud Function
exports.api = onRequest(
  {
    timeoutSeconds: 120,
    maxInstances: 10
  },
  app
);

logger.info("Elora API Cloud Function initialized", { service: "elora-api" });
