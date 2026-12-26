import * as repository from "./audit.repository";
import type { AuditQuery } from "./audit.validation";
import { paginate } from "../../utils/responses";

export async function listAuditLogs(query: AuditQuery) {
  const result = await repository.listAuditLogs(query);
  return paginate({ items: result.rows, page: query.page, limit: query.limit, total: result.total });
}
