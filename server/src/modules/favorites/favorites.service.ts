import { db } from "../../db/database";
import * as repository from "./favorites.repository";
import { AppError } from "../../utils/errors/AppError";
import codes = require("../../utils/errors/errorCodes");
import { paginate } from "../../utils/responses";
import * as exerciseRepository from "../exercises/exercises.repository";

export async function addFavorite(userId: string, exerciseId: string) {
  const favorite = await db.withTransaction(async (client) => {
    if (!(await exerciseRepository.ensureActive(client, exerciseId)))
      throw new AppError(codes.BAD_REQUEST, "Exercise must be active", 400);
    return repository.add(client, userId, exerciseId);
  });
  return { favorite };
}

export async function removeFavorite(userId: string, exerciseId: string) {
  await repository.remove(userId, exerciseId);
}

export async function favoriteStatus(userId: string, exerciseId: string) {
  return { isFavorite: await repository.contains(userId, exerciseId) };
}

export async function listFavorites(userId: string, filters: { page: number; limit: number }) {
  const result = await repository.list(userId, filters);
  return paginate({ items: result.rows, page: filters.page, limit: filters.limit, total: result.total });
}
