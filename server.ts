import "./src/config/env";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import backendApp from "./src/app";
import { connectMongo, closeMongo } from "./src/config/db";

async function startServer() {
  await connectMongo().catch((err) => {
    console.warn("[Server] MongoDB startup notice:", err?.message || err);
  });

  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.set("trust proxy", 1);

  // Mount all modular REST API routes + security middleware
  backendApp.registerBackendRoutes(app, { standalone: false });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const rootFrontendVite = path.resolve(process.cwd(), "frontend/vite.config.ts");
    const parentFrontendVite = path.resolve(process.cwd(), "../frontend/vite.config.ts");
    const viteConfigPath = fs.existsSync(rootFrontendVite)
      ? rootFrontendVite
      : fs.existsSync(parentFrontendVite)
      ? parentFrontendVite
      : null;

    if (viteConfigPath) {
      try {
        const vite = await createViteServer({
          configFile: viteConfigPath,
          server: { middlewareMode: true },
          appType: "spa",
        });
        app.use(vite.middlewares);
      } catch (viteErr: any) {
        console.warn("[Server] Vite dev server warning:", viteErr?.message || viteErr);
      }
    }
  } else {
    const rootFrontendDist = path.resolve(process.cwd(), "frontend/dist");
    const fallbackFrontendDist = path.resolve(process.cwd(), "../frontend/dist");
    const distPath = fs.existsSync(rootFrontendDist) ? rootFrontendDist : fallbackFrontendDist;

    // Serve static assets with 1-year immutable cache header
    app.use(
      "/assets",
      express.static(path.join(distPath, "assets"), {
        maxAge: "1y",
        immutable: true,
        setHeaders: (res) => {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        },
      })
    );

    app.use(express.static(distPath));

    app.get("*", async (req, res) => {
      try {
        const indexPath = path.join(distPath, "index.html");
        const fs = await import("fs/promises");
        let html = await fs.readFile(indexPath, "utf-8");

        // Dynamic route titles and OpenGraph tags for search engines & social previews
        const urlPath = req.path;
        let pageTitle = "Digital Shop T.M — Official Digital Marketplace & Luxury Store";
        let pageDesc =
          "Shop genuine electronics, flagship gadgets, fashion, and lifestyle collections in Bangladesh with fast nationwide delivery.";

        if (urlPath.startsWith("/search")) {
          pageTitle = "Search Products & Collections — Digital Shop T.M";
          pageDesc =
            "Find verified gadgets, luxury watches, electronics, and accessories with smart price filters and genuine warranty.";
        } else if (urlPath.startsWith("/checkout")) {
          pageTitle = "Secure Checkout & Instant Order — Digital Shop T.M";
          pageDesc =
            "Complete your purchase with Cash on Delivery (COD), bKash, Nagad, or credit card with SSLCommerz bank-grade encryption.";
        } else if (urlPath.startsWith("/profile")) {
          pageTitle = "My Account & Merchant Portal — Digital Shop T.M";
          pageDesc =
            "Manage your verified delivery addresses, live order tracking, merchant shop profile, and wishlist.";
        } else if (urlPath.startsWith("/invoice")) {
          pageTitle = "Official Invoice & Receipt — Digital Shop T.M";
          pageDesc =
            "Download and print verified digital tax invoices for your authentic orders on Digital Shop T.M.";
        }

        html = html
          .replace(/<title>.*?<\/title>/, `<title>${pageTitle}</title>`)
          .replace(/<meta name="description" content=".*?" \/>/, `<meta name="description" content="${pageDesc}" />`)
          .replace(/<meta property="og:title" content=".*?" \/>/, `<meta property="og:title" content="${pageTitle}" />`)
          .replace(/<meta property="og:description" content=".*?" \/>/, `<meta property="og:description" content="${pageDesc}" />`);

        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        return res.send(html);
      } catch {
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        return res.sendFile(path.join(distPath, "index.html"));
      }
    });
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

if (!process.env.VERCEL) {
  void startServer();
}

export default startServer;
