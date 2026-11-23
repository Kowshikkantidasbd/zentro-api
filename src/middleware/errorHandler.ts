import { Request, Response, NextFunction, RequestHandler } from "express";
import { ZodError } from "zod";
import { env } from "../config/env.js";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly meta?: Record<string, unknown>;
  public readonly expose: boolean;

  constructor(
    statusCode: number,
    message: string,
    code = "APPLICATION_ERROR",
    meta?: Record<string, unknown>,
    expose = statusCode < 500
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.meta = meta;
    this.expose = expose;
    Error.captureStackTrace?.(this, AppError);
  }
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function notFoundHandler(req: Request, res: Response) {
  return res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.path}`,
    meta: { code: "NOT_FOUND" }
  });
}

/**
 * Central error handler:
 * - Logs real error details on the server.
 * - Sends standardized `{ success: false, error, meta? }` JSON to clients.
 * - Never exposes raw internal error messages or stack traces on 5xx responses.
 */
export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  if (res.headersSent) {
    return;
  }

  // Zod validation errors -> 400
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: "Validation failed",
      meta: {
        code: "VALIDATION_ERROR",
        issues: err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message
        }))
      }
    });
  }

  // Malformed JSON body -> 400
  if (err instanceof SyntaxError && (err as any).status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      error: "Invalid JSON request body",
      meta: { code: "INVALID_JSON" }
    });
  }

  // Payload too large -> 413
  if (err?.type === "entity.too.large" || err?.status === 413) {
    return res.status(413).json({
      success: false,
      error: "Request payload exceeds the allowed size limit",
      meta: { code: "PAYLOAD_TOO_LARGE" }
    });
  }

  // Controlled AppError (including CORS 403, Auth 401/403, Business 400/404/409)
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      console.error(`[Error ${err.statusCode}] ${req.method} ${req.originalUrl}:`, err);
    }
    return res.status(err.statusCode).json({
      success: false,
      error: err.expose ? err.message : "An unexpected error occurred",
      meta: {
        code: err.code,
        ...(err.meta || {})
      }
    });
  }

  // Fallback for unexpected errors (log full detail server-side, send generic client message)
  const status =
    typeof err?.statusCode === "number"
      ? err.statusCode
      : typeof err?.status === "number"
        ? err.status
        : 500;

  console.error(`[UnhandledError ${status}] ${req.method} ${req.originalUrl}:`, err);

  const isClientError = status >= 400 && status < 500;
  const safeMessage = isClientError
    ? err?.message || "Request could not be processed"
    : env.isProduction
      ? "Internal server error"
      : "Internal server error";

  return res.status(status).json({
    success: false,
    error: safeMessage,
    meta: {
      code: err?.code || (isClientError ? "BAD_REQUEST" : "INTERNAL_SERVER_ERROR")
    }
  });
}
