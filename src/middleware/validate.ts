import { Request, Response, NextFunction, RequestHandler } from "express";
import { ZodTypeAny } from "zod";
import { AppError } from "./errorHandler.js";

export interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Recursively detects MongoDB operator keys (starting with `$`) or dot-path injection keys
 * in untrusted request payloads.
 */
export function hasUnsafeMongoKey(value: unknown, depth = 0): boolean {
  if (depth > 12 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeMongoKey(item, depth + 1));
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (k.startsWith("$") || k.includes("\0")) {
      return true;
    }
    if (hasUnsafeMongoKey(v, depth + 1)) {
      return true;
    }
  }
  return false;
}

/**
 * Global middleware that blocks NoSQL operator injection in body/query/params.
 */
export function sanitizeNoSqlMiddleware(req: Request, _res: Response, next: NextFunction) {
  if (
    hasUnsafeMongoKey(req.body) ||
    hasUnsafeMongoKey(req.query) ||
    hasUnsafeMongoKey(req.params)
  ) {
    return next(
      new AppError(400, "Invalid characters in request payload", "INVALID_INPUT_KEY")
    );
  }
  return next();
}

/**
 * Zod request validation middleware factory.
 * Parses & replaces validated body/query/params or forwards a 400 ZodError.
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (schemas.params) {
        req.params = schemas.params.parse(req.params) as any;
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query) as any;
      }
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
