import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth, requireRole } from "../../middlewares/auth";
import { sendSuccess } from "../../utils/responses";
import { uuidParam } from "../../utils/validators/commonSchemas";
import * as auditService from "../audit/audit.service";
import { auditQuerySchema } from "../audit/audit.validation";
import * as emailDeliveriesService from "../emailDeliveries/emailDeliveries.service";
import { deliveryQuerySchema } from "../emailDeliveries/emailDeliveries.validation";
import * as usersService from "../users/users.service";
import { statusSchema, usersQuerySchema } from "../users/users.validation";

export const adminRoutes = Router();

adminRoutes.get(
  "/users",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const query = usersQuerySchema.parse(req.query);
    sendSuccess(res, await usersService.listUsers(query));
  }),
);

adminRoutes.patch(
  "/users/:id/status",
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

adminRoutes.get(
  "/audit-logs",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const query = auditQuerySchema.parse(req.query);
    sendSuccess(res, await auditService.listAuditLogs(query));
  }),
);

adminRoutes.get(
  "/email-deliveries",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const query = deliveryQuerySchema.parse(req.query);
    sendSuccess(res, await emailDeliveriesService.list(query));
  }),
);
