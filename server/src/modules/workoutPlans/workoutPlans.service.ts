import { db, type QueryExecutor } from "../../db/database";
import type { WorkoutItem, WorkoutPlanPayload, WorkoutPlanUpdate } from "./workoutPlans.validation";
type Pagination = { page: number; limit: number };
import * as repository from "./workoutPlans.repository";
import { AppError } from "../../utils/errors/AppError";
import codes = require("../../utils/errors/errorCodes");
import { paginate } from "../../utils/responses";
import * as exerciseRepository from "../exercises/exercises.repository";

function assertUniqueWorkoutOrder(items: WorkoutItem[] = []) {
  const seen = new Set();
  for (const item of items) {
    const key = `${item.dayNumber}:${item.sortOrder}`;
    if (seen.has(key))
      throw new AppError(codes.CONFLICT, "Workout plan item order must be unique per day", 409, {
        dayNumber: item.dayNumber,
        sortOrder: item.sortOrder,
      });
    seen.add(key);
  }
}

function assertScheduleDays(schedule: { dayNumber: number }[] = [], days: number[]) {
  if (schedule.some((entry) => !days.includes(entry.dayNumber)))
    throw new AppError(codes.BAD_REQUEST, "Scheduled days must contain at least one exercise", 400);
}

async function insertItems(client: QueryExecutor, planId: string, items: WorkoutItem[] = []) {
  for (const item of items) {
    if (!(await exerciseRepository.ensureActive(client, item.exerciseId)))
      throw new AppError(codes.BAD_REQUEST, "Exercise must be active", 400);
    await repository.insertItem(client, planId, item);
  }
}

export async function create(userId: string, payload: WorkoutPlanPayload) {
  const plan = await db.withTransaction((client) => createInTransaction(client, userId, payload));
  return { plan };
}

export async function createInTransaction(client: QueryExecutor, userId: string, payload: WorkoutPlanPayload) {
  assertUniqueWorkoutOrder(payload.items);
  assertScheduleDays(
    payload.schedule,
    payload.items.map((item) => item.dayNumber),
  );
  const created = await repository.createPlan(client, userId, payload);
  await insertItems(client, created.id, payload.items);
  return repository.getPlan(client, userId, created.id);
}

export async function detail(userId: string, id: string) {
  const plan = await repository.getPlan(db, userId, id);
  if (!plan) throw new AppError(codes.NOT_FOUND, "Workout plan not found", 404);
  return { plan };
}

export async function list(userId: string, filters: Pagination) {
  const result = await repository.list(userId, filters);
  return paginate({ items: result.rows, page: filters.page, limit: filters.limit, total: result.total });
}

export async function today(userId: string, weekday: number) {
  return repository.today(userId, weekday);
}

export async function update(userId: string, id: string, payload: WorkoutPlanUpdate) {
  const plan = await db.withTransaction(async (client) => {
    const updated = await repository.updatePlan(client, userId, id, payload);
    if (!updated) throw new AppError(codes.NOT_FOUND, "Workout plan not found", 404);
    if (payload.items) {
      assertUniqueWorkoutOrder(payload.items);
      await repository.deleteItems(client, id);
      await insertItems(client, id, payload.items);
    }
    const saved = await repository.getPlan(client, userId, id);
    assertScheduleDays(
      saved!.schedule || [],
      saved!.items.map((item) => Number(item.day_number)),
    );
    return saved;
  });
  return { plan };
}

export async function archive(userId: string, id: string) {
  const plan = await repository.archive(userId, id);
  if (!plan) throw new AppError(codes.NOT_FOUND, "Workout plan not found", 404);
  return { plan };
}
