import type { z } from "zod";
export { usersQuerySchema, statusSchema } from "../users/users.validation";
export { uuidParamSchema as uuidParam } from "../../common/zod-validation.pipe";
export { auditQuerySchema } from "../audit/audit.validation";
export { deliveryQuerySchema } from "../emailDeliveries/emailDeliveries.validation";
import { auditQuerySchema } from "../audit/audit.validation";
import { deliveryQuerySchema } from "../emailDeliveries/emailDeliveries.validation";

export type AuditQuery = z.infer<typeof auditQuerySchema>;
export type DeliveryQuery = z.infer<typeof deliveryQuerySchema>;
