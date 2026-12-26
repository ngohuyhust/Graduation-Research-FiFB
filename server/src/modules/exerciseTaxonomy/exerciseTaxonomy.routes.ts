import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth, requireRole } from "../../middlewares/auth";
import { responseCache } from "../../middlewares/responseCache";
import { sendCreated, sendSuccess } from "../../utils/responses";
import * as taxonomyService from "./exerciseTaxonomy.service";
import { taxonomyParams, taxonomySchema } from "./exerciseTaxonomy.validation";

export const exerciseTaxonomyRoutes = Router();

for (const kind of taxonomyParams.shape.kind.options) {
  exerciseTaxonomyRoutes.get(
    `/${kind}`,
    responseCache(900, "taxonomy"),
    asyncHandler(async (_req, res) => {
      sendSuccess(res, await taxonomyService.list(kind));
    }),
  );

  exerciseTaxonomyRoutes.post(
    `/${kind}`,
    requireAuth,
    requireRole("admin"),
    asyncHandler(async (req, res) => {
      const { name } = taxonomySchema.parse(req.body);
      sendCreated(res, await taxonomyService.create(kind, name), "Taxonomy item saved");
    }),
  );
}

exerciseTaxonomyRoutes.patch(
  "/:kind/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const { name } = taxonomySchema.parse(req.body);
    const params = taxonomyParams.parse(req.params);
    sendSuccess(res, await taxonomyService.change(params, name), "Taxonomy item renamed");
  }),
);

exerciseTaxonomyRoutes.delete(
  "/:kind/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const params = taxonomyParams.parse(req.params);
    sendSuccess(res, await taxonomyService.change(params), "Taxonomy item removed");
  }),
);
