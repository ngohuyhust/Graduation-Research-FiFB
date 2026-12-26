import type { UserRow } from "../src/modules/users/users.types";
import request from "supertest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/modules/auth/jwt.service";
import * as users from "../src/modules/users/users.repository";
import * as rec from "../src/modules/recommendations/recommendations.service";
import * as adaptive from "../src/modules/recommendations/adaptive-session.service";

const user = "d44b9038-7685-40c5-bb65-c075584c83ac";
const id = "b18cfd54-c056-4c53-b5c0-4e7890f7521d";
const exercise = "6ce85d13-eec0-4aa3-9b8f-905fa1fcd8fb";
const runId = "c49a779c-11ec-4ee0-bffb-ab18e53fdadd";
const plans = "/api/v1/recommendations";
const session = "/api/v1/workout-sessions/" + id;
const path = session + "/exercises/" + exercise;
const actor = { id: user, role: "user", status: "active", email_verified_at: "2026-01-01" };
const auth = () => ({ Authorization: "Bearer " + signAccessToken(actor) });
let app: Awaited<ReturnType<typeof createApp>>;
beforeAll(async () => {
  app = await createApp();
});
beforeEach(() => {
  jest.spyOn(users, "findById").mockResolvedValue(actor as UserRow);
});
afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  await app.locals.nest.close();
});
const ok = (data: unknown) => ({ success: true, data, message: "OK" });

test("preview plan", async () => {
  const data = { runId, problem: "Complete your training profile first." };
  const preview = jest.spyOn(rec, "preview").mockResolvedValue(data);
  await request(app).post(plans).set(auth()).expect(201, ok(data));
  expect(preview).toHaveBeenCalledWith(user);
});
test("accept plan", async () => {
  const data = { planId: id };
  const accept = jest.spyOn(rec, "accept").mockResolvedValue(data);
  await request(app)
    .post(plans + "/" + runId + "/accept")
    .set(auth())
    .expect(201, ok(data));
  expect(accept).toHaveBeenCalledWith(user, runId);
});
test("dismiss recommendation", async () => {
  const data = { decision: "dismissed" };
  const dismiss = jest.spyOn(rec, "dismiss").mockResolvedValue(data);
  await request(app)
    .post(plans + "/" + runId + "/dismiss")
    .set(auth())
    .expect(201, ok(data));
  expect(dismiss).toHaveBeenCalledWith(user, runId);
});
test("preview substitution", async () => {
  const body = { slotId: id, expectedExerciseId: exercise, reason: "too_hard" };
  const data = { runId, replacement: { exercise_id: user } };
  const preview = jest.spyOn(adaptive, "substitution").mockImplementation(jest.fn().mockResolvedValue(data));
  await request(app)
    .post(session + "/substitutions")
    .set(auth())
    .send(body)
    .expect(201, ok(data));
  expect(preview).toHaveBeenCalledWith(user, id, body);
});
test("apply substitution", async () => {
  const data = { applied: true, planned_exercises: [] };
  const accept = jest.spyOn(adaptive, "accept").mockResolvedValue(data);
  await request(app)
    .post(session + "/substitutions/accept")
    .set(auth())
    .send({ runId })
    .expect(201, ok(data));
  expect(accept).toHaveBeenCalledWith(user, id, runId);
});
test("save feedback", async () => {
  const body = { difficulty: "right", preference: "liked" };
  const data = { saved: true };
  const feedback = jest.spyOn(adaptive, "feedback").mockResolvedValue(data);
  await request(app)
    .put(path + "/feedback")
    .set(auth())
    .send(body)
    .expect(200, ok(data));
  expect(feedback).toHaveBeenCalledWith(user, id, exercise, body);
});
test("preview private suggestion", async () => {
  const data = { runId, target: { reps: 9 } };
  const suggestion = jest.spyOn(adaptive, "suggestion").mockImplementation(jest.fn().mockResolvedValue(data));
  await request(app)
    .get(path + "/suggestion")
    .set(auth())
    .expect("Cache-Control", "private, no-store")
    .expect(200, ok(data));
  expect(suggestion).toHaveBeenCalledWith(user, id, exercise);
});
test("invalid exercise ID keeps the suggestion response private", async () => {
  const response = await request(app)
    .get(session + "/exercises/invalid/suggestion")
    .set(auth())
    .expect(400)
    .expect("Cache-Control", "private, no-store");
  expect(response.body.error.message).toBe("Validation failed (uuid is expected)");
});
test("apply suggestion", async () => {
  const data = { applied: true, planned_exercises: [{ exercise_id: exercise, reps: 9 }] };
  const accept = jest.spyOn(adaptive, "accept").mockResolvedValue(data);
  await request(app)
    .post(path + "/suggestion/accept")
    .set(auth())
    .send({ runId })
    .expect(201, ok(data));
  expect(accept).toHaveBeenCalledWith(user, id, runId, exercise);
});
