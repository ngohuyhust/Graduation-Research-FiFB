import { execFile } from "node:child_process";
import { migrateExerciseGifs } from "../scripts/data_quality/migrate_exercise_gifs_to_r2";
import { query } from "../src/db/pool";

jest.mock("../src/db/pool");
jest.mock("node:child_process", () => ({
  execFile: jest.fn((file, args, _options, callback) => {
    if (file === "test-python" && args[0].endsWith(".py")) {
      jest.requireActual("node:fs").writeFileSync(args[2], webp);
    }
    callback(null, "", "");
  }),
}));

const db = jest.mocked(query);
const gif = new Uint8Array(Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64"));
const webp = new Uint8Array(Buffer.from("UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/v02aAA=", "base64"));
const destination = {
  bucket: "test-bucket",
  endpoint: new URL("https://account.r2.cloudflarestorage.com"),
  publicBase: new URL("https://media.example/assets/"),
};
const source = "https://static.exercisedb.dev/a.gif";

beforeEach(() => {
  db.mockReset();
  db.mockResolvedValueOnce({
    rows: [
      { id: "missing", name: "Missing", gif_url: "https://static.exercisedb.dev/missing.gif" },
      { id: "valid", name: "Valid", gif_url: source },
    ],
    rowCount: 2,
    fields: [],
    oid: 0,
    command: "SELECT",
  });
});

afterEach(() => jest.restoreAllMocks());

it("uploads a valid GIF, skips a dead source and updates only the verified URL", async () => {
  db.mockResolvedValueOnce({ rows: [], rowCount: 1, fields: [], oid: 0, command: "UPDATE" });
  jest
    .spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response(gif))
    .mockResolvedValueOnce(new Response(gif));

  const report = await migrateExerciseGifs(null, destination);

  expect(execFile).toHaveBeenCalledWith(
    "aws",
    expect.arrayContaining(["put-object", "test-bucket", "image/gif"]),
    expect.anything(),
    expect.any(Function),
  );
  expect(db.mock.calls[1][1]).toEqual([
    expect.stringMatching(/^https:\/\/media\.example\/assets\/exercises\/valid\/[a-f0-9]{64}\.gif$/),
    "valid",
    source,
  ]);
  expect(report).toMatchObject({ selected: 2, migrated: 1, issues: [{ id: "missing", reason: "HTTP 404" }] });
});

it("keeps the source URL when the uploaded object cannot be served publicly", async () => {
  jest
    .spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response(gif))
    .mockResolvedValueOnce(new Response(null, { status: 403 }));

  await expect(migrateExerciseGifs(null, destination)).rejects.toThrow("Public GIF verification failed: HTTP 403");
  expect(db).toHaveBeenCalledTimes(1);
});

it("publishes converted WebP bytes and records their URL", async () => {
  db.mockResolvedValueOnce({ rows: [], rowCount: 1, fields: [], oid: 0, command: "UPDATE" });
  jest
    .spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response(gif))
    .mockResolvedValueOnce(new Response(webp));

  const report = await migrateExerciseGifs(null, destination, "test-python");

  expect(execFile).toHaveBeenCalledWith(
    "aws",
    expect.arrayContaining(["put-object", "image/webp"]),
    expect.anything(),
    expect.any(Function),
  );
  expect(db.mock.calls[1][1]).toEqual([expect.stringMatching(/\.webp$/), "valid", source]);
  expect(report.migrated).toBe(1);
});
