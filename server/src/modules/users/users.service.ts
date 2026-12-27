import { db } from "../../db/database";
import * as usersRepository from "./users.repository";
import { publicUser } from "./users.presenter";
import type { UserRow } from "./users.types";
import type { UpdateProfile, UsersQuery, UserStatus } from "./users.validation";
import type { Actor } from "../../middlewares/auth";
import { AppError } from "../../utils/errors/AppError";
import codes = require("../../utils/errors/errorCodes");
import { paginate } from "../../utils/responses";
import * as auditRepository from "../audit/audit.repository";
import * as notificationsRepository from "../notifications/notifications.repository";

export async function getOwnProfile(user: UserRow) {
  return { user: publicUser(user) };
}

export async function updateOwnProfile(userId: string, payload: UpdateProfile) {
  const user = await usersRepository.updateProfile(userId, payload);
  if (!user) throw new AppError(codes.NOT_FOUND, "User not found", 404);
  return { user: publicUser(user) };
}

export async function listUsers(query: UsersQuery) {
  const result = await usersRepository.listUsers(query);
  return paginate({
    items: result.rows.map(publicUser),
    page: query.page,
    limit: query.limit,
    total: result.total,
  });
}

export async function getUserById(id: string) {
  const user = await usersRepository.findById(id);
  if (!user) throw new AppError(codes.NOT_FOUND, "User not found", 404);
  return { user: publicUser(user) };
}

export async function updateUserStatus(
  actor: Actor,
  targetUserId: string,
  status: UserStatus,
  requestMeta: { ipAddress?: string; userAgent?: string } = {},
) {
  const { user, notification } = await db.withTransaction(async (client) => {
    const updated = await usersRepository.setStatus(client, targetUserId, status);
    if (!updated.user) throw new AppError(codes.NOT_FOUND, "User not found", 404);
    await auditRepository.createAudit(client, {
      actorId: actor.userId,
      action: `user.${status}`,
      entityType: "app_user",
      entityId: targetUserId,
      oldValues: updated.oldUser,
      newValues: updated.user,
      ipAddress: requestMeta.ipAddress,
      userAgent: requestMeta.userAgent,
    });
    const notification = await notificationsRepository.createNotification(client, {
      recipientId: targetUserId,
      actorId: actor.userId,
      type: `account_${status}`,
      title: `Account ${status}`,
      isImportant: true,
      metadata: { userId: targetUserId },
    });
    return { user: updated.user, notification };
  });
  await notificationsRepository.publishNotification(notification);
  return { user: publicUser(user) };
}
