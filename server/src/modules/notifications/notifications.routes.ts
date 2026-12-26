import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth } from "../../middlewares/auth";
import { sendNoContent, sendSuccess } from "../../utils/responses";
import { uuidParam } from "../../utils/validators/commonSchemas";
import * as notificationsService from "./notifications.service";
import { notificationQuerySchema } from "./notifications.validation";

export const notificationsRoutes = Router();

notificationsRoutes.get(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = notificationQuerySchema.parse(req.query);
    sendSuccess(res, await notificationsService.listMine(req.auth.userId, query));
  }),
);

notificationsRoutes.patch(
  "/read-all",
  requireAuth,
  asyncHandler(async (req, res) => {
    await notificationsService.markAllRead(req.auth.userId);
    sendNoContent(res);
  }),
);

notificationsRoutes.patch(
  "/:id/read",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await notificationsService.markRead(req.auth.userId, id), "Notification marked read");
  }),
);
