import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth, requireRole } from "../../middlewares/auth";
import { sendCreated, sendSuccess } from "../../utils/responses";
import * as rec from "./recommendations.service";
import * as adaptive from "./adaptive-session.service";
import { parseId, reviewSchema, changeSchema, feedbackSchema, runSchema } from "./recommendations.validation";
export const adminRecommendationTemplatesRoutes = Router();
adminRecommendationTemplatesRoutes.get(
  "/",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    sendSuccess(res, await rec.listTemplates());
  }),
);
adminRecommendationTemplatesRoutes.patch(
  "/:id/review",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const body = reviewSchema.parse(req.body);
    sendSuccess(
      res,
      await rec.reviewTemplate(req.params.id, body.approved, req.auth.userId, {
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      }),
    );
  }),
);
export const recommendationsRoutes = Router();
recommendationsRoutes.post(
  "/",
  requireAuth,
  requireRole("user"),
  asyncHandler(async (req, res) => {
    sendCreated(res, await rec.preview(req.auth.userId), "OK");
  }),
);
recommendationsRoutes.post(
  "/:id/accept",
  requireAuth,
  requireRole("user"),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    sendCreated(res, await rec.accept(req.auth.userId, id), "OK");
  }),
);
recommendationsRoutes.post(
  "/:id/dismiss",
  requireAuth,
  requireRole("user"),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    sendCreated(res, await rec.dismiss(req.auth.userId, id), "OK");
  }),
);
export const adaptiveSessionRoutes = Router();
adaptiveSessionRoutes.post(
  "/:id/substitutions",
  requireAuth,
  requireRole("user"),
  asyncHandler(async (req, res) => {
    const body = changeSchema.parse(req.body);
    const id = parseId(req.params.id);
    sendCreated(res, await adaptive.substitution(req.auth.userId, id, body), "OK");
  }),
);
adaptiveSessionRoutes.post(
  "/:id/substitutions/accept",
  requireAuth,
  requireRole("user"),
  asyncHandler(async (req, res) => {
    const body = runSchema.parse(req.body);
    const id = parseId(req.params.id);
    sendCreated(res, await adaptive.accept(req.auth.userId, id, body.runId), "OK");
  }),
);
adaptiveSessionRoutes.put(
  "/:id/exercises/:exerciseId/feedback",
  requireAuth,
  requireRole("user"),
  asyncHandler(async (req, res) => {
    const body = feedbackSchema.parse(req.body);
    const id = parseId(req.params.id);
    const exerciseId = parseId(req.params.exerciseId);
    sendSuccess(res, await adaptive.feedback(req.auth.userId, id, exerciseId, body));
  }),
);
adaptiveSessionRoutes.get(
  "/:id/exercises/:exerciseId/suggestion",
  requireAuth,
  requireRole("user"),
  asyncHandler(async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    const id = parseId(req.params.id);
    const exerciseId = parseId(req.params.exerciseId);
    sendSuccess(res, await adaptive.suggestion(req.auth.userId, id, exerciseId));
  }),
);
adaptiveSessionRoutes.post(
  "/:id/exercises/:exerciseId/suggestion/accept",
  requireAuth,
  requireRole("user"),
  asyncHandler(async (req, res) => {
    const body = runSchema.parse(req.body);
    const id = parseId(req.params.id);
    const exerciseId = parseId(req.params.exerciseId);
    sendCreated(res, await adaptive.accept(req.auth.userId, id, body.runId, exerciseId), "OK");
  }),
);
