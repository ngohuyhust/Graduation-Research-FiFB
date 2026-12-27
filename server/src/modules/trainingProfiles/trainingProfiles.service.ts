import type { QueryResultRow } from "pg";
import { db, type QueryExecutor } from "../../db/database";
import { AppError } from "../../utils/errors/AppError";
import codes = require("../../utils/errors/errorCodes");
import type { TrainingProfile } from "./trainingProfiles.validation";

export async function get(userId: string, client: QueryExecutor = db): Promise<QueryResultRow | null> {
  const result = await client.query(
    `SELECT goal, experience_level AS "experienceLevel",
      days_per_week AS "daysPerWeek", session_minutes AS "sessionMinutes", location, limitations,
      completed_at AS "completedAt", updated_at AS "updatedAt",
      ARRAY(SELECT equipment_id FROM user_available_equipments WHERE user_id = p.user_id ORDER BY equipment_id) AS "equipmentIds",
      ARRAY(SELECT muscle_id FROM user_priority_muscles WHERE user_id = p.user_id ORDER BY muscle_id) AS "priorityMuscleIds",
      ARRAY(SELECT exercise_id FROM user_exercise_preferences WHERE user_id = p.user_id AND preference = 'disliked' ORDER BY exercise_id) AS "dislikedExerciseIds"
      FROM user_training_profiles p WHERE user_id = $1`,
    [userId],
  );
  return result.rows[0] ?? null;
}

export async function save(userId: string, profile: TrainingProfile) {
  return db.withTransaction(async (client) => {
    // Serialize full replacements, including the first save for this account.
    await client.query("SELECT id FROM app_users WHERE id = $1 FOR UPDATE", [userId]);
    for (const [table, ids] of [
      ["equipments", profile.equipmentIds],
      ["muscles", profile.priorityMuscleIds],
      ["exercises", profile.dislikedExerciseIds],
    ] as const) {
      const result = await client.query(
        `SELECT id FROM ${table} WHERE id = ANY($1::uuid[])${table === "exercises" ? " AND (status = 'active' OR id IN (SELECT exercise_id FROM user_exercise_preferences WHERE user_id = $2 AND preference = 'disliked'))" : ""} FOR KEY SHARE`,
        table === "exercises" ? [ids, userId] : [ids],
      );
      if (result.rows.length !== ids.length)
        throw new AppError(codes.VALIDATION_ERROR, `Invalid ${table} selection`, 400);
    }
    await client.query(
      `INSERT INTO user_training_profiles
        (user_id, goal, experience_level, days_per_week, session_minutes, location, limitations)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (user_id) DO UPDATE SET goal = EXCLUDED.goal, experience_level = EXCLUDED.experience_level,
        days_per_week = EXCLUDED.days_per_week, session_minutes = EXCLUDED.session_minutes,
        location = EXCLUDED.location, limitations = EXCLUDED.limitations, updated_at = now()`,
      [
        userId,
        profile.goal,
        profile.experienceLevel,
        profile.daysPerWeek,
        profile.sessionMinutes,
        profile.location,
        profile.limitations,
      ],
    );
    for (const [table, column, ids] of [
      ["user_available_equipments", "equipment_id", profile.equipmentIds],
      ["user_priority_muscles", "muscle_id", profile.priorityMuscleIds],
    ] as const) {
      await client.query(`DELETE FROM ${table} WHERE user_id = $1`, [userId]);
      await client.query(`INSERT INTO ${table} (user_id, ${column}) SELECT $1, unnest($2::uuid[])`, [userId, ids]);
    }
    await client.query("DELETE FROM user_exercise_preferences WHERE user_id = $1 AND preference = 'disliked'", [
      userId,
    ]);
    await client.query(
      `INSERT INTO user_exercise_preferences (user_id, exercise_id, preference)
        SELECT $1, unnest($2::uuid[]), 'disliked'
        ON CONFLICT (user_id, exercise_id) DO UPDATE SET preference = 'disliked'`,
      [userId, profile.dislikedExerciseIds],
    );
    return get(userId, client);
  });
}
