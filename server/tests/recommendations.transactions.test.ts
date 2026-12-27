import { db } from "../src/db/database";
import { pool } from "../src/db/pool";
import { mockClient, selectResult } from "./database.fixtures";
import * as rules from "../src/modules/recommendations/recommendation.rules";
import * as rec from "../src/modules/recommendations/recommendations.service";
import * as adaptive from "../src/modules/recommendations/adaptive-session.service";
import * as plans from "../src/modules/workoutPlans/workoutPlans.service";

const plan = {
  title: "Day",
  visibility: "private" as const,
  schedule: [{ weekday: 1, dayNumber: 1 }],
  items: [{ exerciseId: "exercise", dayNumber: 1, sortOrder: 1, sets: 2, reps: 8, restSeconds: 60 }],
};
const query = jest.fn();
const client = mockClient(query);
beforeEach(() => {
  query.mockReset().mockResolvedValue(selectResult([]));
  jest.spyOn(pool, "connect").mockImplementation(async () => client);
  jest.spyOn(db, "query").mockRejectedValue(new Error("Unexpected query outside transaction"));
});
afterEach(() => {
  jest.restoreAllMocks();
});
function preparePlan() {
  jest.spyOn(rules, "generatePlan").mockReturnValue({ plan, selections: [], exclusions: [] });
  const create = jest.spyOn(plans, "createInTransaction");
  const run = { decision: "pending", rule_version: rules.ruleVersion, result: { plan } };
  // BEGIN, locked run, owner lock, profile, candidates, template, plan insert, active exercise
  for (const rows of [
    [],
    [run],
    [],
    [{ daysPerWeek: 2 }],
    [],
    [{ id: "template" }],
    [{ id: "plan" }],
    [{ id: "exercise" }],
  ]) {
    query.mockResolvedValueOnce(selectResult(rows));
  }
  return create;
}
test("accept creates and re-reads the plan on the same client before committing the decision", async () => {
  const create = preparePlan();
  query
    .mockResolvedValueOnce(selectResult([]))
    .mockResolvedValueOnce(selectResult([{ id: "plan" }]))
    .mockResolvedValueOnce(selectResult([]));
  await expect(rec.accept("user", "run")).resolves.toEqual({ planId: "plan" });
  expect(create).toHaveBeenCalledWith(client, "user", plan);
  expect(query).toHaveBeenNthCalledWith(1, "BEGIN");
  expect(query).toHaveBeenNthCalledWith(
    9,
    expect.stringContaining("INSERT INTO workout_plan_items"),
    expect.any(Array),
  );
  expect(query).toHaveBeenNthCalledWith(11, expect.stringContaining("FROM workout_plan_items"), ["plan"]);
  expect(query).toHaveBeenNthCalledWith(
    12,
    expect.stringContaining("UPDATE recommendation_runs SET decision='accepted'"),
    ["run", "plan"],
  );
  expect(query).toHaveBeenLastCalledWith("COMMIT");
  expect(pool.connect).toHaveBeenCalledTimes(1);
  expect(db.query).not.toHaveBeenCalled();
});
test("a failed item insert rolls back plan creation without changing the recommendation", async () => {
  const create = preparePlan();
  const failure = new Error("item insert failed");
  query.mockRejectedValueOnce(failure);
  await expect(rec.accept("user", "run")).rejects.toBe(failure);
  expect(create).toHaveBeenCalledWith(client, "user", plan);
  expect(query).toHaveBeenNthCalledWith(
    9,
    expect.stringContaining("INSERT INTO workout_plan_items"),
    expect.any(Array),
  );
  expect(query.mock.calls.some(([sql]) => sql.includes("UPDATE recommendation_runs"))).toBe(false);
  expect(query).not.toHaveBeenCalledWith("COMMIT");
  expect(query).toHaveBeenLastCalledWith("ROLLBACK");
  expect(pool.connect).toHaveBeenCalledTimes(1);
  expect(db.query).not.toHaveBeenCalled();
});
test("feedback locks the session and writes preference on one client", async () => {
  query
    .mockResolvedValueOnce(selectResult([]))
    .mockResolvedValueOnce(selectResult([{ completed_at: "today" }]))
    .mockResolvedValueOnce(selectResult([{ exercise_id: "exercise", sets: 1 }]));
  await adaptive.feedback("user", "session", "exercise", { difficulty: "easy", preference: "liked" });
  expect(query).toHaveBeenNthCalledWith(2, expect.stringContaining("FOR UPDATE"), ["session", "user"]);
  expect(query).toHaveBeenNthCalledWith(5, expect.stringContaining("INSERT INTO recommendation_feedback"), [
    "user",
    "session",
    "exercise",
    "easy",
    "liked",
  ]);
  expect(query).toHaveBeenNthCalledWith(6, expect.stringContaining("INSERT INTO user_exercise_preferences"), [
    "user",
    "exercise",
    "liked",
  ]);
  expect(query).toHaveBeenLastCalledWith("COMMIT");
  expect(db.query).not.toHaveBeenCalled();
});

test("accepting a suggestion rechecks history and saves snapshot and decision in one transaction", async () => {
  const slot = { id: "slot", exercise_id: "exercise", reps: 8 };
  const session = { planned_snapshot: [slot] };
  const history = [{ reps: [8], weights: [10], rating: null }];
  const target = { reps: 9, target_weight_kg: 10 };
  const run = {
    decision: "pending",
    rule_version: rules.ruleVersion,
    input: { id: "session", exercise: "exercise", slot },
    result: { ...rules.progressionAdvice(history, null), target },
  };
  for (const rows of [[], [run], [session], [], history, [session], []])
    query.mockResolvedValueOnce(selectResult(rows));
  const snapshot = [{ ...slot, ...target }];
  await expect(adaptive.accept("user", "session", "run", "exercise")).resolves.toEqual({
    applied: true,
    planned_exercises: snapshot,
  });
  expect(query).toHaveBeenNthCalledWith(8, expect.stringContaining("UPDATE workout_sessions"), [
    "session",
    JSON.stringify(snapshot),
  ]);
  expect(query).toHaveBeenNthCalledWith(9, expect.stringContaining("UPDATE recommendation_runs"), ["run"]);
  expect(query).toHaveBeenLastCalledWith("COMMIT");
  expect(pool.connect).toHaveBeenCalledTimes(1);
  expect(db.query).not.toHaveBeenCalled();
});
