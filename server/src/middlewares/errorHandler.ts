import { ZodError } from "zod";
import type { ErrorRequestHandler, Request, Response } from "express";
// Chuan hoa response loi va log loi ngoai du kien.
import { AppError } from "../utils/errors/AppError";
import codes = require("../utils/errors/errorCodes");
import { env } from "../config/env";
import { logger } from "../utils/logger";

export function errorHandler(error: unknown, req: Request, res: Response, _next?: Parameters<ErrorRequestHandler>[3]) {
  void _next;
  const requestId = req.requestId;

  if (error instanceof URIError) {
    error = new AppError(codes.VALIDATION_ERROR, error.message, 400);
  } else if (error instanceof SyntaxError && "type" in error && error.type === "entity.parse.failed") {
    error = new AppError(codes.VALIDATION_ERROR, "Malformed JSON body", 400);
  } else if (error instanceof Error && "type" in error && error.type === "entity.too.large") {
    error = new AppError(codes.PAYLOAD_TOO_LARGE, "Request body is too large", 413);
  } else if (
    error instanceof Error &&
    "type" in error &&
    (error.type === "charset.unsupported" || error.type === "encoding.unsupported")
  ) {
    error = new AppError(codes.UNSUPPORTED_MEDIA_TYPE, error.message, 415);
  } else if (error instanceof ZodError) {
    error = new AppError(codes.VALIDATION_ERROR, "Request validation failed", 400, error.flatten());
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.details || null,
      },
      requestId,
    });
  }

  logger.error("Unhandled request error", {
    requestId,
    method: req.method,
    url: req.originalUrl,
    error,
  });

  return res.status(500).json({
    success: false,
    error: {
      code: codes.SERVER_ERROR,
      message:
        env.nodeEnv === "production"
          ? "Internal server error"
          : error instanceof Error
            ? error.message
            : "Internal server error",
      details: null,
    },
    requestId,
  });
}
