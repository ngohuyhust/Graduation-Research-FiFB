import "../load-script-env";
import { closePool, query } from "../../src/db/pool";

interface Exercise {
  id: string;
  name: string;
  gif_url: string | null;
  status: string;
}

type GifCheck = { state: "working" } | { state: "broken" | "unverified"; reason: string };

const REQUEST_TIMEOUT_MS = 10_000;
const MAX_GIF_BYTES = 32 * 1024 * 1024;
const CONCURRENT_REQUESTS = 4;

export async function checkExerciseImage(
  value: string,
  options: { format?: "gif" | "webp"; onChunk?: (chunk: Uint8Array) => void; redirect?: RequestRedirect } = {},
): Promise<GifCheck> {
  if (!value) return { state: "broken", reason: "missing URL" };
  const url = URL.canParse(value) ? new URL(value) : null;
  if (!url || !["https:", "http:"].includes(url.protocol)) {
    return { state: "broken", reason: "invalid HTTP(S) URL" };
  }
  if (url.username || url.password) {
    return { state: "unverified", reason: "URL requires credentials" };
  }

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      redirect: options.redirect,
    });
    if (!response.ok || response.status === 206) {
      await response.body?.cancel();
      return {
        state: response.status === 404 || response.status === 410 ? "broken" : "unverified",
        reason: `HTTP ${response.status}`,
      };
    }
    if (!response.body) return { state: "broken", reason: "empty response" };

    // Check the bytes even when the server supplies a generic or inaccurate Content-Type.
    const reader = response.body.getReader();
    const header = Buffer.alloc(16);
    let length = 0;
    let lastByte: number | undefined;
    try {
      while (true) {
        const { done, value: chunk } = await reader.read();
        if (done) break;
        if (!chunk.length) continue;
        if (length < header.length) header.set(chunk.subarray(0, header.length - length), length);
        length += chunk.length;
        if (length > MAX_GIF_BYTES) return { state: "unverified", reason: "response exceeds 32 MiB" };
        options.onChunk?.(chunk);
        lastByte = chunk[chunk.length - 1];
      }
      const signature = header.toString("latin1", 0, 6);
      if (options.format !== "webp" && (signature === "GIF87a" || signature === "GIF89a")) {
        return length > 14 && header.readUInt16LE(6) && header.readUInt16LE(8) && lastByte === 0x3b
          ? { state: "working" }
          : { state: "broken", reason: "empty or incomplete GIF" };
      }
      if (
        options.format !== "gif" &&
        header.toString("latin1", 0, 4) === "RIFF" &&
        header.toString("latin1", 8, 12) === "WEBP"
      ) {
        const chunk = header.toString("latin1", 12, 16);
        return length > 20 && header.readUInt32LE(4) + 8 === length && ["VP8 ", "VP8L", "VP8X"].includes(chunk)
          ? { state: "working" }
          : { state: "broken", reason: "empty or incomplete WebP" };
      }
      return { state: "broken", reason: "response is not a supported exercise image" };
    } finally {
      await reader.cancel().catch(() => undefined);
    }
  } catch {
    return { state: "unverified", reason: "network error or timeout" };
  }
}

export async function filterExerciseGifs(apply: boolean) {
  const { rows } = await query<Exercise>("SELECT id, name, gif_url, status FROM exercises ORDER BY id");
  const urls = new Set(rows.map(({ gif_url }) => gif_url?.trim() ?? "")).values();
  const checks = new Map<string, GifCheck>();
  await Promise.all(
    Array.from({ length: CONCURRENT_REQUESTS }, async () => {
      for (const url of urls) checks.set(url, await checkExerciseImage(url));
    }),
  );

  const counts = { working: 0, broken: 0, unverified: 0 };
  const candidates: Pick<Exercise, "id" | "gif_url">[] = [];
  const issues = rows.flatMap(({ id, name, gif_url, status }) => {
    const check = checks.get(gif_url?.trim() ?? "")!;
    counts[check.state]++;
    if (check.state === "working") return [];
    const wouldDeactivate = check.state === "broken" && status === "active";
    if (wouldDeactivate) candidates.push({ id, gif_url });
    return [{ id, name, status, wouldDeactivate, ...check }];
  });

  // Apply all changes in one statement, skipping any row whose URL or status changed during the scan.
  const deactivated =
    apply && candidates.length
      ? (
          await query<{ id: string }>(
            `UPDATE exercises AS e
             SET status = 'inactive', updated_at = now()
             FROM jsonb_to_recordset($1::jsonb) AS checked(id uuid, gif_url text)
             WHERE e.id = checked.id AND e.status = 'active'
               AND e.gif_url IS NOT DISTINCT FROM checked.gif_url
             RETURNING e.id`,
            [JSON.stringify(candidates)],
          )
        ).rows.map(({ id }) => id)
      : [];

  return {
    mode: apply ? "apply" : "dry-run",
    scanned: rows.length,
    ...counts,
    candidates: candidates.length,
    deactivated,
    issues,
  };
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--help" || args.length > 1 || (args.length && !["--dry-run", "--apply"].includes(args[0]))) {
    console.log("Usage: node dist/scripts/data_quality/filter_exercise_gifs.js [--dry-run | --apply]");
    console.log(
      "Run from server/. After applying changes, run dist/scripts/data_quality/clear_exercise_cache.js with Node.",
    );
    process.exitCode = args.length === 1 && args[0] === "--help" ? 0 : 1;
    return;
  }
  console.log(JSON.stringify(await filterExerciseGifs(args[0] === "--apply"), null, 2));
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error("Exercise GIF scan failed.", error);
      process.exitCode = 1;
    })
    .finally(() => closePool());
}
