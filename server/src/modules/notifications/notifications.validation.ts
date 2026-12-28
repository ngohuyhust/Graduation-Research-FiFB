// Khai bao schema validate input cho module notifications.
import { z } from "zod";
import { MAX_INT } from "../../utils/validators/commonSchemas";

export const notificationQuerySchema = z.object({
  page: z.coerce.number().int().positive().max(MAX_INT).default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type NotificationQuery = z.infer<typeof notificationQuerySchema>;
