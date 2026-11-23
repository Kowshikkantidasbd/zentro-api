import express, { Request, Response } from "express";
import app from "../src/createApp.js";

export default function handler(req: Request, res: Response) {
  try {
    return app(req, res);
  } catch (err: any) {
    console.error("[Vercel Handler Crash]:", err);
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        error: "Internal Server Error",
        message: err?.message || String(err)
      });
    }
  }
}

// Ensure compatibility across both CommonJS require() and ESM import default
if (typeof module !== "undefined" && module.exports) {
  module.exports = handler;
  module.exports.default = handler;
}
