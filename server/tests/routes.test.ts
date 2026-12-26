import express from "express";
import request from "supertest";
import { z } from "zod";
import { createApp } from "../src/app";
import { mountRoutes, v1Only } from "../src/routes";
import { asyncHandler } from "../src/middlewares/asyncHandler";
import { AppError } from "../src/utils/errors/AppError";

test.each(["/api", "/api/v1"])("Express serves %s/health without Nest", async (prefix) => {
  const app = express();
  mountRoutes(app);
  await request(app)
    .get(prefix + "/health")
    .expect(200, { success: true, data: { status: "ok" }, message: "OK" });
});

test("Swagger serves the UI and its assets without a redirect", async () => {
  const app = express();
  mountRoutes(app);
  const page = await request(app).get("/api/docs").expect(200);
  expect(page.text).toContain('<base href="/api/docs/">');
  await request(app).get("/api/docs/").expect(200, page.text);
  await request(app)
    .get("/api/docs/swagger-ui-init.js")
    .expect(200, /api\/v1\/health/);
});

describe("Express before Nest", () => {
  let app: Awaited<ReturnType<typeof createApp>>;
  beforeAll(async () => {
    v1Only.post(
      "/probe",
      asyncHandler(async (req, res) => {
        const { value } = z.object({ value: z.string() }).parse(req.body);
        if (value === "conflict") throw new AppError("CONFLICT", "Duplicate", 409);
        res.json({ value, requestId: req.requestId });
      }),
    );
    app = await createApp();
  });
  afterAll(async () => {
    await app.locals.nest.close();
  });

  test("only v1 gets the route, after request ID and JSON parsing", async () => {
    await request(app).post("/api/probe").expect(404);
    await request(app)
      .post("/api/v1/probe")
      .set("X-Request-Id", "trace")
      .send({ value: "ok" })
      .expect(200, { value: "ok", requestId: "trace" });
  });

  test("async failures reach the standard error handler", async () => {
    const response = await request(app).post("/api/v1/probe").send({ value: "conflict" }).expect(409);
    expect(response.body.error).toEqual({ code: "CONFLICT", message: "Duplicate", details: null });
    expect(response.body.requestId).toBe(response.headers["x-request-id"]);
  });

  test("Zod reports flattened validation errors", async () => {
    const response = await request(app).post("/api/v1/probe").send({}).expect(400);
    expect(response.body.error).toEqual({
      code: "VALIDATION_ERROR",
      message: "Request validation failed",
      details: { formErrors: [], fieldErrors: { value: ["Required"] } },
    });
  });

  test("unmigrated admin routes still reach Nest", async () => {
    const response = await request(app).get("/api/v1/admin/users").expect(401);
    expect(response.body.error.message).toBe("Missing bearer token");
  });
});
