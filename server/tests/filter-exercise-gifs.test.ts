import type { QueryResult, QueryResultRow } from "pg";
import { filterExerciseGifs } from "../scripts/data_quality/filter_exercise_gifs";
import { query } from "../src/db/pool";

jest.mock("../src/db/pool");

const db = jest.mocked(query);
const gif = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");
const exercise = (id: string, gif_url: string | null, status = "active") => ({ id, name: id, gif_url, status });
const existingGif = "https://media.example/working.gif";

function result(rows: QueryResultRow[], command = "SELECT"): QueryResult {
  return { rows, command, rowCount: rows.length, oid: 0, fields: [] };
}

afterEach(() => {
  db.mockReset();
  jest.restoreAllMocks();
});

it("scans shared URLs once and previews only confirmed failures as deactivation candidates", async () => {
  db.mockResolvedValueOnce(
    result([
      exercise("working", existingGif),
      exercise("shared", ` ${existingGif} `),
      exercise("truncated", "https://media.example/truncated.gif"),
      exercise("error-page", "https://media.example/error.gif"),
      exercise("removed", "https://media.example/removed.gif"),
      exercise("limited", "https://media.example/limited.gif"),
      exercise("forbidden", "https://media.example/forbidden.gif"),
      exercise("unavailable", "https://media.example/unavailable.gif"),
      exercise("timeout", "https://media.example/timeout.gif"),
      exercise("empty", null),
      exercise("pending", null, "pending"),
      exercise("invalid", "file:///local.gif"),
    ]),
  );
  const fetchMock = jest.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
    switch (String(url)) {
      case existingGif:
        return new Response(new Uint8Array(gif), { headers: { "Content-Type": "application/octet-stream" } });
      case "https://media.example/truncated.gif":
        return new Response(new Uint8Array(gif.subarray(0, -1)));
      case "https://media.example/error.gif":
        return new Response("<html>Error</html>", { headers: { "Content-Type": "image/gif" } });
      case "https://media.example/removed.gif":
        return new Response(null, { status: 404 });
      case "https://media.example/limited.gif":
        return new Response(null, { status: 429 });
      case "https://media.example/forbidden.gif":
        return new Response(null, { status: 403 });
      case "https://media.example/unavailable.gif":
        return new Response(null, { status: 503 });
      default:
        throw new DOMException("Timed out", "TimeoutError");
    }
  });

  const report = await filterExerciseGifs(false);

  expect(report).toMatchObject({
    mode: "dry-run",
    scanned: 12,
    working: 2,
    broken: 6,
    unverified: 4,
    candidates: 5,
    deactivated: [],
  });
  expect(report.issues.filter(({ wouldDeactivate }) => wouldDeactivate).map(({ id }) => id)).toEqual([
    "truncated",
    "error-page",
    "removed",
    "empty",
    "invalid",
  ]);
  expect(fetchMock).toHaveBeenCalledTimes(8);
  expect(db).toHaveBeenCalledTimes(1);
});

it("updates only active candidates with matching URLs and reports rows actually changed", async () => {
  db.mockResolvedValueOnce(
    result([exercise("missing", null), exercise("changed", "bad-url"), exercise("inactive", null, "inactive")]),
  );
  db.mockResolvedValueOnce(result([{ id: "missing" }], "UPDATE"));

  const report = await filterExerciseGifs(true);

  expect(db).toHaveBeenCalledTimes(2);
  const [sql, params] = db.mock.calls[1];
  expect(sql).toContain("e.status = 'active'");
  expect(sql).toContain("e.gif_url IS NOT DISTINCT FROM checked.gif_url");
  expect(JSON.parse(String(params?.[0]))).toEqual([
    { id: "missing", gif_url: null },
    { id: "changed", gif_url: "bad-url" },
  ]);
  expect(report).toMatchObject({ mode: "apply", candidates: 2, deactivated: ["missing"] });
});
