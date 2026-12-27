import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth, requireRole } from "../../middlewares/auth";
import { sendSuccess } from "../../utils/responses";
import { uuidParam } from "../../utils/validators/commonSchemas";
import * as usersService from "./users.service";
import { statusSchema, updateProfileSchema, usersQuerySchema } from "./users.validation";

export const usersRoutes = Router();

usersRoutes.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    sendSuccess(res, await usersService.getOwnProfile(req.user));
  }),
);

usersRoutes.patch(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const body = updateProfileSchema.parse(req.body);
    sendSuccess(res, await usersService.updateOwnProfile(req.auth.userId, body), "Profile updated");
  }),
);

usersRoutes.get(
  "/",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const query = usersQuerySchema.parse(req.query);
    sendSuccess(res, await usersService.listUsers(query));
  }),
);

usersRoutes.patch(
  "/:id/status",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const { status } = statusSchema.parse(req.body);
    const { id } = uuidParam.parse(req.params);
    const result = await usersService.updateUserStatus(req.auth, id, status, {
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    });
    sendSuccess(res, result, "User status updated");
  }),
);

usersRoutes.get(
  "/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await usersService.getUserById(id));
  }),
);
