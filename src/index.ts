import "./config/env.js";
import http from "http";
import express, { type Express } from "express";
import { env } from "./config/env.js";
import { connectMongo, closeMongo } from "./config/db.js";
import { createStandaloneApp, normalizeApiUrl, ensureDatabaseMiddleware } from "./app.js";

const expressFn: any = (express as any).default || express;
const app: Express = expressFn();
app.set("trust proxy", 1);
app.use((req, _res, next) => {
  normalizeApiUrl(req);
  next();
});
app.use(ensureDatabaseMiddleware);
app.use(createStandaloneApp());

let server: http.Server | null = null;
let shuttingDown = false;

async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n[Server] Received ${signal}, shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error("[Server] Forced shutdown after timeout");
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  try {
    if (server) {
      await new Promise<void>((resolve) => {
        server!.close(() => resolve());
      });
    }
    await closeMongo();
    clearTimeout(forceExitTimer);
    console.log("[Server] Shutdown complete");
    process.exit(0);
  } catch (err) {
    console.error("[Server] Error during shutdown:", err);
    process.exit(1);
  }
}

async function bootstrap() {
  try {
    await connectMongo();
  } catch (err) {
    console.error("[Bootstrap] Fatal database startup error:", err);
    process.exit(1);
  }

  server = app.listen(env.PORT, "0.0.0.0", () => {
    console.log("=======================================================");
    console.log(`Zentro Backend API running on port ${env.PORT}`);
    console.log(`Environment:    ${env.NODE_ENV}`);
    console.log(`Health Check:   http://localhost:${env.PORT}/api/health`);
    if (!env.isProduction) {
      console.log(`API Explorer:   http://localhost:${env.PORT}/api`);
    }
    console.log("=======================================================");
  });

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

if (!process.env.VERCEL) {
  void bootstrap();
}

export default app;
