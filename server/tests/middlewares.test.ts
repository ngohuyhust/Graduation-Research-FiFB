import express from "express";
import request from "supertest";
import { requireAuth, requireRole } from "../src/middlewares/auth";
import { responseCache } from "../src/middlewares/responseCache";
import { errorHandler } from "../src/middlewares/errorHandler";
import * as jwtService from "../src/modules/auth/jwt.service";

const mockFindById = jest.fn();
const mockRedis = jest.fn();
jest.mock("../src/modules/users/users.repository", () => ({ findById: (id: string) => mockFindById(id) }));
jest.mock("../src/redis/client", () => ({ getRedisClient: () => mockRedis() }));

const app = express();
const actor = { id: "member", role: "user", status: "active", email_verified_at: "2026-01-01" };
const bearer = "Bearer " + jwtService.signAccessToken(actor);
const url = "/api/v1/items?page=2";
const get = jest.fn();
const set = jest.fn();
const handler = jest.fn();
app.get("/api/v1/items", requireAuth, requireRole("user", "trainer"), responseCache(300, "items"), (req, res) => {
  handler();
  res.status(req.query.fail ? 400 : 200).json({ id: req.user.id, role: req.auth.role });
});
app.use(errorHandler);

beforeEach(() => {
  jest.resetAllMocks();
  mockFindById.mockResolvedValue(actor);
  mockRedis.mockResolvedValue({ get, set });
});

test.each([
  ["", actor, 401, "Missing bearer token"],
  ["Bearer invalid", actor, 401, "Invalid or expired token"],
  [bearer, null, 401, "Invalid token subject"],
  [bearer, { ...actor, status: "locked" }, 403, "Account is not active"],
  [bearer, { ...actor, email_verified_at: null }, 403, "Email verification required"],
  [bearer, { ...actor, role: "admin" }, 403, "Insufficient role"],
])("rejects before cache and handler %#", async (token, user, status, message) => {
  mockFindById.mockResolvedValue(user);
  const response = await request(app).get(url).set("Authorization", token).expect(status);
  expect(response.body.error).toEqual({
    code: status === 401 ? "UNAUTHENTICATED" : "FORBIDDEN",
    message,
    details: null,
  });
  expect(mockRedis).not.toHaveBeenCalled();
  expect(handler).not.toHaveBeenCalled();
});

test("a database failure is a server error, not an invalid token", async () => {
  mockFindById.mockRejectedValue(new Error("database offline"));
  const response = await request(app).get(url).set("Authorization", bearer).expect(500);
  expect(response.body.error.code).toBe("SERVER_ERROR");
  expect(handler).not.toHaveBeenCalled();
});

const read = () => request(app).get(url).set("Authorization", bearer);

test("miss stores the authorized response with the original URL and TTL", async () => {
  mockFindById.mockResolvedValue({ ...actor, role: "trainer" });
  const { body } = await read().expect(200).expect("X-Cache", "MISS");
  expect(body).toEqual({ id: actor.id, role: "trainer" });
  expect(get).toHaveBeenCalledWith("items:" + url);
  expect(set).toHaveBeenCalledWith("items:" + url, JSON.stringify(body), { EX: 300 });
});

test.each(['{"cached":true}', { cached: true }])("hit skips the handler for %p", async (cached) => {
  get.mockResolvedValue(cached);
  await read().expect("X-Cache", "HIT").expect(200, { cached: true });
  expect(handler).not.toHaveBeenCalled();
  expect(set).not.toHaveBeenCalled();
});

test("does not cache errors", async () => {
  const response = await read().query({ fail: 1 }).expect(400);
  expect(response.headers["x-cache"]).toBeUndefined();
  expect(set).not.toHaveBeenCalled();
});

test.each(["disabled", "read error", "invalid JSON"])("falls through without a cache header: %s", async (mode) => {
  if (mode === "disabled") mockRedis.mockResolvedValue(null);
  if (mode === "read error") get.mockRejectedValue(new Error("offline"));
  if (mode === "invalid JSON") get.mockResolvedValue("{");
  const response = await read().expect(200);
  expect(response.headers["x-cache"]).toBeUndefined();
  expect(set).not.toHaveBeenCalled();
});

test("write failures preserve the HTTP result", async () => {
  set.mockRejectedValue(new Error("offline"));
  await read().expect("X-Cache", "MISS").expect(200, { id: actor.id, role: actor.role });
});
