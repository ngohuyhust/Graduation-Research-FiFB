import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth, requireRole } from "../../middlewares/auth";
import { responseCache } from "../../middlewares/responseCache";
import { sendCreated, sendSuccess } from "../../utils/responses";
import { uuidParam } from "../../utils/validators/commonSchemas";
import * as exercisesService from "./exercises.service";
import {
  exercisePayloadSchema,
  exerciseQuerySchema,
  exerciseUpdateSchema,
  reviewDecisionSchema,
} from "./exercises.validation";

export const exercisesRoutes = Router();
export const adminExercisesRoutes = Router();

exercisesRoutes.get(
  "/",
  responseCache(300, "exercises"),
  asyncHandler(async (req, res) => {
    const query = exerciseQuerySchema.parse(req.query);
    sendSuccess(res, await exercisesService.listExercises(query, false));
  }),
);

exercisesRoutes.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await exercisesService.getActiveExercise(id));
  }),
);

exercisesRoutes.post(
  "/",
  requireAuth,
  requireRole("admin", "trainer"),
  asyncHandler(async (req, res) => {
    const body = exercisePayloadSchema.parse(req.body);
    const source = req.auth.role === "trainer" ? "trainer_submission" : "admin";
    sendCreated(res, await exercisesService.createExercise(req.auth, body, source), "Exercise created");
  }),
);

exercisesRoutes.patch(
  "/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const body = exerciseUpdateSchema.parse(req.body);
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await exercisesService.updateExercise(req.auth, id, body), "Exercise updated");
  }),
);

adminExercisesRoutes.get(
  "/",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const query = exerciseQuerySchema.parse(req.query);
    sendSuccess(res, await exercisesService.listExercises(query, true));
  }),
);

adminExercisesRoutes.patch(
  "/:id/review",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const body = reviewDecisionSchema.parse(req.body);
    const { id } = uuidParam.parse(req.params);
    const data = await exercisesService.reviewExercise(req.auth, id, body, {
      ipAddress: req.ip,
      userAgent: req.get("user-agent"),
    });
    sendSuccess(res, data, "Exercise reviewed");
  }),
);

adminExercisesRoutes.patch(
  "/:id/deactivate",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await exercisesService.deactivateExercise(req.auth, id), "Exercise deactivated");
  }),
);
