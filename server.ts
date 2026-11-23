import "./src/config/env.js";
import express from "express";
import path from "path";
import fs from "fs";
import app from "./src/createApp.js";
import { connectMongo, closeMongo } from "./src/config/db.js";

async function startServer() {
  await connectMongo().catch((err) => {
    console.warn("[Server] MongoDB startup notice:", err?.message || err);
  });

  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  // If Vite is available in development mode
  if (process.env.NODE_ENV !== "production") {
    try {
      const rootFrontendVite = path.resolve(process.cwd(), "frontend/vite.config.ts");
      const parentFrontendVite = path.resolve(process.cwd(), "../frontend/vite.config.ts");
      const viteConfigPath = fs.existsSync(rootFrontendVite)
        ? rootFrontendVite
        : fs.existsSync(parentFrontendVite)
        ? parentFrontendVite
        : null;

      if (viteConfigPath) {
        const { createServer: createViteServer } = await import("vite");
        const vite = await createViteServer({
          configFile: viteConfigPath,
          server: { middlewareMode: true },
          appType: "spa",
        });
        app.use(vite.middlewares);
      }
    } catch (viteErr: any) {
      console.warn("[Server] Vite dev server notice:", viteErr?.message || viteErr);
    }
  }

  const httpServer = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Health Check available at http://localhost:${PORT}/api/health`);
  });

  const gracefulShutdown = async (signal: string) => {
    console.log(`[Server] Received ${signal}, shutting down...`);
    httpServer.close(async () => {
      await closeMongo();
      process.exit(0);
    });
  };
  process.on("SIGINT", () => void gracefulShutdown("SIGINT"));
  process.on("SIGTERM", () => void gracefulShutdown("SIGTERM"));
}

// Only start standalone server if explicitly requested and NOT in serverless/Vercel
if (!process.env.VERCEL && !process.env.AWS_LAMBDA_FUNCTION_NAME && process.env.RUN_STANDALONE_SERVER) {
  void startServer();
}

// Export app as default so Vercel never crashes even if it inspects server.ts
export default app;
