import { db, type QueryExecutor } from "../../db/database";
import { exerciseLibrarySelect, camelExercise } from "../exercises/exercises.repository";
import type { ExerciseRow } from "../exercises/exercises.types";

type Pagination = { page: number; limit: number };

function pageOffset({ page, limit }: Pagination) {
  return (page - 1) * limit;
}

export async function contains(userId: string, exerciseId: string) {
  const result = await db.query("SELECT 1 FROM favorite_exercises WHERE user_id = $1 AND exercise_id = $2", [
    userId,
    exerciseId,
  ]);
  return result.rows.length > 0;
}

export async function add(client: QueryExecutor, userId: string, exerciseId: string) {
  const result = await client.query<{ user_id: string; exercise_id: string }>(
    `INSERT INTO favorite_exercises (user_id, exercise_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, exercise_id) DO UPDATE SET user_id = EXCLUDED.user_id
       RETURNING *`,
    [userId, exerciseId],
  );
  return result.rows[0] || null;
}

export async function remove(userId: string, exerciseId: string) {
  await db.query("DELETE FROM favorite_exercises WHERE user_id = $1 AND exercise_id = $2", [userId, exerciseId]);
}

export async function list(userId: string, filters: Pagination) {
  const count = await db.query<{ total: number }>(
    `SELECT count(*)::int AS total
       FROM favorite_exercises f
       JOIN exercises e ON e.id = f.exercise_id
       WHERE f.user_id = $1 AND e.status = 'active'`,
    [userId],
  );
  const result = await db.query<ExerciseRow>(
    `SELECT ${exerciseLibrarySelect("e")}
       FROM favorite_exercises f
       JOIN exercises e ON e.id = f.exercise_id
       WHERE f.user_id = $1 AND e.status = 'active'
       ORDER BY f.created_at DESC, e.id ASC LIMIT $2 OFFSET $3`,
    [userId, filters.limit, pageOffset(filters)],
  );
  return { rows: result.rows.map(camelExercise), total: count.rows[0].total };
}
