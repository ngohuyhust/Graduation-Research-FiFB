const request = require("supertest");
const id = "d44b9038-7685-40c5-bb65-c075584c83ac";
describe("email deliveries with mocked provider", () => {
  let app, repository, actor, send, env, signAccessToken;
  const payload = {
    to: "recipient@example.com",
    subject: "Verify",
    html: "<p>Code</p>",
    templateKey: "email_verification",
  };
  beforeEach(() => {
    jest.resetModules();
    env = require("../src/config/env").env;
    signAccessToken = require("../src/modules/auth/jwt.service").signAccessToken;
    const users = require("../src/modules/users/users.repository");
    repository = require("../src/modules/emailDeliveries/emailDeliveries.repository");
    app = require("../src/app").createApp();
    Object.assign(env.resend, { apiKey: "re_test", fromEmail: "sender@example.com", fromName: "FiFB" });
    actor = { id, role: "admin", status: "active", email_verified_at: "2026-01-01" };
    jest.spyOn(users, "findById").mockImplementation(async () => actor);
    send = jest
      .spyOn(global, "fetch")
      .mockImplementation(async () => new Response(JSON.stringify({ id: "provider-1" }), { status: 200 }));
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });
  const auth = (actor) => `Bearer ${signAccessToken(actor)}`;
  test("successful email updates shared delivery store visible to admin", async () => {
    await repository.sendEmail(null, payload);
    const [url, options] = send.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(options).toMatchObject({
      method: "POST",
      headers: { Authorization: "Bearer re_test", "User-Agent": expect.any(String) },
    });
    expect(JSON.parse(options.body)).toEqual({
      to: payload.to,
      subject: "Verify",
      html: payload.html,
      text: "Verify",
      from: "FiFB <sender@example.com>",
    });
    const result = await request(app)
      .get("/api/v1/admin/email-deliveries?limit=1")
      .set("Authorization", auth(actor))
      .expect(200);
    expect(result.body.data.items[0]).toMatchObject({
      recipient_email: payload.to,
      status: "sent",
      provider_message_id: "provider-1",
      template_key: payload.templateKey,
      sent_at: expect.any(String),
    });
  });
  test("admin sees only this test's deliveries, newest first", async () => {
    await repository.sendEmail(null, payload);
    await repository.sendEmail(null, { ...payload, subject: "Second" });
    const result = await request(app)
      .get("/api/v1/admin/email-deliveries")
      .set("Authorization", auth(actor))
      .expect(200);
    expect(result.body.data.total).toBe(2);
    expect(result.body.data.items.map((item) => item.subject)).toEqual(["Second", "Verify"]);
  });
  test("provider failure records failed status and rethrows", async () => {
    send.mockResolvedValue(new Response("domain is not verified", { status: 403 }));
    const message = "Resend rejected the email (403): domain is not verified";
    await expect(repository.sendEmail(null, payload)).rejects.toThrow(message);
    expect(repository.listDeliveries()[0]).toMatchObject({
      status: "failed",
      error_message: message,
    });
  });
  test("missing configuration logs failure without contacting provider", async () => {
    env.resend.apiKey = "";
    await expect(repository.sendEmail(null, payload)).rejects.toThrow("Resend configuration is incomplete");
    expect(send).not.toHaveBeenCalled();
    expect(repository.listDeliveries()[0]).toMatchObject({
      status: "failed",
      error_message: "Resend configuration is incomplete",
    });
  });
  test("delivery logs remain admin-only and pagination is validated", async () => {
    await request(app).get("/api/v1/admin/email-deliveries").expect(401);
    for (const role of ["user", "trainer"]) {
      actor.role = role;
      await request(app).get("/api/v1/admin/email-deliveries").set("Authorization", auth(actor)).expect(403);
    }
    actor.role = "admin";
    await request(app).get("/api/v1/admin/email-deliveries?page=0").set("Authorization", auth(actor)).expect(400);
  });
});

export {};
