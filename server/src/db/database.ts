import type { QueryResult, QueryResultRow } from "pg";
import * as pool from "./pool";

export interface QueryExecutor {
  query<Row extends QueryResultRow>(text: string, params?: unknown[]): Promise<QueryResult<Row>>;
}

export const db = {
  query: pool.query,
  withTransaction: pool.withTransaction,
};
