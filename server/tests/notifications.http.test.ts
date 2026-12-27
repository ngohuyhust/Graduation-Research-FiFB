import { selectResult } from "./database.fixtures";
import { db } from "../src/db/database";
const request = require("supertest");
const { createApp } = require("../src/app");
const users = require("../src/modules/users/users.repository");
import * as repository from "../src/modules/notifications/notifications.repository";
import * as emitters from "../src/socket/emitters";
import { signAccessToken } from "../src/modules/auth/jwt.service";
const userId = "d44b9038-7685-40c5-bb65-c075584c83ac";
const id = "b18cfd54-c056-4c53-b5c0-4e7890f7521d";
describe("Express notifications", () => {
  let app, actor, query;
  beforeAll(() => {
    app = createApp();
  });
  beforeEach(() => {
    actor = { id: userId, role: "user", status: "active", email_verified_at: "2026-01-01" };
    jest.spyOn(users, "findById").mockImplementation(async () => actor);
    query = jest
      .spyOn(db, "query")
      .mockImplementation(async (sql) =>
        selectResult(String(sql).includes("count(*)") ? [{ total: 1 }] : [{ id, recipient_id: userId }]),
      );
  });
  afterEach(() => jest.restoreAllMocks());
  const auth = (actor) => `Bearer ${signAccessToken(actor)}`;
  test("list is recipient-scoped and preserves pagination", async () => {
    const result = await request(app)
      .get("/api/v1/notifications?page=2&limit=5")
      .set("Authorization", auth(actor))
      .expect(200);
    expect(result.body.data).toEqual({
      items: [{ id, recipient_id: userId }],
      page: 2,
      limit: 5,
      total: 1,
      totalPages: 1,
    });
    expect(query).toHaveBeenLastCalledWith(expect.stringContaining("recipient_id = $1"), [userId, 5, 5]);
  });
  test("mark read and read-all preserve SQL ownership and statuses", async () => {
    const read = await request(app)
      .patch(`/api/v1/notifications/${id}/read`)
      .set("Authorization", auth(actor))
      .expect(200);
    expect(read.body.message).toBe("Notification marked read");
    expect(query).toHaveBeenCalledWith(expect.stringContaining("WHERE id = $1 AND recipient_id = $2"), [id, userId]);
    const all = await request(app)
      .patch("/api/v1/notifications/read-all")
      .set("Authorization", auth(actor))
      .expect(204);
    expect(all.text).toBe("");
    expect(query).toHaveBeenLastCalledWith(expect.stringContaining("recipient_id = $1 AND read_at IS NULL"), [userId]);
  });
  test("missing or unowned notification retains null success result", async () => {
    query.mockResolvedValueOnce({ rows: [] });
    const result = await request(app)
      .patch(`/api/v1/notifications/${id}/read`)
      .set("Authorization", auth(actor))
      .expect(200);
    expect(result.body.data).toEqual({ notification: null });
  });
  test("shared creation uses caller's transaction executor without emitting", async () => {
    const emit = jest.spyOn(emitters, "emitToUser").mockImplementation(() => undefined);
    const client = { query: jest.fn().mockResolvedValueOnce({ rows: [{ id }] }) };
    await repository.createNotification(client, { recipientId: userId, type: "test", title: "Test" });
    expect(client.query).toHaveBeenCalledTimes(1);
    expect(query).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
    expect(client.query.mock.calls[0][1]).toEqual([userId, null, "test", "Test", null, null, false, {}]);
  });
  test("publishing emits the notification and unread count, and never throws", async () => {
    const emit = jest.spyOn(emitters, "emitToUser").mockImplementation(() => undefined);
    const notification = { id, recipient_id: userId };
    await repository.publishNotification(notification);
    expect(emit.mock.calls).toEqual([
      [userId, "notification:new", notification],
      [userId, "notification:count", 1],
    ]);
    query.mockRejectedValueOnce(new Error("database unavailable"));
    await expect(repository.publishNotification(notification)).resolves.toBeUndefined();
  });
  test("account guards, query and UUID validation; admins can read own notifications", async () => {
    await request(app).get("/api/v1/notifications").expect(401);
    actor.status = "locked";
    await request(app).get("/api/v1/notifications").set("Authorization", auth(actor)).expect(403);
    actor.status = "active";
    actor.email_verified_at = null;
    await request(app).patch("/api/v1/notifications/read-all").set("Authorization", auth(actor)).expect(403);
    actor.email_verified_at = "2026-01-01";
    actor.role = "admin";
    await request(app).get("/api/v1/notifications?limit=101").set("Authorization", auth(actor)).expect(400);
    await request(app).patch("/api/v1/notifications/bad/read").set("Authorization", auth(actor)).expect(400);
    expect(query).not.toHaveBeenCalled();
    await request(app).get("/api/v1/notifications").set("Authorization", auth(actor)).expect(200);
  });
});

export {};
