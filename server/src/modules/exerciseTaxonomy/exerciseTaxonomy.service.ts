import { Injectable } from "@nestjs/common";
import { ExerciseTaxonomyRepository } from "./exerciseTaxonomy.repository";
import { AppError } from "../../utils/errors/AppError";
import type { TaxonomyParams, TaxonomyKind } from "./exerciseTaxonomy.validation";
const { invalidateByPrefix } = require("../../utils/cache");

@Injectable()
export class ExerciseTaxonomyService {
  constructor(private readonly repository: ExerciseTaxonomyRepository) {}

  async list(kind: TaxonomyKind) {
    return { items: await this.repository.list(kind) };
  }

  async change({ kind, id }: TaxonomyParams, name?: string) {
    let item;
    try {
      item = await this.repository.change(kind, id, name);
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === "23503") throw new AppError("CONFLICT", "This taxonomy item is in use", 409);
      if (code === "23505") throw new AppError("CONFLICT", "That name already exists", 409);
      throw error;
    }
    if (!item) throw new AppError("NOT_FOUND", "Taxonomy item not found", 404);
    await Promise.all([invalidateByPrefix("taxonomy:"), invalidateByPrefix("exercises:")]);
    return { item };
  }

  async create(kind: TaxonomyKind, name: string) {
    const item = await this.repository.create(kind, name);
    await invalidateByPrefix("taxonomy:");
    return { item };
  }
}
