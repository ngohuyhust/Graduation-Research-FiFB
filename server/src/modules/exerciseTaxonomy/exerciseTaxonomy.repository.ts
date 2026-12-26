import { db } from "../../db/database";
import type { TaxonomyKind } from "./exerciseTaxonomy.validation";

const tables = {
  bodyParts: "body_parts",
  equipments: "equipments",
  muscles: "muscles",
};

function resolveTable(kind: TaxonomyKind) {
  return tables[kind];
}

export async function list(kind: TaxonomyKind) {
  const table = resolveTable(kind);
  const result = await db.query<{ id: string; name: string }>(`SELECT * FROM ${table} ORDER BY name ASC`);
  return result.rows;
}

export async function change(kind: TaxonomyKind, id: string, name?: string) {
  const table = resolveTable(kind);
  const result =
    name === undefined
      ? await db.query(`DELETE FROM ${table} WHERE id=$1 RETURNING id,name`, [id])
      : await db.query(`UPDATE ${table} SET name=$2 WHERE id=$1 RETURNING id,name`, [id, name]);
  return result.rows[0];
}

export async function create(kind: TaxonomyKind, name: string) {
  const table = resolveTable(kind);
  const result = await db.query<{ id: string; name: string }>(
    `INSERT INTO ${table} (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING *`,
    [name],
  );
  return result.rows[0];
}
