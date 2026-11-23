import crypto from "crypto";
import { Request, Response, NextFunction } from "express";
import {
  CORS_ALLOWED_HEADERS,
  CORS_ALLOWED_METHODS,
  CORS_EXPOSED_HEADERS,
  CORS_MAX_AGE_SECONDS,
  buildCorsOptions,
  createCorsMiddleware,
  getCorsPolicySummary,
  isOriginAllowed,
  isSameHostOrigin
} from "../config/cors.js";
import { errorHandler } from "./errorHandler.js";

export {
  CORS_ALLOWED_HEADERS,
  CORS_ALLOWED_METHODS,
  CORS_EXPOSED_HEADERS,
  CORS_MAX_AGE_SECONDS,
  buildCorsOptions,
  createCorsMiddleware,
  getCorsPolicySummary,
  isOriginAllowed,
  isSameHostOrigin
};

/**
 * Attaches request ID, Vary: Origin, and response timing headers.
 */
export function requestContextMiddleware(req: Request, res: Response, next: NextFunction) {
  const startedAt = process.hrtime.bigint();
  const existingId = req.headers["x-request-id"];
  const requestId =
    typeof existingId === "string" && existingId.trim()
      ? existingId.trim().slice(0, 64)
      : crypto.randomUUID();

  res.setHeader("X-Request-Id", requestId);
  res.setHeader("Vary", "Origin");

  const origEnd = res.end.bind(res);
  (res as any).end = function (...args: any[]) {
    if (!res.headersSent) {
      const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      res.setHeader("X-Response-Time-Ms", elapsedMs.toFixed(2));
    }
    return origEnd(...args);
  };

  next();
}

export const apiErrorHandler = errorHandler;
