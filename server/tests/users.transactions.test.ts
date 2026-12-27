jest.mock("pg", () => ({ Pool: jest.fn().mockImplementation(() => ({ connect: jest.fn() })) }));
jest.mock("../src/modules/audit/audit.repository");
jest.mock("../src/modules/notifications/notifications.repository");
const { pool } = require("../src/db/pool");
const users = require("../src/modules/users/users.repository");
const service = require("../src/modules/users/users.service");
const { createAudit } = require("../src/modules/audit/audit.repository");
const { createNotification } = require("../src/modules/notifications/notifications.repository");

describe("user status transaction boundary", () => {
  let client;
  beforeEach(() => {
    jest.resetAllMocks();
    client = { query: jest.fn(), release: jest.fn() };
    pool.connect.mockResolvedValue(client);
    jest
      .spyOn(users, "setStatus")
      .mockResolvedValue({ oldUser: { id: "member", status: "active" }, user: { id: "member", status: "locked" } });
  });

  test("success commits only after audit and notification complete", async () => {
    await service.updateUserStatus({ userId: "admin" }, "member", "locked");
    expect(users.setStatus).toHaveBeenCalledWith(client, "member", "locked");
    expect(createAudit).toHaveBeenCalledWith(client, expect.objectContaining({ entityId: "member" }));
    expect(createNotification).toHaveBeenCalledWith(client, expect.objectContaining({ recipientId: "member" }));
    expect(client.query.mock.calls).toEqual([["BEGIN"], ["COMMIT"]]);
    expect(client.query.mock.invocationCallOrder[1]).toBeGreaterThan(createAudit.mock.invocationCallOrder[0]);
    expect(client.query.mock.invocationCallOrder[1]).toBeGreaterThan(createNotification.mock.invocationCallOrder[0]);
    expect(client.release).toHaveBeenCalledTimes(1);
  });

  test.each(["audit", "notification"])("%s failure rolls back and releases the connection", async (target) => {
    const failure = new Error(`${target} unavailable`);
    (target === "audit" ? createAudit : createNotification).mockRejectedValue(failure);
    await expect(service.updateUserStatus({ userId: "admin" }, "member", "locked")).rejects.toBe(failure);
    expect(client.query.mock.calls).toEqual([["BEGIN"], ["ROLLBACK"]]);
    expect(client.release).toHaveBeenCalledTimes(1);
  });
});

export {};
