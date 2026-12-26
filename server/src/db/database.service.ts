import { Injectable } from "@nestjs/common";
import type { PoolClient, QueryResult, QueryResultRow } from "pg";
import { db, type QueryExecutor } from "./database";

export type { QueryExecutor } from "./database";

@Injectable()
export class DatabaseService implements QueryExecutor {
  query<Row extends QueryResultRow>(text: string, params: unknown[] = []): Promise<QueryResult<Row>> {
    return db.query(text, params);
  }

  withTransaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
    return db.withTransaction(callback);
  }
}
