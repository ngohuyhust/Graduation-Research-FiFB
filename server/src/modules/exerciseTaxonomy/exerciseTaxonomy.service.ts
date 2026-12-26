import * as repository from "./exerciseTaxonomy.repository";
import { AppError } from "../../utils/errors/AppError";
import type { TaxonomyParams, TaxonomyKind } from "./exerciseTaxonomy.validation";
import * as cache from "../../utils/cache";

export async function list(kind: TaxonomyKind) {
  return { items: await repository.list(kind) };
}

export async function change({ kind, id }: TaxonomyParams, name?: string) {
  let item;
  try {
    item = await repository.change(kind, id, name);
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error)) throw error;
    const { code } = error;
    if (code === "23503") throw new AppError("CONFLICT", "This taxonomy item is in use", 409);
    if (code === "23505") throw new AppError("CONFLICT", "That name already exists", 409);
    throw error;
  }
  if (!item) throw new AppError("NOT_FOUND", "Taxonomy item not found", 404);
  await Promise.all([cache.invalidateByPrefix("taxonomy:"), cache.invalidateByPrefix("exercises:")]);
  return { item };
}

export async function create(kind: TaxonomyKind, name: string) {
  const item = await repository.create(kind, name);
  await cache.invalidateByPrefix("taxonomy:");
  return { item };
}
