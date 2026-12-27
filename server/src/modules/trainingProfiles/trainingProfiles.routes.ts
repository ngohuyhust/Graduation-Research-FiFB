import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth, requireRole } from "../../middlewares/auth";
import { sendSuccess } from "../../utils/responses";
import * as trainingProfilesService from "./trainingProfiles.service";
import { trainingProfileSchema } from "./trainingProfiles.validation";

export const trainingProfilesRoutes = Router();

trainingProfilesRoutes.get(
  "/",
  requireAuth,
  requireRole("user"),
  asyncHandler(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const profile = await trainingProfilesService.get(req.auth.userId);
    sendSuccess(res, { profile });
  }),
);

trainingProfilesRoutes.put(
  "/",
  requireAuth,
  requireRole("user"),
  asyncHandler(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const body = trainingProfileSchema.parse(req.body);
    const profile = await trainingProfilesService.save(req.auth.userId, body);
    sendSuccess(res, { profile }, "Training profile saved");
  }),
);
