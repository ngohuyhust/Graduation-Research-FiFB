import { Client } from "pg";

export function mockClient(query = jest.fn()) {
  return Object.assign(new Client(), { query, release: jest.fn() });
}

export function selectResult(rows: object[]) {
  return { rows, command: "SELECT", rowCount: rows.length, oid: 0, fields: [] };
}
