import { db, type QueryExecutor } from "../../db/database";
import { AppError } from "../../utils/errors/AppError";
import codes = require("../../utils/errors/errorCodes");
import { isDeepStrictEqual } from "node:util";
import * as auditRepository from "../audit/audit.repository";
import type { RequestMeta } from "../auth/auth.types";
import * as trainingProfilesService from "../trainingProfiles/trainingProfiles.service";
import * as workoutPlansService from "../workoutPlans/workoutPlans.service";
import { generatePlan, ruleVersion, type Candidate, type Profile, type Template } from "./recommendation.rules";

export async function listTemplates() {
  const { rows: items } = await db.query(
    `SELECT id, title, days_per_week AS "daysPerWeek", schedule, slots, approved,
              reviewed_by AS "reviewedBy", updated_at AS "updatedAt"
       FROM recommendation_templates ORDER BY days_per_week`,
  );
  return { ruleVersion, items };
}

export async function reviewTemplate(id: string, approved: boolean, actorId: string, meta: RequestMeta) {
  return db.withTransaction(async (client) => {
    const columns = 'id, approved, reviewed_by AS "reviewedBy", updated_at AS "updatedAt"';
    const previous = (
      await client.query(`SELECT ${columns} FROM recommendation_templates WHERE id=$1 FOR UPDATE`, [id])
    ).rows[0];
    if (!previous) throw new AppError(codes.NOT_FOUND, "Recommendation template not found", 404);
    if (previous.approved === approved && previous.reviewedBy !== null) return { template: previous };
    const template = (
      await client.query(
        `UPDATE recommendation_templates SET approved=$2, reviewed_by=$3, updated_at=now()
         WHERE id=$1 RETURNING ${columns}`,
        [id, approved, actorId],
      )
    ).rows[0];
    await auditRepository.createAudit(client, {
      actorId,
      action: "recommendation_template.review",
      entityType: "recommendation_template",
      entityId: id,
      oldValues: previous,
      newValues: template,
      ...meta,
    });
    return { template };
  });
}

export async function inputs(client: QueryExecutor, user: string) {
  // Profile saves lock the same owner before replacing taxonomy and preference rows.
  await client.query("SELECT id FROM app_users WHERE id=$1 FOR SHARE", [user]);
  const profile = (await trainingProfilesService.get(user, client)) as Profile | null;
  const candidates = (
    await client.query<Candidate>(
      `
      SELECT e.id,e.name,c.movement_pattern AS pattern,c.difficulty,c.exercise_type AS type,
        c.beginner_friendly AS "beginnerFriendly",c.estimated_minutes AS minutes,c.replacement_group AS "group",
        EXISTS(SELECT FROM exercise_equipments WHERE exercise_id=e.id) AS "equipmentKnown",
        ARRAY(SELECT eq.id FROM exercise_equipments x JOIN equipments eq ON eq.id=x.equipment_id
          WHERE x.exercise_id=e.id AND lower(eq.name) NOT IN ('body weight','bodyweight','body only') ORDER BY eq.id) AS "equipmentIds",
        ARRAY(SELECT muscle_id FROM exercise_muscles WHERE exercise_id=e.id AND muscle_role='target' ORDER BY muscle_id) AS "targetIds",
        p.preference,(SELECT difficulty FROM recommendation_feedback WHERE user_id=$1 AND exercise_id=e.id
          ORDER BY updated_at DESC,session_id LIMIT 1) AS rating,
        EXISTS(SELECT FROM session_exercise_logs l JOIN workout_sessions s ON s.id=l.session_id
          WHERE l.exercise_id=e.id AND l.deleted_at IS NULL AND s.user_id=$1 AND s.completed_at >= now()-interval '7 days') AS recent
      FROM recommendation_exercises c JOIN exercises e ON e.id=c.exercise_id
      LEFT JOIN user_exercise_preferences p ON p.exercise_id=e.id AND p.user_id=$1
      WHERE c.review_status='approved' AND e.status='active' ORDER BY e.id FOR SHARE OF c,e`,
      [user],
    )
  ).rows;
  return { profile, candidates };
}

async function program(client: QueryExecutor, user: string) {
  const { profile, candidates } = await inputs(client, user);
  const template =
    (
      await client.query<Template>(
        "SELECT id,title,schedule,slots FROM recommendation_templates WHERE approved AND days_per_week=$1 FOR SHARE",
        [profile?.daysPerWeek],
      )
    ).rows[0] ?? null;
  const result =
    profile && template
      ? generatePlan(profile, template, candidates)
      : {
          problem: !profile
            ? "Complete your training profile first."
            : [2, 3, 4].includes(profile.daysPerWeek)
              ? "No approved template is available for this training schedule."
              : "Choose 2, 3 or 4 training days per week.",
        };
  return { input: { profile, candidates, template }, result };
}

export async function saveRun(client: QueryExecutor, user: string, kind: string, input: unknown, result: unknown) {
  return (
    await client.query<{ id: string }>(
      "INSERT INTO recommendation_runs(user_id,kind,rule_version,input,result) VALUES($1,$2,$3,$4,$5) RETURNING id",
      [user, kind, ruleVersion, JSON.stringify(input), JSON.stringify(result)],
    )
  ).rows[0].id;
}

export async function getRun(client: QueryExecutor, user: string, id: string, kind?: string) {
  const row = (
    await client.query(
      "SELECT * FROM recommendation_runs WHERE user_id=$1 AND id=$2 AND ($3::text IS NULL OR kind=$3) FOR UPDATE",
      [user, id, kind ?? null],
    )
  ).rows[0];
  if (!row) throw new AppError(codes.NOT_FOUND, "Recommendation not found", 404);
  return row;
}

export async function preview(user: string) {
  return db.withTransaction(async (client) => {
    const { input, result } = await program(client, user);
    const runId = await saveRun(client, user, "plan", input, result);
    return { runId, ...result };
  });
}

export async function dismiss(user: string, id: string) {
  return db.withTransaction(async (client) => {
    const run = await getRun(client, user, id);
    if (run.decision === "accepted") throw new AppError(codes.CONFLICT, "Recommendation already accepted", 409);
    await client.query("UPDATE recommendation_runs SET decision='dismissed' WHERE id=$1", [id]);
    return { decision: "dismissed" };
  });
}

export async function accept(user: string, id: string) {
  return db.withTransaction(async (client) => {
    const run = await getRun(client, user, id, "plan");
    if (run.decision === "accepted") return { planId: run.saved_plan_id };
    const { result } = await program(client, user);
    if (
      run.decision !== "pending" ||
      run.rule_version !== ruleVersion ||
      !("plan" in result) ||
      !result.plan ||
      !isDeepStrictEqual(result.plan, run.result.plan)
    )
      throw new AppError(codes.CONFLICT, "Refresh your recommendation before saving.", 409);
    const plan = await workoutPlansService.createInTransaction(client, user, result.plan);
    await client.query("UPDATE recommendation_runs SET decision='accepted',saved_plan_id=$2 WHERE id=$1", [
      id,
      plan!.id,
    ]);
    return { planId: plan!.id };
  });
}
