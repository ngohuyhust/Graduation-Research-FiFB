import express from "express";
import request from "supertest";
import { db } from "../src/db/database";
import { errorHandler } from "../src/middlewares/errorHandler";
import * as jwtService from "../src/modules/auth/jwt.service";
import { exercisesRoutes } from "../src/modules/exercises/exercises.routes";
import { mockClient, selectResult } from "./database.fixtures";
import { addTaxonomyFilter } from "../src/modules/exercises/exercises.repository";

describe("exercise taxonomy query scope", () => {
  test.each(["target", "secondary"])("keeps the %s muscle role inside its EXISTS subquery", (role) => {
    const values: unknown[] = [];
    const clauses: string[] = [];
    addTaxonomyFilter(
      values,
      clauses,
      { page: 1, limit: 20, targetMuscle: "lats" },
      "exercise_muscles",
      { table: "muscles", fk: "muscle_id" },
      "targetMuscle",
      role,
    );
    expect(clauses).toEqual([
      `EXISTS (SELECT 1 FROM exercise_muscles x JOIN muscles n ON n.id = x.muscle_id WHERE x.exercise_id = e.id AND n.name ILIKE $1 AND x.muscle_role = '${role}')`,
    ]);
    expect(values).toEqual(["%lats%"]);
  });
});

describe("exercise publication", () => {
  const app = express();
  app.use(express.json());
  app.use("/api/v1/exercises", exercisesRoutes);
  app.use(errorHandler);
  const id = "6ce85d13-eec0-4aa3-9b8f-905fa1fcd8fb";
  afterEach(() => jest.restoreAllMocks());

  test("trainer cannot publish directly even when requesting active status", async () => {
    const trainer = { id, role: "trainer", status: "active", email_verified_at: "2026-01-01" };
    jest.spyOn(db, "query").mockResolvedValueOnce(selectResult([trainer]));
    const insert = jest.fn().mockResolvedValueOnce(selectResult([{ id, status: "pending" }]));
    jest.spyOn(db, "withTransaction").mockImplementation((run) => run(mockClient(insert)));
    const response = await request(app)
      .post("/api/v1/exercises")
      .set("Authorization", "Bearer " + jwtService.signAccessToken(trainer))
      .send({ name: "Push up", status: "active" })
      .expect(201);
    expect(insert.mock.calls[0][0]).toContain("INSERT INTO exercises");
    expect(insert.mock.calls[0][1][1]).toBe("trainer_submission");
    expect(insert.mock.calls[0][1][5]).toBe("pending");
    expect(response.body.data.exercise.status).toBe("pending");
  });

  test.each(["guest", "user"])("%s sees only active exercises in lists and details", async (role) => {
    const query = jest
      .spyOn(db, "query")
      .mockResolvedValueOnce(selectResult([{ total: 0 }]))
      .mockResolvedValue(selectResult([]));
    const api = request.agent(app);
    if (role === "user")
      api.set("Authorization", "Bearer " + jwtService.signAccessToken({ id, role, status: "active" }));
    const list = await api.get("/api/v1/exercises?status=pending").expect(200);
    expect(list.body.data.items).toEqual([]);
    await api.get("/api/v1/exercises/" + id).expect(404);
    expect(query).toHaveBeenCalledTimes(3);
    for (const [sql] of query.mock.calls) expect(sql).toContain("e.status = 'active'");
    expect(query.mock.calls[2][1]).toEqual([id]);
  });
});
