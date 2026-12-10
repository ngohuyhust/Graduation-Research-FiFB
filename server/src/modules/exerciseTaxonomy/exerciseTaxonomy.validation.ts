// Khai bao schema validate input cho module exerciseTaxonomy.
import { z } from "zod";

export const taxonomySchema = z.object({ name: z.string().trim().min(1).max(120) });

export type TaxonomyPayload = z.infer<typeof taxonomySchema>;
export const taxonomyParams = z.object({ kind: z.enum(["bodyParts", "equipments", "muscles"]), id: z.string().uuid() });
export type TaxonomyParams = z.infer<typeof taxonomyParams>;
export type TaxonomyKind = TaxonomyParams["kind"];
