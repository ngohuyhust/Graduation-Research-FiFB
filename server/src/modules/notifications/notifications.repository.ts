import * as emitters from "../../socket/emitters";
import { logger } from "../../utils/logger";
import { db, type QueryExecutor } from "../../db/database";
import type { NotificationQuery } from "./notifications.validation";
export interface NotificationPayload {
  recipientId: string;
  actorId?: string | null;
  type: string;
  title: string;
  content?: string | null;
  actionUrl?: string;
  isImportant?: boolean;
  metadata?: Record<string, unknown>;
}

export async function createNotification(client: QueryExecutor | null, payload: NotificationPayload) {
  const runner = client || db;
  const result = await runner.query<Record<string, unknown>>(
    `INSERT INTO notifications (recipient_id, actor_id, type, title, content, action_url, is_important, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
    [
      payload.recipientId,
      payload.actorId || null,
      payload.type,
      payload.title,
      payload.content || null,
      payload.actionUrl || null,
      payload.isImportant || false,
      payload.metadata || {},
    ],
  );
  return result.rows[0];
}

// Goi sau khi transaction commit. Loi realtime khong lam hong thay doi da luu.
export async function publishNotification(notification: Record<string, unknown>) {
  const recipientId = String(notification.recipient_id);
  try {
    emitters.emitToUser(recipientId, "notification:new", notification);
    const unread = await db.query<{ total: number }>(
      "SELECT count(*)::int AS total FROM notifications WHERE recipient_id = $1 AND read_at IS NULL",
      [recipientId],
    );
    emitters.emitToUser(recipientId, "notification:count", unread.rows[0].total);
  } catch (error) {
    logger.error("Notification publish failed", { error });
  }
}

export async function listMine(userId: string, { page, limit }: NotificationQuery) {
  const offset = (page - 1) * limit;
  const count = await db.query<{ total: number }>(
    `SELECT count(*)::int AS total FROM notifications WHERE recipient_id = $1`,
    [userId],
  );
  const result = await db.query<Record<string, unknown>>(
    `SELECT * FROM notifications WHERE recipient_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
    [userId, limit, offset],
  );
  return { rows: result.rows, total: count.rows[0].total };
}

export async function markRead(userId: string, id: string) {
  const result = await db.query<Record<string, unknown>>(
    `UPDATE notifications SET read_at = COALESCE(read_at, now()) WHERE id = $1 AND recipient_id = $2 RETURNING *`,
    [id, userId],
  );
  const unread = await db.query<{ total: number }>(
    "SELECT count(*)::int AS total FROM notifications WHERE recipient_id = $1 AND read_at IS NULL",
    [userId],
  );
  emitters.emitToUser(userId, "notification:count", unread.rows[0].total);
  return result.rows[0] || null;
}

export async function markAllRead(userId: string) {
  await db.query<Record<string, unknown>>(
    `UPDATE notifications SET read_at = COALESCE(read_at, now()) WHERE recipient_id = $1 AND read_at IS NULL`,
    [userId],
  );
  emitters.emitToUser(userId, "notification:count", 0);
}
