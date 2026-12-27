import { hashSync } from "bcryptjs";
import { createApp } from "../src/app";
const request = require("supertest");
const users = require("../src/modules/users/users.repository");
const { db } = require("../src/db/database");

jest.mock("../src/modules/users/users.repository");
jest.mock("../src/redis/client", () => ({ getRedisClient: async () => null }));
jest.mock("../src/db/database", () => ({
  db: { query: jest.fn(), withTransaction: (callback) => callback({ query: jest.fn() }) },
}));

const credentials = { email: "member@example.com", password: "password123" };
const user = {
  id: "6ce85d13-eec0-4aa3-9b8f-905fa1fcd8fb",
  email: credentials.email,
  role: "user",
  status: "active",
  email_verified_at: new Date(),
};

describe("refresh token rotation with in-memory sessions", () => {
  let app;
  beforeAll(() => {
    users.findByEmail.mockResolvedValue({ ...user, password_hash: hashSync(credentials.password, 4) });
    db.query.mockResolvedValue({ rows: [user] });
    app = createApp();
  });

  test("native clients rotate the body token without cookies and cannot reuse it", async () => {
    const path = "/api/v1/auth/mobile";
    const login = await request(app)
      .post(path + "/login")
      .send(credentials)
      .expect(200);
    const refreshToken = login.body.data.refreshToken;
    expect(refreshToken).toEqual(expect.any(String));
    expect(login.headers["set-cookie"]).toBeUndefined();
    const refresh = await request(app)
      .post(path + "/refresh")
      .send({ refreshToken })
      .expect(200);
    expect(refresh.body.data.refreshToken).toEqual(expect.any(String));
    expect(refresh.body.data.refreshToken).not.toBe(refreshToken);
    expect(refresh.headers["set-cookie"]).toBeUndefined();
    await request(app)
      .post(path + "/refresh")
      .send({ refreshToken })
      .expect(401);
  });

  test("concurrent refreshes with the same token succeed only once", async () => {
    const path = "/api/v1/auth/mobile";
    const login = await request(app)
      .post(path + "/login")
      .send(credentials)
      .expect(200);
    const { refreshToken } = login.body.data;
    // Hold both reads until each request has seen the still-valid session.
    let waiting = 0;
    let release;
    const bothRead = new Promise((resolve) => (release = resolve));
    db.query.mockImplementation(async () => {
      if (++waiting === 2) release();
      await bothRead;
      return { rows: [user] };
    });
    const responses = await Promise.all(
      [1, 2].map(() =>
        request(app)
          .post(path + "/refresh")
          .send({ refreshToken }),
      ),
    );
    db.query.mockResolvedValue({ rows: [user] });
    expect(responses.map((response) => response.status).sort()).toEqual([200, 401]);
  });

  test("web clients rotate the HTTP-only cookie and cannot reuse it", async () => {
    const login = await request(app).post("/api/v1/auth/login").send(credentials).expect(200);
    const cookie = login.headers["set-cookie"][0].split(";")[0];
    const refresh = await request(app).post("/api/v1/auth/refresh").set("Cookie", cookie).expect(200);
    for (const response of [login, refresh]) {
      expect(response.headers["set-cookie"][0]).toMatch(/^fifb_refresh_token=.+; Path=\/api\/v1\/auth;.*HttpOnly/);
      expect(response.body.data.refreshToken).toBeUndefined();
    }
    expect(refresh.headers["set-cookie"][0].split(";")[0]).not.toBe(cookie);
    await request(app).post("/api/v1/auth/refresh").set("Cookie", cookie).expect(401);
  });
});
