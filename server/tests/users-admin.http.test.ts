import { mockClient, selectResult } from "./database.fixtures";
import { db as database } from "../src/db/database";
const request = require("supertest");
jest.mock("../src/db/pool", () => ({
  query: jest.fn(),
  withTransaction: (callback) => callback({ query: jest.fn() }),
}));
jest.mock("../src/modules/audit/audit.repository");
jest.mock("../src/modules/notifications/notifications.repository");
jest.mock("../src/modules/audit/audit.service");
jest.mock("../src/modules/emailDeliveries/emailDeliveries.service");
const { createApp } = require("../src/app");
const repository = require("../src/modules/users/users.repository");
import { signAccessToken } from "../src/modules/auth/jwt.service";
const { createAudit } = require("../src/modules/audit/audit.repository");
const { createNotification } = require("../src/modules/notifications/notifications.repository");
const audit = require("../src/modules/audit/audit.service");
const email = require("../src/modules/emailDeliveries/emailDeliveries.service");
const id = "6ce85d13-eec0-4aa3-9b8f-905fa1fcd8fb";
const actorId = "d44b9038-7685-40c5-bb65-c075584c83ac";
const user = {
  id,
  email: "member@example.com",
  full_name: "Member",
  role: "user",
  status: "active",
  email_verified_at: "2026-01-01",
  password_hash: "secret",
  weight: "72.5",
  height: "175",
};
let actor;
const token = () => `Bearer ${signAccessToken(actor)}`;

