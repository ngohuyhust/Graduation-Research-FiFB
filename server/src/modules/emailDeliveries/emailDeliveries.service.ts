import * as repository from "./emailDeliveries.repository";
import type { DeliveryQuery } from "./emailDeliveries.validation";
import { paginate } from "../../utils/responses";

export async function list(query: DeliveryQuery) {
  const deliveries = repository.listDeliveries();
  const start = (query.page - 1) * query.limit;
  return paginate({
    items: deliveries.slice(start, start + query.limit),
    page: query.page,
    limit: query.limit,
    total: deliveries.length,
  });
}
