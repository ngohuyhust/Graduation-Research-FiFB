# FiFB

FiFB is a fitness platform built with Flutter, Express 4, TypeScript, PostgreSQL, Redis and Socket.IO.
The current direction is a Flutter mobile-first beginner fitness app with User/Admin
roles and a rule-based recommendation engine. See
[the final development plan](Document/FiFB_Final_Development_Plan.md).
The backend no longer serves trainer profiles, certificates, reviews, connections or chat.
Their database tables are kept; the matching pages in the React client no longer work.

## Features

- JWT authentication, email verification and roles
- Exercise library, taxonomy, favorites, and workout plans
- Workout tracking with set/rep/weight logs, volume, streaks, and exercise progression
- Real-time notifications and unread badge
- Redis/Upstash response caching and distributed rate limiting
- Docker, Render blueprint, and GitHub Actions workflows

## Architecture

```mermaid
flowchart LR
  Flutter[Flutter] -->|/api/v1| API[Express 4 + TypeScript]
  Client[Legacy React] -->|/api| API
  Client <-->|Socket.IO| Socket[Realtime layer]
  API --> DB[(PostgreSQL)]
  API --> Redis[(Redis / Upstash)]
  Socket --> API
  API --> Email[Resend]
```

The application code lives in:

```text
server/
client/
mobile/  # Flutter app for Android, iOS and Web
```

[server/src/app.ts](server/src/app.ts) applies shared middleware, mounts the routes and
Swagger UI, then handles unknown routes and errors. [server/src/routes.ts](server/src/routes.ts)
mounts 59 shared routes under both `/api` and `/api/v1`. Another 13 routes are versioned only.

| Feature | Route prefixes relative to the API base |
| --- | --- |
| Authentication | `/auth`, `/auth/mobile` (v1 only) |
| Accounts | `/users`, `/users/me/training-profile` (v1 only) |
| Exercise library | `/exercises`, `/exercise-taxonomy`, `/favorites` |
| Training | `/workout-plans`, `/workout-sessions` |
| Recommendations | `/recommendations` and adaptive workout routes (v1 only) |
| Administration | `/admin/users`, `/admin/audit-logs`, `/admin/email-deliveries`, `/admin/exercises`, `/admin/recommendation-templates` |
| Notifications | `/notifications` |

Routes apply authentication and role checks before Zod validation. Services and repositories
export functions. Transactional writes use the client supplied by `db.withTransaction`.
HTTP and Socket.IO share JWT verification and user lookup. Redis stores auth sessions with
an in-memory fallback outside production. Email delivery history lives in the server process.

### API access

Flutter uses `/api/v1`. Render checks `/api/v1/health`. Shared routes use the same handlers
and authentication rate limiter on both prefixes. Unsupported versions return the standard 404 envelope.

- Swagger UI: `http://localhost:4000/api/docs`
- OpenAPI JSON: `http://localhost:4000/api/openapi.json`
- Versioned health: `http://localhost:4000/api/v1/health`

Swagger UI reads [server/openapi.json](server/openapi.json). Update this static file when the API contract changes. It documents bearer authentication, refresh cookies, roles and response envelopes.
Endpoint-specific response `data` is still described by the existing API contract rather than
fully typed OpenAPI schemas. Field names retain the current contract during the migration.
Browser refresh cookies are scoped to `/api/auth` or `/api/v1/auth` according to the login route.
Flutter native authentication uses `/api/v1/auth/mobile` with OS secure refresh-token
storage. Device management and per-device revocation UI remain follow-up work.

### Phase 2: Flutter foundation (weeks 3–4)

