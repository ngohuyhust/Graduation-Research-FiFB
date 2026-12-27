import * as repository from "./notifications.repository";
import type { NotificationQuery } from "./notifications.validation";
import { paginate } from "../../utils/responses";

export async function listMine(userId: string, query: NotificationQuery) {
  const result = await repository.listMine(userId, query);
  return paginate({ items: result.rows, page: query.page, limit: query.limit, total: result.total });
}

export async function markRead(userId: string, id: string) {
  return { notification: await repository.markRead(userId, id) };
}

export async function markAllRead(userId: string) {
  await repository.markAllRead(userId);
}
