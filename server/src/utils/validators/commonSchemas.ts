// Chua cac schema validate dung lai nhieu noi.
import { z } from "zod";

// Gia tri lon nhat cua kieu integer trong PostgreSQL.
export const MAX_INT = 2147483647;

export const uuidParam = z.object({ id: z.string().uuid() });
export const trainerIdParam = z.object({ trainerId: z.string().uuid() });

export const paginationQuery = z.object({
  page: z.coerce.number().int().positive().max(MAX_INT).default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