`mobile/` contains the Flutter app with registration, email verification, login,
password reset, session restoration and separate User/Admin navigation. Navigation
uses a bottom bar on phones and a rail/sidebar on larger screens. Account details
and logout work. Weeks 5–6 add onboarding, an editable training profile, exercise
search/filtering, exercise details and favorites. Weeks 7–8 add the Flutter plan
editor, archive/restore and a weekly scheduled Today Workout preview. Weeks 9–10
include the live logger, rest timer, session history/resume and a durable queue for
sets recorded offline; starting a session still needs the server. The app also has
workout recommendations and Admin screens for exercise review, accounts, audit logs,
program templates and exercise taxonomy. Apply migrations through V8 before running it.

See [Flutter setup and checks](mobile/README.md). Flutter Web runs on port 5174;
add that origin to the backend CORS settings. Native apps use secure token storage,
while Web uses the existing HTTP-only cookie flow. CI checks Flutter analysis,
tests, Web build and debug APK build.

Backend source, CLI scripts, Jest tests and tooling configuration are TypeScript. `npm run build`
produces `server/dist/server.js` and compiled commands under `server/dist/scripts/`;
`npm run typecheck` checks application and tests. The client continues to use React.
After direct exercise data cleanup, run `node dist/scripts/data_quality/clear_exercise_cache.js`
from `server/` (or inside the API container) to clear the exercise library cache.

The backend keeps the existing module pattern:

```text
Express route -> service -> repository -> PostgreSQL
                    |
                    +-> Redis / Socket.IO
```

## Local Setup

Requirements: Node.js 20+, PostgreSQL, Docker (for Flyway), and optionally Redis.

```powershell
cd server
npm.cmd install
Copy-Item .env.example .env

cd ..\client
npm.cmd install
Copy-Item .env.example .env
```

Edit `server/.env`:

- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `CORS_ORIGIN` (`http://localhost:5173,http://localhost:3000` for local native + Docker Compose frontend)
- Resend values if using email verification/password reset
- Redis or Upstash values if `REDIS_DISABLED=false`

PowerShell blocks `npm.ps1` on this machine, so use `npm.cmd`.

### Database migrations (Flyway)

Docker Compose runs the official Flyway image directly. All current tables, constraints and
indexes are in one migration: server/flyway/sql/V1__initial_schema.sql.
V2 (`V2__optional_body_measurements.sql`) makes gender, height and weight nullable and removes
their defaults. Registration may omit these fields. Existing values are preserved, because
historical defaults cannot reliably be distinguished from values the user entered.
V3 adds private training profiles and preferences. V4 adds an optional weekly
schedule to workout plans, defaulting to an empty schedule for existing plans.
V5 adds session snapshots, scoped retry keys, pause/rest state and deleted-set
tombstones. It snapshots current plans for older sessions without reconstructing
historical plan versions.
The target is public, configured in server/flyway/flyway.conf. The existing cloud schema
has been adopted at baseline V1 after filling its missing V1 tables and indexes.

Copy server/flyway/.env.example to server/flyway/.env and fill in the native Flyway settings:

~~~dotenv
FLYWAY_URL=jdbc:postgresql://HOST:5432/postgres?sslmode=require
FLYWAY_USER=postgres.PROJECT_REF
FLYWAY_PASSWORD='YOUR_DATABASE_PASSWORD'
~~~

For Supabase, use the Session pooler connection from the Connect panel (port 5432).
The password is literal, not URL-encoded, because it is a separate setting. Keep this file local;
Git ignores it. The API continues to use server/.env; migration credentials are separate.

From the repository root, start Flyway:

~~~powershell
docker compose up flyway
~~~

The container checks public.flyway_schema_history and applies pending migrations, then exits
with code 0. V1 is already baselined on the existing cloud database, so its CREATE statements
are skipped. A new empty schema executes V1 normally. A successful migration container is
expected to stop; it is not a web service. No npm build or custom migration scripts are needed.

~~~powershell
docker compose run --rm flyway info
docker compose run --rm flyway validate
~~~

All application objects and foreign keys are created in the selected schema. To run against
the existing isolated test schema instead of public, override both schema settings:

~~~powershell
docker compose run --rm flyway -schemas=fifb_test -defaultSchema=fifb_test migrate
~~~

