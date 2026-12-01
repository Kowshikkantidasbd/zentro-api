import { Router, Request, Response } from "express";
import { DEFAULT_SITE_CONFIG } from "../data/defaultData.js";
import {
  getDocument,
  upsertDocument,
  listCollection,
  deleteDocument
} from "../config/database.js";
import { requireAdmin, AuthenticatedRequest } from "../middleware/auth.js";

export const configRouter = Router();

const LEGACY_BRAND_NAMES = new Set([
  "ELORA",
  "Elora",
  "Luxury Shopping Mall",
  "L.S.M",
  "Digital Shop T.M",
  "Digital Shop"
]);

function normalizeServerBrandConfig(raw: Record<string, any>) {
  const merged: Record<string, any> = { ...DEFAULT_SITE_CONFIG, ...raw };
  if (!merged.siteName || LEGACY_BRAND_NAMES.has(String(merged.siteName).trim())) {
    merged.siteName = DEFAULT_SITE_CONFIG.siteName;
  }
  if (!merged.siteTagline || /L\.S\.M|Elora|Shopping Mall|Digital Shop/i.test(String(merged.siteTagline))) {
    merged.siteTagline = DEFAULT_SITE_CONFIG.siteTagline;
  }
  if (merged.supportEmail && /digitalshop/i.test(String(merged.supportEmail))) {
    merged.supportEmail = DEFAULT_SITE_CONFIG.supportEmail;
  }
  if (merged.aboutUsText && /Luxury Shopping Mall|L\.S\.M|Digital Shop/i.test(String(merged.aboutUsText))) {
    merged.aboutUsText = String(merged.aboutUsText).replace(/Digital Shop T\.M|Digital Shop/gi, "Zentro");
  }
  return merged;
}

export async function getLiveSiteConfig(): Promise<{ config: any; source: string }> {
  const { data, source } = await getDocument("config", "general_settings");
  if (data) {
    return { config: normalizeServerBrandConfig(data), source };
  }
  return { config: { ...DEFAULT_SITE_CONFIG }, source: "default-fallback" };
}

// GET /api/site-config - live site settings
configRouter.get("/", async (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  try {
    const { config, source } = await getLiveSiteConfig();
    return res.json({ success: true, source, config });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// PUT /api/site-config - update site settings (Admin required)
configRouter.put("/", requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updates = { ...(req.body || {}), updatedAt: new Date().toISOString() };
    const { doc } = await upsertDocument("config", "general_settings", updates);
    return res.json({ success: true, message: "Site configuration updated", config: { ...DEFAULT_SITE_CONFIG, ...doc } });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// GET /api/site-config/site-settings
configRouter.get("/site-settings", async (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  const { data } = await getDocument("config", "site_settings");
  return res.json({ success: true, settings: data || {} });
});

// PUT /api/site-config/site-settings
configRouter.put("/site-settings", requireAdmin, async (req: Request, res: Response) => {
  const updates = { ...(req.body || {}), updatedAt: new Date().toISOString() };
  const { doc } = await upsertDocument("config", "site_settings", updates);
  return res.json({ success: true, settings: doc });
});

// GET /api/site-config/slider-settings
configRouter.get("/slider-settings", async (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  const { data } = await getDocument("config", "slider_settings");
  return res.json({
    success: true,
    settings: data || { cycleSeconds: 5.0, enableOverlay: true, pauseOnHover: true }
  });
});

// PUT /api/site-config/slider-settings
configRouter.put("/slider-settings", requireAdmin, async (req: Request, res: Response) => {
  const updates = { ...(req.body || {}), updatedAt: new Date().toISOString() };
  const { doc } = await upsertDocument("config", "slider_settings", updates);
  return res.json({ success: true, settings: doc });
});

// GET /api/site-config/banners
configRouter.get("/banners", async (_req: Request, res: Response) => {
  res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=120");
  const { docs } = await listCollection("banners", 100);
  return res.json({ success: true, banners: docs });
});

// POST /api/site-config/banners
configRouter.post("/banners", requireAdmin, async (req: Request, res: Response) => {
  const body = req.body || {};
  const id = body.id ? String(body.id) : `banner_${Date.now()}`;
  const { doc } = await upsertDocument("banners", id, {
    ...body,
    id,
    updatedAt: new Date().toISOString()
  });
  return res.status(201).json({ success: true, banner: doc });
});

// DELETE /api/site-config/banners/:id
configRouter.delete("/banners/:id", requireAdmin, async (req: Request, res: Response) => {
  await deleteDocument("banners", req.params.id);
  return res.json({ success: true, message: "Banner deleted" });
});
