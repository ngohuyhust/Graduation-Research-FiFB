import request from "supertest";
import { createApp } from "../../src/app";
import * as jwtService from "../../src/modules/auth/jwt.service";
import * as usersRepository from "../../src/modules/users/users.repository";
import type { UserRow } from "../../src/modules/users/users.types";
import { ExerciseTaxonomyService } from "../../src/modules/exerciseTaxonomy/exerciseTaxonomy.service";
import { TrainingProfilesService } from "../../src/modules/trainingProfiles/trainingProfiles.service";
import { WorkoutSessionsService } from "../../src/modules/workoutSessions/workoutSessions.service";
import { NotificationsService } from "../../src/modules/notifications/notifications.service";
import { RecommendationsService } from "../../src/modules/recommendations/recommendations.service";
import { routes } from "./routes";

export function checkRoutes(cases: typeof routes) {
  let app: Awaited<ReturnType<typeof createApp>>;
  const roles = ["user", "trainer", "admin"];
  beforeAll(async () => {
    app = await createApp();
    const nest = app.locals.nest;
    jest.spyOn(nest.get(ExerciseTaxonomyService), "list").mockResolvedValue({ items: [] });
    jest.spyOn(nest.get(TrainingProfilesService), "get").mockResolvedValue(null);
    jest.spyOn(nest.get(WorkoutSessionsService), "stats").mockResolvedValue({ totalSessions: 0 });
    jest.spyOn(nest.get(NotificationsService), "markAllRead").mockResolvedValue(undefined);
    jest.spyOn(nest.get(RecommendationsService), "preview").mockResolvedValue({ runId: "fixture" });
    jest.spyOn(nest.get(RecommendationsService), "listTemplates").mockResolvedValue({ items: [] });
  });
  afterAll(async () => {
    jest.restoreAllMocks();
    await app.locals.nest.close();
  });

  for (const [method, path, access, expectedStatus, v1Only] of cases) {
    describe(method.toUpperCase() + " " + path, () => {
      const allowed = access === "authenticated" ? roles : access.split(", ");
      async function check(expected: number, role?: string, state = "active", prefix = "/api/v1") {
        const url = prefix + path.replace(/:\w+/g, "invalid");
        const call = request(app)[method](url);
        if (method === "get" && expectedStatus === 400 && !path.includes(":")) {
          call.query(path.endsWith("/today") ? { weekday: "invalid" } : { page: "invalid" });
        }
        if (method === "post" || method === "patch" || method === "put") {
          call.send(path === "/users/me" ? { fullName: "" } : {});
        }
        if (role) {
          const user = {
            id: "d44b9038-7685-40c5-bb65-c075584c83ac",
            role,
            status: state === "locked" ? "locked" : "active",
            email_verified_at: state === "unverified" ? null : "2026-01-01",
          };
          jest.spyOn(usersRepository, "findById").mockResolvedValue(user as UserRow);
          call.set("Authorization", "Bearer " + jwtService.signAccessToken(user));
        }
        const { status, body } = await call.expect(expected);
        delete body.requestId;
        expect({ status, body }).toMatchSnapshot();
      }

      test("no bearer token", () => check(access === "public" ? expectedStatus : 401));
      if (v1Only) test("absent under /api", () => check(404, undefined, "active", "/api"));
      if (access === "public") return;
      test("locked", () => check(403, allowed[0], "locked"));
      test("unverified", () => check(403, allowed[0], "unverified"));
      for (const role of roles) {
        test(role, () => check(allowed.includes(role) ? expectedStatus : 403, role));
      }
      if (access === "user, trainer, admin") test("unknown role", () => check(403, "unknown"));
    });
  }
}