The test schema reuses existing citext and pg_trgm extensions and stops if they are missing;
it does not install or move shared extensions. The API reads public.

For another existing database, first compare its schema with V1 and fill any missing objects,
then adopt it with a one-time baseline. This records version 1 without executing the CREATE statements:

~~~powershell
docker compose run --rm flyway -schemas=public -defaultSchema=public baseline
~~~

Do not baseline an empty schema. Automatic baseline and clean are disabled.

Keep applied migrations V1–V8 unchanged. For schema changes, add the next versioned SQL file and run
docker compose up flyway. Use the same default-schema placeholder as V1 for all objects.
Leave applied migrations unchanged. Flyway validates checksums, not live structural drift.
Document/DatabaseSQL-v2.txt is a reference snapshot; V1 is the executable initial schema.

Run both applications:

```powershell
# Terminal 1
cd server
npm.cmd run dev

# Terminal 2
cd client
npm.cmd run dev
```

- Native frontend: `http://localhost:5173`
- Docker Compose frontend: `http://localhost:3000`
- Backend API: `http://localhost:4000/api` by default, or the port configured by `server/.env` `PORT`
- Health: `http://localhost:4000/api/v1/health`
- Flutter REST API: `http://localhost:4000/api/v1`

## New API Endpoints

Workout sessions:

- `POST /api/workout-sessions`
- `GET /api/workout-sessions`
- `GET /api/workout-sessions/stats`
- `GET /api/workout-sessions/progression/:exerciseId`
- `GET /api/workout-sessions/:id`
- `PATCH /api/workout-sessions/:id`
- `POST /api/workout-sessions/:id/logs`

Socket events:

- `notification:new`, `notification:count`

All remaining API response formats are unchanged.

## Docker

~~~powershell
docker compose up --build
~~~

This starts Flyway, Redis, the API and Vite. The API waits for Flyway to finish successfully.
To run only migrations, use docker compose up flyway. Flyway uses the schema configured in
server/flyway/flyway.conf; the default public target is the same schema used by the API.

Build the production API image independently with:

```powershell
docker build -t fifb-api .\server
docker run --env-file .\server\.env -p 4000:4000 fifb-api
```

## Quality Checks

```powershell
cd server
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
npm.cmd run format:check

cd ..\client
npm.cmd run lint
npm.cmd run build
npm.cmd run format:check
```

For production, run `npm run build` then `npm start` in `server/`. `npm run dev` runs TypeScript
with automatic restarts. Docker builds the compiled backend; rebuild with `docker compose up --build`
after source changes. Existing database/import scripts continue to run directly with Node.

GitHub Actions runs server lint/build/tests, client lint/build, and the same Flyway container against an isolated PostgreSQL service to check V1 and repeated migrations. The Render Blueprint deploys the
`main` branch automatically after those checks pass. Telegram notifications optionally use
`TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.

Backend unit/HTTP tests override service settings before loading `.env`, so they do not connect
to developer Redis, PostgreSQL or Resend. Formatting accepts native Windows and Unix line endings.
CI also checks formatting and TypeScript types, verifies V1/V2 in an isolated schema, and runs
the integration suite against an empty public schema with PostgreSQL and Redis.

To run integration tests locally, provision disposable PostgreSQL and Redis services and migrate
the **local database named `fifb_integration`** with Flyway first. Use separate Flyway credentials;
do not reuse the production migration settings. Then:

```powershell
cd server
$env:FIFB_INTEGRATION_DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:5432/fifb_integration'
$env:FIFB_INTEGRATION_REDIS_URL = 'redis://127.0.0.1:6379/15'
npm.cmd run test:integration
```

The suite refuses remote services and other database names, creates its own uniquely identified
fixtures, and deletes only those fixtures. It verifies migration versions, nullable measurements,
constraints, rollback, Redis session expiry/revocation, and authenticated workout logging,
ownership and volume statistics. It runs separately from `npm test` and requires live services.
