import { Router, type Express } from "express";
import { sendSuccess } from "./utils/responses";

const shared = Router();
export const v1Only = Router();

shared.get("/health", (_req, res) => sendSuccess(res, { status: "ok" }));

export function mountRoutes(app: Express) {
  app.use("/api", shared);
  app.use("/api/v1", shared, v1Only);
}
