jest.mock("pg", () => ({ Pool: jest.fn().mockImplementation(() => ({ connect: jest.fn(), query: jest.fn() })) }));
const request = require("supertest");
import express from "express";
import { mountRoutes } from "../src/routes";
import { errorHandler } from "../src/middlewares/errorHandler";
const { pool } = require("../src/db/pool");
const users = require("../src/modules/users/users.repository");
import { signAccessToken } from "../src/modules/auth/jwt.service";
const userId = "d44b9038-7685-40c5-bb65-c075584c83ac";
const id = "b18cfd54-c056-4c53-b5c0-4e7890f7521d";

describe("Express workout plans with real repository and transaction handling", () => {
  const app = express();
  app.use(express.json());
  mountRoutes(app);
  app.use(errorHandler);
  let client, actor, owned, active, queries;
  beforeEach(() => {
    queries = [];
    owned = true;
    active = true;
    actor = { id: userId, role: "user", status: "active", email_verified_at: "2026-01-01" };
    jest.spyOn(users, "findById").mockImplementation(async () => actor);
    let schedule = [];
    const query = jest.fn(async (sql, params) => {
      queries.push([sql, params]);
      if (/count\(\*\)/.test(sql)) return { rows: [{ total: 1 }] };
      if (/SELECT id FROM exercises/.test(sql)) return { rows: active ? [{}] : [] };
      if (/WHERE id = \$1 AND owner_id/.test(sql) && !owned) return { rows: [] };
      if (sql.startsWith("UPDATE workout_plans SET title") && params[6]) schedule = JSON.parse(params[6]);
      if (sql.startsWith("SELECT * FROM workout_plans WHERE id")) return { rows: [{ id, owner_id: userId, schedule }] };
      if (/workout_plan_items/.test(sql)) return { rows: [] };
      return { rows: [{ id, owner_id: userId, title: "Push" }] };
    });
    client = { query, release: jest.fn() };
    pool.connect.mockResolvedValue(client);
    pool.query.mockImplementation(query);
  });
  afterEach(() => jest.restoreAllMocks());
  const auth = (actor) => `Bearer ${signAccessToken(actor)}`;
  test("create parses defaults, enforces active exercises and commits items with plan", async () => {
    const response = await request(app)
      .post("/api/v1/workout-plans")
      .set("Authorization", auth(actor))
      .send({ title: " Push ", items: [{ exerciseId: id, restSeconds: 0 }] })
      .expect(201);
    expect(response.body).toMatchObject({
      success: true,
      message: "Workout plan created",
      data: { plan: { id, items: [] } },
    });
    expect(queries[0][0]).toBe("BEGIN");
    expect(queries.at(-1)[0]).toBe("COMMIT");
    expect(queries.find(([sql]) => sql.startsWith("INSERT INTO workout_plans"))[1]).toEqual([
      userId,
      "Push",
      null,
      "private",
      "[]",
    ]);
    expect(queries.find(([sql]) => sql.startsWith("INSERT INTO workout_plan_items"))[1]).toEqual([
      id,
      id,
      1,
      1,
      null,
      null,
      null,
      0,
      null,
    ]);
    expect(client.release).toHaveBeenCalledTimes(1);
  });
  test.each(["inactive", "duplicate"])("%s exercise items roll back the whole transaction", async (state) => {
    active = state !== "inactive";
    const item = { exerciseId: id, dayNumber: 1, sortOrder: 1 };
    await request(app)
      .post("/api/v1/workout-plans")
      .set("Authorization", auth(actor))
      .send({ title: "Push", items: state === "duplicate" ? [item, item] : [item] })
      .expect(state === "duplicate" ? 409 : 400);
    expect(queries.at(-1)[0]).toBe("ROLLBACK");
    expect(queries.some(([sql]) => sql === "COMMIT")).toBe(false);
    expect(client.release).toHaveBeenCalledTimes(1);
  });
  test.each(["/api", "/api/v1"])("%s returns the owner's plan with its exercise items", async (prefix) => {
    const plan = { id, owner_id: userId, title: "Push", schedule: [{ weekday: 1, dayNumber: 1 }] };
    const item = {
      id: "6ce85d13-eec0-4aa3-9b8f-905fa1fcd8fb",
      workout_plan_id: id,
      exercise_name: "Push up",
      exercise_status: "active",
      day_number: 1,
      sort_order: 1,
    };
    pool.query.mockResolvedValueOnce({ rows: [plan] }).mockResolvedValueOnce({ rows: [item] });

    const response = await request(app)
      .get(`${prefix}/workout-plans/${id}`)
      .set("Authorization", auth(actor))
      .expect(200);

    expect(response.body).toEqual({ success: true, data: { plan: { ...plan, items: [item] } }, message: "OK" });
    expect(pool.query).toHaveBeenNthCalledWith(1, expect.stringContaining("WHERE id = $1 AND owner_id = $2"), [
      id,
      userId,
    ]);
    expect(pool.query).toHaveBeenNthCalledWith(2, expect.stringContaining("WHERE i.workout_plan_id = $1"), [id]);
  });
  test("list is scoped to owner and archive retains 200 response", async () => {
    await request(app).get("/api/v1/workout-plans?page=2&limit=5").set("Authorization", auth(actor)).expect(200);
    expect(queries.at(-1)[1]).toEqual([userId, 5, 5]);
    const response = await request(app)
      .delete(`/api/v1/workout-plans/${id}`)
      .set("Authorization", auth(actor))
      .expect(200);
    expect(response.body.message).toBe("Workout plan archived");
    expect(queries.at(-1)[1]).toEqual([id, userId]);
  });
  test("updating items uses one transaction and allows clearing all items", async () => {
    await request(app)
      .patch(`/api/v1/workout-plans/${id}`)
      .set("Authorization", auth(actor))
      .send({ items: [] })
      .expect(200);
    expect(queries.some(([sql]) => sql.startsWith("DELETE FROM workout_plan_items"))).toBe(true);
    expect(queries.at(-1)[0]).toBe("COMMIT");
  });
  test("clearing items rolls back the plan and schedule when a scheduled day becomes empty", async () => {
    const schedule = [{ weekday: 1, dayNumber: 1 }];
    const response = await request(app)
      .patch(`/api/v1/workout-plans/${id}`)
      .set("Authorization", auth(actor))
      .send({ items: [], schedule })
      .expect(400);
    expect(response.body.error.message).toBe("Scheduled days must contain at least one exercise");
    expect(queries[0][0]).toBe("BEGIN");
    expect(queries[1][1][6]).toBe(JSON.stringify(schedule));
    expect(queries[2][0]).toContain("DELETE FROM workout_plan_items");
    expect(queries.at(-1)[0]).toBe("ROLLBACK");
    expect(queries.some(([sql]) => sql === "COMMIT")).toBe(false);
    expect(pool.query).not.toHaveBeenCalled();
    expect(client.release).toHaveBeenCalledTimes(1);
  });
  test.each(["get", "patch", "delete"])("%s rejects a plan owned by another user", async (method) => {
    owned = false;
    await request(app)
      [method](`/api/v1/workout-plans/${id}`)
      .set("Authorization", auth(actor))
      .send(method === "patch" ? { title: "Changed" } : undefined)
      .expect(404);
    if (method === "patch") expect(queries.at(-1)[0]).toBe("ROLLBACK");
  });
  test("guards and validation run before business queries; admin remains allowed", async () => {
    await request(app).get("/api/v1/workout-plans").expect(401);
    actor.status = "locked";
    await request(app).get("/api/v1/workout-plans").set("Authorization", auth(actor)).expect(403);
    actor.status = "active";
    actor.email_verified_at = null;
    await request(app).get("/api/v1/workout-plans").set("Authorization", auth(actor)).expect(403);
    actor.email_verified_at = "2026-01-01";
    actor.role = "admin";
    await request(app).get("/api/v1/workout-plans/bad").set("Authorization", auth(actor)).expect(400);
    expect(queries).toEqual([]);
    await request(app).get("/api/v1/workout-plans").set("Authorization", auth(actor)).expect(200);
  });

  test.each([
    [{ weekday: 0, dayNumber: 1 }],
    [{ weekday: 8, dayNumber: 1 }],
    [{ weekday: 1, dayNumber: 0 }],
    [
      { weekday: 1, dayNumber: 1 },
      { weekday: 1, dayNumber: 2 },
    ],
  ])("rejects invalid schedule %j before writes", async (...entries) => {
    await request(app)
      .post("/api/v1/workout-plans")
      .set("Authorization", auth(actor))
      .send({ title: "Plan", schedule: entries })
      .expect(400);
    expect(queries).toEqual([]);
  });

  test("rejects scheduling a day without exercises and rolls back", async () => {
    await request(app)
      .post("/api/v1/workout-plans")
      .set("Authorization", auth(actor))
      .send({ title: "Plan", items: [], schedule: [{ weekday: 1, dayNumber: 2 }] })
      .expect(400);
    expect(queries.at(-1)[0]).toBe("ROLLBACK");
    expect(queries.some(([sql]) => sql.startsWith("INSERT"))).toBe(false);
  });

  test("today requires a valid local weekday and queries only active owned plans", async () => {
    await request(app).get("/api/v1/workout-plans/today?weekday=1").expect(401);
    await request(app).get("/api/v1/workout-plans/today").set("Authorization", auth(actor)).expect(400);
    await request(app).get("/api/v1/workout-plans/today?weekday=8").set("Authorization", auth(actor)).expect(400);
    expect(queries).toEqual([]);
    await request(app).get("/api/v1/workout-plans/today?weekday=7").set("Authorization", auth(actor)).expect(200);
    expect(queries.at(-1)[1]).toEqual([userId, 7]);
    expect(queries.at(-1)[0]).toContain("p.owner_id = $1 AND p.status = 'active'");
  });
});

export {};
