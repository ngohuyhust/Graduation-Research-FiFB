import { mountRoutes } from "./routes";
import express, { type Request } from "express";
import helmet from "helmet";
import compression from "compression";
import cors from "cors";
import morgan from "morgan";
import { env } from "./config/env";
import { requestId } from "./middlewares/requestId";
import { errorHandler } from "./middlewares/errorHandler";
import { apiRateLimiter } from "./middlewares/rateLimiters";
import { AppError } from "./utils/errors/AppError";
import codes = require("./utils/errors/errorCodes");
import { logger } from "./utils/logger";

morgan.token("request-id", (req) => (req as Request).requestId || "-");

function resolveCorsOrigin(origin: string | undefined, callback: (error: Error | null, allowed?: boolean) => void) {
  if (!origin || env.corsOrigins.includes(origin)) {
    callback(null, true);
    return;
  }
  callback(new AppError(codes.FORBIDDEN, "Origin is not allowed by CORS", 403));
}

export function createApp() {
  const app = express();
  // Render: client -> Cloudflare -> proxy Render -> proxy noi bo (::1) -> app.
  app.set("trust proxy", 3);
  app.use(requestId);
  app.use(helmet());
  app.use(compression());
  app.use(cors({ origin: resolveCorsOrigin, credentials: true }));
  app.use(express.json({ limit: "1mb" }));
  app.use(
    morgan(":method :url :status :res[content-length] - :response-time ms :request-id", {
      // Render goi health lien tuc; chi ghi log khi health loi.
      skip: (req, res) =>
        env.nodeEnv === "test" || (res.statusCode < 400 && /^\/api(\/v1)?\/health$/.test((req as Request).originalUrl)),
      stream: { write: (message) => logger.info(message.trim(), { type: "http" }) },
    }),
  );
  app.use("/api", apiRateLimiter);
  mountRoutes(app);
  app.use((req, _res, next) => {
    next(new AppError(codes.NOT_FOUND, `Route not found: ${req.method} ${req.originalUrl}`, 404));
  });
  app.use(errorHandler);
  return app;
}
