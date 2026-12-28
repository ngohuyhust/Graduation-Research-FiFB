import { auditQuerySchema } from "../src/modules/audit/audit.validation";
import { deliveryQuerySchema } from "../src/modules/emailDeliveries/emailDeliveries.validation";
import { exerciseQuerySchema } from "../src/modules/exercises/exercises.validation";
import { notificationQuerySchema } from "../src/modules/notifications/notifications.validation";
import { usersQuerySchema } from "../src/modules/users/users.validation";
import { workoutItemSchema, workoutPlanSchema } from "../src/modules/workoutPlans/workoutPlans.validation";
import { exerciseLogSchema } from "../src/modules/workoutSessions/workoutSessions.validation";
import { paginationQuery } from "../src/utils/validators/commonSchemas";

// Gioi han cua kieu integer trong PostgreSQL.
const max = 2147483647;
const exerciseId = "11111111-1111-4111-8111-111111111111";
const item = (field: string) => (value: number) => workoutItemSchema.safeParse({ exerciseId, [field]: value });
const log = (field: string) => (value: number) =>
  exerciseLogSchema.safeParse({ exerciseId, actualReps: 1, [field]: value });

test.each([
  ...["dayNumber", "sortOrder", "sets", "reps", "durationSeconds", "restSeconds"].map(
    (field) => ["plan item " + field, item(field)] as const,
  ),
  ...["setNumber", "actualReps", "durationSeconds"].map((field) => ["set " + field, log(field)] as const),
  [
    "schedule dayNumber",
    (dayNumber: number) => workoutPlanSchema.safeParse({ title: "Plan", schedule: [{ weekday: 1, dayNumber }] }),
  ] as const,
  ...[
    paginationQuery,
    usersQuerySchema,
    exerciseQuerySchema,
    notificationQuerySchema,
    auditQuerySchema,
    deliveryQuerySchema,
  ].map((schema, index) => ["page " + index, (page: number) => schema.safeParse({ page })] as const),
])("%s accepts the largest PostgreSQL integer and rejects anything above it", (_name, parse) => {
  expect(parse(max).success).toBe(true);
  expect(parse(max + 1).success).toBe(false);
});
