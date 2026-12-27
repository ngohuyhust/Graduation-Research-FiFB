import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import request from "supertest";
import { env } from "../src/config/env";
import { db } from "../src/db/database";
import * as repository from "../src/modules/auth/auth.repository";
import { closeRedis, getRedisClient } from "../src/redis/client";
import { selectResult } from "./database.fixtures";

const original = { ...env };
afterEach(async () => {
  await closeRedis();
  Object.assign(env, original);
  jest.restoreAllMocks();
});

describe("auth storage through the real Upstash client", () => {
  const store = new Map<string, string>();
  let server: Server;

  function run([name, key, value]: string[]) {
    if (name.toLowerCase() === "set") return store.set(key, String(value)) && "OK";
    if (name.toLowerCase() === "get") return store.get(key) ?? null;
    if (name.toLowerCase() === "incr") {
      store.set(key, String(Number(store.get(key) ?? 0) + 1));
      return Number(store.get(key));
    }
    if (name.toLowerCase() === "del") return Number(store.delete(key));
    return 1;
  }

  beforeAll(async () => {
    server = createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        const reply = (command: string[]) => {
          const result = run(command);
          return { result: typeof result === "string" && result !== "OK" ? btoa(result) : result };
        };
        const payload = JSON.parse(body);
        const isPipeline = Array.isArray(payload[0]);
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(isPipeline ? payload.map(reply) : reply(payload)));
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  });
  afterAll(() => {
    server.closeAllConnections();
    server.close();
  });
  beforeEach(() => {
    env.redisDisabled = false;
    env.upstashRedisUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    env.upstashRedisToken = "token";
  });

  const expiresAt = new Date(Date.now() + 60_000);

  test("verification tokens can be read back", async () => {
    await repository.createVerificationToken(db, { userId: "user", tokenHash: "otp", expiresAt });
    expect(await repository.findVerificationToken(db, "otp")).toMatchObject({ user_id: "user" });
  });

  test("concurrent use of a reset code succeeds once and guesses stop after five attempts", async () => {
    const code = { userId: "user", tokenHash: "code", expiresAt };
    await repository.createPasswordResetOtp(db, code);
    const results = await Promise.all([1, 2].map(() => repository.consumePasswordResetOtp(db, "user", "code")));
    expect(results.sort()).toEqual([false, true]);
    await repository.createPasswordResetOtp(db, code);
    await Promise.all([1, 2, 3, 4, 5].map(() => repository.consumePasswordResetOtp(db, "user", "wrong")));
    expect(await repository.consumePasswordResetOtp(db, "user", "code")).toBe(false);
  });

  test("a session can be read back and revoked exactly once", async () => {
    jest.spyOn(db, "query").mockResolvedValue(selectResult([{ id: "user", role: "user", status: "active" }]));
    await repository.createSession(db, { userId: "user", refreshTokenHash: "session", expiresAt });
    expect(await repository.findSessionByHash(db, "session")).toMatchObject({ user_id: "user" });
    expect(await repository.revokeSessionByHash(db, "session")).toBe(true);
    expect(await repository.revokeSessionByHash(db, "session")).toBe(false);
  });
});

test("an unreachable Redis fails fast while health stays available", async () => {
  env.redisDisabled = false;
  env.upstashRedisUrl = undefined;
  env.redisUrl = "redis://127.0.0.1:1";
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  const { createApp } = await import("../src/app");
  await request(createApp()).get("/api/v1/health").expect(200);
  await expect(getRedisClient()).rejects.toThrow("ECONNREFUSED");
  await closeRedis();
});
