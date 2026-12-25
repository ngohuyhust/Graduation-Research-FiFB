import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import request from "supertest";
import { createApp } from "../../src/app";
import { routes } from "./routes";

let app: Awaited<ReturnType<typeof createApp>>;
beforeAll(async () => {
  app = await createApp();
});
afterAll(async () => {
  await app.locals.nest.close();
});

test("legacy health", async () => {
  const { status, body } = await request(app).get("/api/health").expect(200);
  expect({ status, body }).toMatchSnapshot();
});

test("OpenAPI matches the 72 routes and the Nest baseline", async () => {
  const { body } = await request(app).get("/api/openapi.json").expect(200);
  const actual = Object.entries(body.paths).flatMap(([path, operations]) =>
    Object.keys(operations as object).map((method) => method + " " + path),
  );
  const expected = routes.map(([method, path]) => method + " /api/v1" + path.replace(/:(\w+)/g, "{$1}"));
  expect(expected).toHaveLength(72);
  expect(routes.filter((route) => route[4])).toHaveLength(13);
  expect(actual.sort()).toEqual(expected.sort());

  // P0-T3 exports the document. Pin the full Nest response before that file exists.
  expect(createHash("sha256").update(JSON.stringify(body)).digest("hex")).toMatchSnapshot();
  const file = join(__dirname, "../../openapi.json");
  if (existsSync(file)) expect(body).toEqual(JSON.parse(readFileSync(file, "utf8")));
});
