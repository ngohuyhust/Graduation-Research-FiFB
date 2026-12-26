import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth, requireRole } from "../../middlewares/auth";
import { sendCreated, sendSuccess } from "../../utils/responses";
import { paginationQuery, uuidParam } from "../../utils/validators/commonSchemas";
import * as workoutPlansService from "./workoutPlans.service";
import { todayQuerySchema, workoutPlanSchema, workoutPlanUpdateSchema } from "./workoutPlans.validation";

export const workoutPlansRoutes = Router();

workoutPlansRoutes.get(
  "/",
  requireAuth,
  requireRole("user", "trainer", "admin"),
  asyncHandler(async (req, res) => {
    const query = paginationQuery.parse(req.query);
    sendSuccess(res, await workoutPlansService.list(req.auth.userId, query));
  }),
);

workoutPlansRoutes.post(
  "/",
  requireAuth,
  requireRole("user", "trainer", "admin"),
  asyncHandler(async (req, res) => {
    const body = workoutPlanSchema.parse(req.body);
    sendCreated(res, await workoutPlansService.create(req.auth.userId, body), "Workout plan created");
  }),
);

workoutPlansRoutes.get(
  "/today",
  requireAuth,
  requireRole("user", "trainer", "admin"),
  asyncHandler(async (req, res) => {
    const { weekday } = todayQuerySchema.parse(req.query);
    sendSuccess(res, await workoutPlansService.today(req.auth.userId, weekday));
  }),
);

workoutPlansRoutes.get(
  "/:id",
  requireAuth,
  requireRole("user", "trainer", "admin"),
  asyncHandler(async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await workoutPlansService.detail(req.auth.userId, id));
  }),
);

workoutPlansRoutes.patch(
  "/:id",
  requireAuth,
  requireRole("user", "trainer", "admin"),
  asyncHandler(async (req, res) => {
    const body = workoutPlanUpdateSchema.parse(req.body);
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await workoutPlansService.update(req.auth.userId, id, body), "Workout plan updated");
  }),
);

workoutPlansRoutes.delete(
  "/:id",
  requireAuth,
  requireRole("user", "trainer", "admin"),
  asyncHandler(async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await workoutPlansService.archive(req.auth.userId, id), "Workout plan archived");
  }),
);
