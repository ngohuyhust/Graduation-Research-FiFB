import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth, requireRole } from "../../middlewares/auth";
import { sendCreated, sendNoContent, sendSuccess } from "../../utils/responses";
import { paginationQuery, uuidParam } from "../../utils/validators/commonSchemas";
import * as favoritesService from "./favorites.service";
import { favoriteSchema } from "./favorites.validation";

export const favoritesRoutes = Router();

favoritesRoutes.get(
  "/",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const query = paginationQuery.parse(req.query);
    sendSuccess(res, await favoritesService.listFavorites(req.auth.userId, query));
  }),
);

favoritesRoutes.post(
  "/",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const { exerciseId } = favoriteSchema.parse(req.body);
    sendCreated(res, await favoritesService.addFavorite(req.auth.userId, exerciseId), "Favorite added");
  }),
);

favoritesRoutes.get(
  "/:id",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    sendSuccess(res, await favoritesService.favoriteStatus(req.auth.userId, id));
  }),
);

favoritesRoutes.delete(
  "/:id",
  requireAuth,
  requireRole("user", "trainer"),
  asyncHandler(async (req, res) => {
    const { id } = uuidParam.parse(req.params);
    await favoritesService.removeFavorite(req.auth.userId, id);
    sendNoContent(res);
  }),
);