describe("Users and admin HTTP contracts", () => {
  let app;
  beforeAll(() => {
    app = createApp();
  });
  beforeEach(() => {
    jest.clearAllMocks();
    actor = { ...user, id: actorId, role: "admin" };
    jest
      .spyOn(repository, "findById")
      .mockImplementation(async (requestedId) => (requestedId === actorId ? actor : user));
    jest.spyOn(repository, "listUsers").mockResolvedValue({ rows: [user], total: 1 });
    jest
      .spyOn(repository, "updateProfile")
      .mockImplementation(async (_id, data) => ({ ...actor, full_name: (data as { fullName: string }).fullName }));
    jest
      .spyOn(repository, "setStatus")
      .mockImplementation(async (_client, _id, status) => ({ oldUser: user, user: { ...user, status } }));
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("me wins over :id, is available to members, and sanitizes profile", async () => {
    actor.role = "user";
    const response = await request(app).get("/api/v1/users/me").set("Authorization", token()).expect(200);
    expect(repository.findById).toHaveBeenCalledTimes(1);
    expect(response.body).toMatchObject({
      success: true,
      data: { user: { id: actorId, fullName: "Member", weight: 72.5, height: 175 } },
      message: "OK",
    });
    expect(response.body.data.user.password_hash).toBeUndefined();
  });

  test("profile patch uses authenticated ID, trims fields and cannot change role/status", async () => {
    actor.role = "trainer";
    const response = await request(app)
      .patch("/api/v1/users/me")
      .set("Authorization", token())
      .send({ id, fullName: " New Name ", role: "admin", status: "disabled", password_hash: "hacked" })
      .expect(200);
    expect(response.body.data.user.password_hash).toBeUndefined();
    expect(repository.updateProfile).toHaveBeenCalledWith(actorId, { fullName: "New Name" });
    expect(response.body).toMatchObject({
      data: { user: { fullName: "New Name", role: "trainer" } },
      message: "Profile updated",
    });
  });

  test.each(["/api/v1/users", "/api/v1/admin/users"])(
    "%s keeps filtering, pagination and sanitized rows",
    async (path) => {
      const response = await request(app)
        .get(path)
        .query({ page: 2, limit: 5, role: "trainer", status: "locked", keyword: " Member " })
        .set("Authorization", token())
        .expect(200);
      expect(repository.listUsers).toHaveBeenCalledWith({
        page: 2,
        limit: 5,
        role: "trainer",
        status: "locked",
        keyword: "Member",
      });
      expect(response.body.data).toMatchObject({ page: 2, limit: 5, total: 1, totalPages: 1 });
      expect(response.body.data.items[0].password_hash).toBeUndefined();
    },
  );

  test.each(["/api", "/api/v1"])("%s exposes the core template catalog only to admins", async (prefix) => {
    const { ruleVersion } = require("../src/modules/recommendations/recommendation.rules");
    const template = {
      id: "full-body-2",
      title: "Full Body",
      daysPerWeek: 2,
      schedule: [1, 4],
      slots: [["squat"], ["core"]],
      approved: false,
      reviewedBy: null,
      updatedAt: "2026-11-19T00:00:00.000Z",
    };
    const query = jest.spyOn(database, "query").mockResolvedValue(selectResult([template]));
    const path = prefix + "/admin/recommendation-templates";
    await request(app).get(path).expect(401);
    for (const role of ["user", "trainer"]) {
      actor.role = role;
      await request(app).get(path).set("Authorization", token()).expect(403);
    }
    expect(query).not.toHaveBeenCalled();
    actor.role = "admin";
    const response = await request(app).get(path).set("Authorization", token()).expect(200);
    expect(response.body).toEqual({ success: true, data: { ruleVersion, items: [template] }, message: "OK" });
  });

  test.each(["/api", "/api/v1"])("%s reviews templates atomically and keeps retries idempotent", async (prefix) => {
    const db = mockClient();
    const transaction = jest.spyOn(database, "withTransaction").mockImplementation(async (run) => run(db));
    const templateId = "full-body-2";
    const path = prefix + "/admin/recommendation-templates/" + templateId + "/review";
    const review = (body) => request(app).patch(path).set("Authorization", token()).send(body);
    await request(app).patch(path).send({ approved: true }).expect(401);
    for (const role of ["user", "trainer"]) {
      actor.role = role;
      await review({ approved: false }).expect(403);
    }
    actor.role = "admin";
    await review({ approved: "false" }).expect(400);
    await review({ approved: true, reviewedBy: id }).expect(400);
    expect(transaction).not.toHaveBeenCalled();

    db.query.mockResolvedValueOnce({ rows: [] });
    const missing = await review({ approved: false }).expect(404);
    expect(missing.body.error).toMatchObject({ code: "NOT_FOUND", message: "Recommendation template not found" });
    expect(createAudit).not.toHaveBeenCalled();
    let previous = { id: templateId, approved: true, reviewedBy: null as string | null, updatedAt: "2026-11-19" };
    for (const approved of [true, false]) {
      const template = { ...previous, approved, reviewedBy: actorId, updatedAt: "2026-12-09" };
      db.query.mockResolvedValueOnce({ rows: [previous] }).mockResolvedValueOnce({ rows: [template] });
      const result = await review({ approved }).expect(200);
      expect(result.body).toEqual({ success: true, data: { template }, message: "OK" });
      expect(db.query).toHaveBeenLastCalledWith(expect.stringContaining("UPDATE recommendation_templates"), [
        templateId,
        approved,
        actorId,
      ]);
      expect(createAudit).toHaveBeenLastCalledWith(
        db,
        expect.objectContaining({ entityId: templateId, actorId, oldValues: previous, newValues: template }),
      );
      previous = template;
    }
    db.query.mockClear().mockResolvedValueOnce({ rows: [previous] });
    await review({ approved: false }).expect(200);
    expect(db.query).toHaveBeenCalledTimes(1);
    expect(createAudit).toHaveBeenCalledTimes(2);
  });

  test("admin can fetch user detail; missing users and profile updates return 404", async () => {
    const found = await request(app).get(`/api/v1/users/${id}`).set("Authorization", token()).expect(200);
    expect(found.body.data.user.password_hash).toBeUndefined();
    expect(found.body.data.user.id).toBe(id);
    repository.findById.mockImplementation(async (requestedId) => (requestedId === actorId ? actor : null));
    await request(app).get(`/api/v1/users/${id}`).set("Authorization", token()).expect(404);
    repository.updateProfile.mockResolvedValue(null);
    await request(app).patch("/api/v1/users/me").set("Authorization", token()).send({ fullName: "Name" }).expect(404);
  });

  test.each(["/api/v1/users", "/api/v1/admin/users"])(
    "%s status update shares transaction, audit metadata and notification",
    async (path) => {
      const response = await request(app)
        .patch(`${path}/${id}/status`)
        .set("Authorization", token())
        .set("User-Agent", "admin-migration")
        .send({ status: "locked" })
        .expect(200);
      expect(repository.setStatus).toHaveBeenCalledWith(expect.anything(), id, "locked");
      expect(createAudit).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          actorId,
          entityId: id,
          action: "user.locked",
          oldValues: user,
          userAgent: "admin-migration",
          ipAddress: expect.any(String),
        }),
      );
      expect(createNotification).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ recipientId: id, actorId, type: "account_locked", isImportant: true }),
      );
      expect(response.body).toMatchObject({
        success: true,
        data: { user: { status: "locked" } },
        message: "User status updated",
      });
      expect(response.body.data.user.password_hash).toBeUndefined();
    },
  );

  test("locking a member blocks the next request with the same access token", async () => {
    let member = user;
    repository.findById.mockImplementation(async (requestedId) => (requestedId === actorId ? actor : member));
    repository.setStatus.mockImplementation(async (_client, _id, status) => {
      const oldUser = member;
      member = { ...member, status };
      return { oldUser, user: member };
    });
    const bearer = `Bearer ${signAccessToken(member)}`;
    await request(app).get("/api/v1/users/me").set("Authorization", bearer).expect(200);
    await request(app)
      .patch(`/api/v1/users/${id}/status`)
      .set("Authorization", token())
      .send({ status: "locked" })
      .expect(200);
    const response = await request(app).get("/api/v1/users/me").set("Authorization", bearer).expect(403);
    expect(response.body.error.message).toBe("Account is not active");
  });

  test("status change for missing user has no audit or notification", async () => {
    repository.setStatus.mockResolvedValue({ oldUser: null, user: null });
    await request(app)
      .patch(`/api/v1/admin/users/${id}/status`)
      .set("Authorization", token())
      .send({ status: "disabled" })
      .expect(404);
    expect(createAudit).not.toHaveBeenCalled();
    expect(createNotification).not.toHaveBeenCalled();
  });

  test.each([
    ["get", "/api/v1/users/me"],
    ["patch", "/api/v1/users/me"],
    ["get", "/api/v1/users"],
    ["get", `/api/v1/users/${id}`],
    ["patch", `/api/v1/users/${id}/status`],
    ["get", "/api/v1/admin/users"],
    ["patch", `/api/v1/admin/users/${id}/status`],
    ["get", "/api/v1/admin/audit-logs"],
    ["get", "/api/v1/admin/email-deliveries"],
  ])("%s %s enforces token, active account and verified email", async (method, path) => {
    await request(app)[method](path).expect(401);
    await request(app)[method](path).set("Authorization", "Bearer invalid").expect(401);
    actor.status = "locked";
    await request(app)[method](path).set("Authorization", token()).expect(403);
    actor.status = "active";
    actor.email_verified_at = null;
    await request(app)[method](path).set("Authorization", token()).expect(403);
  });

  test.each(["user", "trainer"])("%s cannot access user administration or any admin endpoint", async (role) => {
    actor.role = role;
    for (const path of [
      "/api/v1/users",
      `/api/v1/users/${id}`,
      "/api/v1/admin/users",
      "/api/v1/admin/audit-logs",
      "/api/v1/admin/email-deliveries",
      "/api/v1/admin/exercises",
    ]) {
      await request(app).get(path).set("Authorization", token()).expect(403);
    }
    for (const path of [`/api/v1/users/${id}/status`, `/api/v1/admin/users/${id}/status`]) {
      await request(app).patch(path).set("Authorization", token()).send({ status: "active" }).expect(403);
    }
    expect(repository.listUsers).not.toHaveBeenCalled();
    expect(repository.setStatus).not.toHaveBeenCalled();
  });

  test.each([
    ["get", "/api/v1/users?limit=101", undefined],
    ["get", "/api/v1/users/invalid-id", undefined],
    ["patch", "/api/v1/users/me", { weight: -1 }],
    ["patch", `/api/v1/users/${id}/status`, { status: "deleted" }],
    ["get", "/api/v1/admin/users?page=0", undefined],
    ["patch", "/api/v1/admin/users/bad-id/status", { status: "active" }],
    ["get", "/api/v1/admin/audit-logs?actorId=bad-id", undefined],
    ["get", "/api/v1/admin/email-deliveries?limit=0", undefined],
  ])("%s %s preserves validation errors", async (method, path, body) => {
    const response = await request(app)
      [method](path)
      .set("Authorization", token())
      .set("X-Request-Id", "user-admin-validation")
      .send(body)
      .expect(400);
    expect(response.body).toMatchObject({
      success: false,
      requestId: "user-admin-validation",
      error: { code: "VALIDATION_ERROR" },
    });
    expect(repository.updateProfile).not.toHaveBeenCalled();
    expect(repository.setStatus).not.toHaveBeenCalled();
  });

  test("admin status update validates the body before the user ID", async () => {
    const response = await request(app)
      .patch("/api/v1/admin/users/bad-id/status")
      .set("Authorization", token())
      .send({ status: "deleted" })
      .expect(400);
    expect(Object.keys(response.body.error.details.fieldErrors)).toEqual(["status"]);
    expect(repository.setStatus).not.toHaveBeenCalled();
  });

  test("admin audit and delivery listings retain filters and envelope", async () => {
    audit.listAuditLogs.mockResolvedValue({ items: [{ id: "audit-id" }] });
    email.list.mockResolvedValue({ items: [{ id: "delivery-id" }] });
    const logs = await request(app)
      .get(`/api/v1/admin/audit-logs?actorId=${actorId}&entityType=app_user&action=user.locked`)
      .set("Authorization", token())
      .expect(200);
    expect(audit.listAuditLogs).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      actorId,
      entityType: "app_user",
      action: "user.locked",
    });
    expect(logs.body).toEqual({ success: true, data: { items: [{ id: "audit-id" }] }, message: "OK" });
    const deliveries = await request(app)
      .get("/api/v1/admin/email-deliveries?page=2&limit=10")
      .set("Authorization", token())
      .expect(200);
    expect(email.list).toHaveBeenCalledWith({ page: 2, limit: 10 });
    expect(deliveries.body.data.items).toEqual([{ id: "delivery-id" }]);
  });

  test("authentication looks up the user before route validation", async () => {
    actor.role = "user";
    // The favorites POST schema requires an exerciseId, so no database write occurs.
    await request(app).post("/api/v1/favorites").expect(401);
    await request(app).post("/api/v1/favorites").set("Authorization", token()).send({}).expect(400);
    expect(repository.findById).toHaveBeenCalledWith(actorId);
  });
});

export {};
