import "../load-script-env";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs, promisify } from "node:util";
import { closePool, query } from "../../src/db/pool";
import { checkExerciseImage } from "./filter_exercise_gifs";

interface Exercise {
  id: string;
  name: string;
  gif_url: string;
}

interface Destination {
  bucket: string;
  endpoint: URL;
  publicBase: URL;
}

const run = promisify(execFile);

function httpsUrl(name: string) {
  const value = process.env[name]?.trim() ?? "";
  const url = URL.canParse(value) ? new URL(value) : null;
  if (!url || url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
    throw new Error(`${name} must be an HTTPS URL without credentials, query or fragment.`);
  }
  return url;
}

function r2Destination(): Destination {
  const bucket = process.env.R2_BUCKET?.trim();
  if (!bucket) throw new Error("R2_BUCKET is required.");
  const endpoint = httpsUrl("R2_S3_ENDPOINT");
  const publicBase = httpsUrl("R2_PUBLIC_BASE_URL");
  if (publicBase.origin === endpoint.origin || publicBase.hostname === "static.exercisedb.dev") {
    throw new Error("R2_PUBLIC_BASE_URL must point to the public R2 bucket URL.");
  }
  publicBase.pathname = publicBase.pathname.replace(/\/?$/, "/");
  return { bucket, endpoint, publicBase };
}

export async function migrateExerciseGifs(limit: number | null, destination?: Destination, webpPython?: string) {
  const { rows } = await query<Exercise>(
    `SELECT id, name, gif_url FROM exercises
     WHERE btrim(gif_url) ~* '^https://static[.]exercisedb[.]dev/'
     ORDER BY id LIMIT $1`,
    [limit],
  );
  if (!destination || !rows.length) return { selected: rows.length, migrated: 0, skipped: 0, issues: [] };

  await run("aws", ["--version"], { timeout: 10_000 });
  const format = webpPython ? "webp" : "gif";
  const label = webpPython ? "WebP" : "GIF";
  if (webpPython) {
    await run(webpPython, ["-c", 'from PIL import features; assert features.check("webp")'], { timeout: 10_000 });
  }
  const tempDir = await mkdtemp(join(tmpdir(), "fifb-gif-"));
  const sourceFile = join(tempDir, "exercise.gif");
  const bodyFile = join(tempDir, `exercise.${format}`);
  const issues: { id: string; name: string; reason: string }[] = [];
  let migrated = 0;
  let skipped = 0;

  try {
    for (const [index, { id, name, gif_url }] of rows.entries()) {
      if (index && index % 25 === 0) console.error(`Checked ${index}/${rows.length}, moved ${migrated}.`);
      const chunks: Uint8Array[] = [];
      const source = await checkExerciseImage(gif_url.trim(), {
        format: "gif",
        onChunk: (chunk) => chunks.push(chunk),
      });
      if (source.state !== "working") {
        issues.push({ id, name, reason: source.reason });
        continue;
      }

      let bytes: Uint8Array = Buffer.concat(chunks);
      await writeFile(sourceFile, bytes, { mode: 0o600 });
      if (webpPython) {
        try {
          await run(webpPython, ["scripts/data_quality/convert_exercise_gif_to_webp.py", sourceFile, bodyFile], {
            timeout: 90_000,
          });
          bytes = await readFile(bodyFile);
        } catch (error) {
          const reason = error instanceof Error ? error.message : String(error);
          issues.push({ id, name, reason: `WebP conversion failed: ${reason}` });
          continue;
        }
      }
      const digest = createHash("sha256").update(bytes).digest("hex");
      const key = `exercises/${id}/${digest}.${format}`;
      const publicUrl = new URL(key, destination.publicBase).href;

      try {
        await run(
          "aws",
          [
            "s3api",
            "put-object",
            "--endpoint-url",
            destination.endpoint.origin,
            "--region",
            "auto",
            "--bucket",
            destination.bucket,
            "--key",
            key,
            "--body",
            bodyFile,
            "--content-type",
            `image/${format}`,
            "--cache-control",
            "public, max-age=31536000, immutable",
            "--no-cli-pager",
          ],
          { timeout: 90_000, env: { ...process.env, AWS_REQUEST_CHECKSUM_CALCULATION: "when_required" } },
        );
        const publicDigest = createHash("sha256");
        const verified = await checkExerciseImage(publicUrl, {
          format,
          redirect: "error",
          onChunk: (chunk) => publicDigest.update(chunk),
        });
        if (verified.state !== "working") throw new Error(`Public ${label} verification failed: ${verified.reason}`);
        if (publicDigest.digest("hex") !== digest) throw new Error(`Public ${label} differs from uploaded bytes.`);

        const result = await query(
          "UPDATE exercises SET gif_url = $1, updated_at = now() WHERE id = $2 AND gif_url = $3",
          [publicUrl, id, gif_url],
        );
        if (result.rowCount === 1) migrated++;
        else skipped++;
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`Stopped at exercise ${id} after updating ${migrated} GIF URLs. ${reason}`);
      }
    }
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }

  return { selected: rows.length, migrated, skipped, issues };
}

async function main() {
  const { values } = parseArgs({
    options: {
      apply: { type: "boolean" },
      limit: { type: "string" },
      webp: { type: "boolean" },
      python: { type: "string" },
      help: { type: "boolean" },
    },
  });
  if (values.help) {
    console.log("Usage: node dist/scripts/data_quality/migrate_exercise_gifs_to_r2.js [--limit N] [--apply] [--webp]");
    console.log("Run from server/. Default: count eligible rows. Put R2 settings and AWS keys in .env.scripts.");
    console.log("Apply requires AWS CLI. You can also use an existing AWS_PROFILE.");
    console.log("--webp requires Pillow with WebP support. Use --python PATH to select a Python executable.");
    return;
  }
  const limit = values.limit === undefined ? null : Number(values.limit);
  if (limit !== null && (!Number.isSafeInteger(limit) || limit < 1))
    throw new Error("--limit must be a positive integer.");
  const webpPython = values.webp ? (values.python ?? "python3") : undefined;
  const result = await migrateExerciseGifs(limit, values.apply ? r2Destination() : undefined, webpPython);
  console.log(JSON.stringify({ mode: values.apply ? "apply" : "dry-run", ...result }, null, 2));
}

if (require.main === module) {
  main()
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    })
    .finally(closePool);
}
