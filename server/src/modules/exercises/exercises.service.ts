import type { PoolClient } from "pg";
import type { Actor } from "../../middlewares/auth";
import type { ExercisePayload, ExerciseUpdate, ExerciseQuery, ReviewDecision } from "./exercises.validation";
import * as repository from "./exercises.repository";

import { db } from "../../db/database";
import { AppError } from "../../utils/errors/AppError";
import codes = require("../../utils/errors/errorCodes");
import { paginate } from "../../utils/responses";
import * as auditRepository from "../audit/audit.repository";
import * as notificationsRepository from "../notifications/notifications.repository";
import * as cache from "../../utils/cache";

function hasMappingPayload(payload: ExerciseUpdate) {
  return (["bodyPartIds", "equipmentIds", "targetMuscleIds", "secondaryMuscleIds"] as const).some((key) =>
    Array.isArray(payload[key]),
  );
}

async function saveMappings(client: PoolClient, id: string, payload: ExerciseUpdate) {
  try {
    await repository.replaceMappings(client, id, payload);
  } catch (error) {
    // Khoa ngoai: ID phan loai khong ton tai.
    if (error && typeof error === "object" && "code" in error && error.code === "23503")
      throw new AppError(codes.VALIDATION_ERROR, "Invalid taxonomy selection", 400);
    throw error;
  }
}

export async function listExercises(filters: ExerciseQuery, admin = false) {
  const result = await repository.list(filters, admin);
  return paginate({ items: result.rows, page: filters.page, limit: filters.limit, total: result.total });
}

export async function getActiveExercise(id: string) {
  const exercise = await repository.findActiveById(id);
  if (!exercise) throw new AppError(codes.NOT_FOUND, "Exercise not found", 404);
  return { exercise };
}

export async function createExercise(actor: Actor, payload: ExercisePayload, source: string) {
  const exercise = await db.withTransaction(async (client: PoolClient) => {
    const created = await repository.create(client, actor, payload, source);
    await saveMappings(client, created.id, payload);
    return created;
  });
  await cache.invalidateByPrefix("exercises:");
  return { exercise };
}

export async function updateExercise(actor: Actor, id: string, payload: ExerciseUpdate) {
  const exercise = await db.withTransaction(async (client: PoolClient) => {
    const oldExercise = await repository.findById(client, id);
    if (!oldExercise) throw new AppError(codes.NOT_FOUND, "Exercise not found", 404);
    const updated = await repository.update(client, id, payload);
    if (hasMappingPayload(payload)) await saveMappings(client, id, payload);
    await auditRepository.createAudit(client, {
      actorId: actor.userId,
      action: "exercise.update",
      entityType: "exercise",
      entityId: id,
      oldValues: oldExercise,
      newValues: updated,
    });
    return updated;
  });
  await cache.invalidateByPrefix("exercises:");
  return { exercise };
}

export async function reviewExercise(
  actor: Actor,
  id: string,
  decision: ReviewDecision,
  requestMeta: { ipAddress?: string; userAgent?: string } = {},
) {
  const { exercise, notification } = await db.withTransaction(async (client: PoolClient) => {
    const oldExercise = await repository.findById(client, id);
    if (!oldExercise) throw new AppError(codes.NOT_FOUND, "Exercise not found", 404);
    if (!["pending", "rejected"].includes(oldExercise.status)) {
      throw new AppError(codes.CONFLICT, "Only pending or rejected exercises can be reviewed", 409);
    }
    const status = decision.status === "approved" ? "active" : "rejected";
    const updated = await repository.setReviewStatus(client, id, actor, status, decision.rejectionReason);
    const notification = oldExercise.created_by
      ? await notificationsRepository.createNotification(client, {
          recipientId: oldExercise.created_by,
          actorId: actor.userId,
          type: `exercise_${status}`,
          title: `Exercise ${status}`,
          content: decision.rejectionReason || null,
          isImportant: true,
          metadata: { exerciseId: id },
        })
      : null;
    await auditRepository.createAudit(client, {
      actorId: actor.userId,
      action: `exercise.${status}`,
      entityType: "exercise",
      entityId: id,
      oldValues: oldExercise,
      newValues: updated,
      ipAddress: requestMeta.ipAddress,
      userAgent: requestMeta.userAgent,
    });
    return { exercise: updated, notification };
  });
  if (notification) await notificationsRepository.publishNotification(notification);
  await cache.invalidateByPrefix("exercises:");
  return { exercise };
}

export async function deactivateExercise(actor: Actor, id: string) {
  return updateExercise(actor, id, { status: "inactive" });
}
