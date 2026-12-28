// Khai bao schema validate input cho module emailDeliveries.
import { z } from "zod";
import { MAX_INT } from "../../utils/validators/commonSchemas";

export const deliveryQuerySchema = z.object({
  page: z.coerce.number().int().positive().max(MAX_INT).default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type DeliveryQuery = z.infer<typeof deliveryQuerySchema>;
