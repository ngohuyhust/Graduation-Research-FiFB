import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth, requireRole } from "../../middlewares/auth";
import { sendCreated, sendSuccess } from "../../utils/responses";
import { paginationQuery, uuidParam } from "../../utils/validators/commonSchemas";
import * as workoutSessionsService from "./workoutSessions.service";
import {
  createSessionSchema,
  exerciseLogSchema,
  exerciseParam,
  updateSessionSchema,
  logParam,
} from "./workoutSessions.validation";
export const workoutSessionsRoutes = Router();
workoutSessionsRoutes.get(
  "/",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const query = paginationQuery.parse(req.query);
    sendSuccess(res, await workoutSessionsService.list(req.auth.userId, query));
  }),
);
workoutSessionsRoutes.post(
  "/",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const body = createSessionSchema.parse(req.body);
    sendCreated(res, await workoutSessionsService.create(req.auth.userId, body), "Workout session started");
  }),
);
workoutSessionsRoutes.get(
  "/stats",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    sendSuccess(res, await workoutSessionsService.stats(req.auth.userId));
  }),
);
workoutSessionsRoutes.get(
  "/progression/:exerciseId",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const { exerciseId } = exerciseParam.parse(req.params);
    sendSuccess(res, await workoutSessionsService.progression(req.auth.userId, exerciseId));
  }),
);
workoutSessionsRoutes.get(
  "/:id",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await workoutSessionsService.detail(req.auth.userId, id));
  }),
);
workoutSessionsRoutes.patch(
  "/:id",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const body = updateSessionSchema.parse(req.body);
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await workoutSessionsService.update(req.auth.userId, id, body), "Workout session updated");
  }),
);
workoutSessionsRoutes.post(
  "/:id/logs",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const body = exerciseLogSchema.parse(req.body);
    const { id } = uuidParam.parse(req.params);
    sendCreated(res, await workoutSessionsService.addLog(req.auth.userId, id, body), "Exercise log added");
  }),
);
workoutSessionsRoutes.put(
  "/:id/logs/:logId",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const body = exerciseLogSchema.parse(req.body);
    const params = logParam.parse(req.params);
    sendSuccess(
      res,
      await workoutSessionsService.changeLog(req.auth.userId, params.id, params.logId, body),
      "Set updated",
    );
  }),
);
workoutSessionsRoutes.delete(
  "/:id/logs/:logId",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const params = logParam.parse(req.params);
    sendSuccess(res, await workoutSessionsService.changeLog(req.auth.userId, params.id, params.logId), "Set removed");
  }),
);
workoutSessionsRoutes.get(
  "/:id/previous",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const query = exerciseParam.parse(req.query);
    const params = uuidParam.parse(req.params);
    sendSuccess(res, await workoutSessionsService.previous(req.auth.userId, query.exerciseId, params.id));
  }),
);
