import { z } from "zod";
import { AppError } from "../../utils/errors/AppError";
import codes = require("../../utils/errors/errorCodes");

export const reviewSchema = z.object({ approved: z.boolean() }).strict();
export const runSchema = z.object({ runId: z.string().uuid() }).strict();
export function parseId(value: unknown) {
  if (typeof value !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value))
    throw new AppError(codes.VALIDATION_ERROR, "Validation failed (uuid is expected)", 400);
  return value;
}
export const changeSchema = z
  .object({
    slotId: z.string().uuid(),
    expectedExerciseId: z.string().uuid(),
    reason: z.enum(["equipment_busy", "at_home", "short_on_time", "disliked", "too_hard"]),
    equipmentIds: z.array(z.string().uuid()).max(100).optional(),
    remainingMinutes: z.number().int().positive().max(180).optional(),
  })
  .strict();
export type Change = z.infer<typeof changeSchema>;
export const feedbackSchema = z
  .object({ difficulty: z.enum(["easy", "right", "hard"]), preference: z.enum(["liked", "disliked"]).optional() })
  .strict();
export type Feedback = z.infer<typeof feedbackSchema>;
