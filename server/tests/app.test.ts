// Kiem thu tu dong cho app.
const request = require("supertest");
const { createApp } = require("../src/app");

describe("app", () => {
  let app;
  beforeAll(() => {
    app = createApp();
  });
  test.each(["/api", "/api/v1"])("GET %s/health returns OK envelope", async (prefix) => {
    const response = await request(app).get(`${prefix}/health`).expect(200);
    expect(response.headers["x-request-id"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(response.body).toEqual({
      success: true,
      data: { status: "ok" },
      message: "OK",
    });
  });

  test.each([
    ["normal", "198.51.100.7,172.71.0.1, 10.30.0.1"],
    ["another proxy route", "198.51.100.7,104.22.0.1, 10.24.0.1"],
    ["client-supplied prefix", "203.0.113.42,198.51.100.7,172.71.0.1, 10.30.0.1"],
  ])("req.ip is the real client behind the Render proxy chain (%s)", async (_, forwardedFor) => {
    const probe = createApp();
    probe.response.json = function () {
      return this.end(this.req.ip);
    };
    await request(probe).get("/api/health").set("X-Forwarded-For", forwardedFor).expect(200, "198.51.100.7");
  });

  test("health checks are not rate limited but other API routes are", async () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";
    try {
      for (const path of ["/api/health", "/api/v1/health"]) {
        const health = await request(app).get(path).expect(200);
        expect(health.headers).not.toHaveProperty("ratelimit-remaining");
      }
      const other = await request(app).get("/api/v1/nope").expect(404);
      expect(other.headers).toHaveProperty("ratelimit-remaining", "199");
    } finally {
      process.env.NODE_ENV = originalNodeEnv;
    }
  });

  test("preserves a caller-provided request ID", async () => {
    const response = await request(app).get("/api/health").set("X-Request-Id", "trace-123").expect(200);
    expect(response.headers["x-request-id"]).toBe("trace-123");
  });

  test.each([
    ["get", "/"],
    ["get", "/nope"],
    ["get", "/api"],
    ["get", "/api/v2/health"],
    ["post", "/api/v1/health"],
    ["get", "/api/v1/nope?q=a%20b&limit=2"],
  ])("%s %s preserves the complete 404 envelope", async (method, path) => {
    const response = await request(app)[method](path).set("X-Request-Id", "missing-route").expect(404);
    expect(response.headers["x-request-id"]).toBe("missing-route");
    expect(response.body).toEqual({
      success: false,
      error: { code: "NOT_FOUND", message: `Route not found: ${method.toUpperCase()} ${path}`, details: null },
      requestId: "missing-route",
    });
  });

  test("malformed JSON returns a 400 validation envelope", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("Content-Type", "application/json")
      .set("X-Request-Id", "invalid-json")
      .send("{")
      .expect(400);
    expect(response.body).toEqual({
      success: false,
      error: { code: "VALIDATION_ERROR", message: "Malformed JSON body", details: null },
      requestId: "invalid-json",
    });
  });

  test("a body over 1 MB returns a 413 envelope", async () => {
    const response = await request(app)
      .post("/api/v1/auth/login")
      .set("X-Request-Id", "large-body")
      .send({ email: "a".repeat(1024 * 1024) })
      .expect(413);
    expect(response.body).toEqual({
      success: false,
      error: { code: "PAYLOAD_TOO_LARGE", message: "Request body is too large", details: null },
      requestId: "large-body",
    });
  });

  test.each([
    [{ "Content-Type": "application/json; charset=foo" }, 'unsupported charset "FOO"'],
    [{ "Content-Type": "application/json", "Content-Encoding": "foo" }, 'unsupported content encoding "foo"'],
  ])("an unsupported body format returns 415 %#", async (headers, message) => {
    const response = await request(app).post("/api/v1/auth/login").set(headers).send("{}").expect(415);
    expect(response.body.error).toEqual({ code: "UNSUPPORTED_MEDIA_TYPE", message, details: null });
  });

  test("unknown route uses standard error envelope", async () => {
    const response = await request(app).get("/api/missing").expect(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  test.each(["/api", "/api/v1", "/api/v2"])("unknown %s route uses the error envelope", async (prefix) => {
    const response = await request(app).get(`${prefix}/missing`).expect(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  test("unsupported API versions do not fall through to legacy routes", async () => {
    await request(app).get("/api/v2/health").expect(404);
  });

  test.each(["/api", "/api/v1"])("%s retains authentication and request validation", async (prefix) => {
    await request(app).get(`${prefix}/workout-sessions`).expect(401);
    const response = await request(app).post(`${prefix}/auth/login`).send({ email: "invalid" }).expect(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  test("OpenAPI documents versioned routes, Zod inputs, pagination, and security", async () => {
    const { body } = await request(app).get("/api/openapi.json").expect(200);
    expect(body.openapi).toMatch(/^3\./);
    expect(Object.keys(body.paths).length).toBeGreaterThan(40);
    expect(Object.keys(body.paths).every((path) => path.startsWith("/api/v1/"))).toBe(true);
    const login = body.paths["/api/v1/auth/login"].post;
    expect(login.requestBody.content["application/json"].schema).toMatchObject({
      required: ["email", "password"],
      properties: { email: { type: "string", format: "email" } },
    });
    expect(login.security || []).toEqual([]);
    const sessions = body.paths["/api/v1/workout-sessions"].get;
    expect(sessions.security).toEqual([{ bearer: [] }]);
    expect(sessions.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "page", in: "query", schema: expect.objectContaining({ default: 1 }) }),
        expect.objectContaining({ name: "limit", in: "query" }),
      ]),
    );
    expect(body.paths["/api/v1/auth/logout"].post.responses["204"].content).toBeUndefined();
    expect(body.paths["/api/v1/auth/refresh"].post.security).toEqual([{ refreshCookie: [] }]);
    expect(body.paths["/api/v1/exercises/{id}"].get.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "id",
          in: "path",
          required: true,
          schema: expect.objectContaining({ format: "uuid" }),
        }),
      ]),
    );
    await request(app).get("/api/docs/").expect(200);
  });
});

export {};
