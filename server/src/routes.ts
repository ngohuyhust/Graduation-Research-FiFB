import { Router, type Express } from "express";
import swaggerUi from "swagger-ui-express";
import openapi from "../openapi.json";
import { adminRoutes } from "./modules/admin/admin.routes";
import { authRoutes, mobileAuthRoutes } from "./modules/auth/auth.routes";
import { exerciseTaxonomyRoutes } from "./modules/exerciseTaxonomy/exerciseTaxonomy.routes";
import { adminExercisesRoutes, exercisesRoutes } from "./modules/exercises/exercises.routes";
import { favoritesRoutes } from "./modules/favorites/favorites.routes";
import { notificationsRoutes } from "./modules/notifications/notifications.routes";
import {
  adminRecommendationTemplatesRoutes,
  recommendationsRoutes,
  adaptiveSessionRoutes,
} from "./modules/recommendations/recommendations.routes";
import { trainingProfilesRoutes } from "./modules/trainingProfiles/trainingProfiles.routes";
import { usersRoutes } from "./modules/users/users.routes";
import { workoutPlansRoutes } from "./modules/workoutPlans/workoutPlans.routes";
import { workoutSessionsRoutes } from "./modules/workoutSessions/workoutSessions.routes";
import { sendSuccess } from "./utils/responses";

const shared = Router();
export const v1Only = Router();

shared.use("/admin", adminRoutes);
shared.use("/auth", authRoutes);
shared.use("/exercise-taxonomy", exerciseTaxonomyRoutes);
shared.use("/exercises", exercisesRoutes);
shared.use("/admin/exercises", adminExercisesRoutes);
shared.use("/favorites", favoritesRoutes);
shared.use("/notifications", notificationsRoutes);
shared.use("/users", usersRoutes);
shared.use("/workout-plans", workoutPlansRoutes);
shared.use("/workout-sessions", workoutSessionsRoutes);
shared.use("/admin/recommendation-templates", adminRecommendationTemplatesRoutes);
shared.get("/health", (_req, res) => sendSuccess(res, { status: "ok" }));

v1Only.use("/auth/mobile", mobileAuthRoutes);
v1Only.use("/recommendations", recommendationsRoutes);
v1Only.use("/workout-sessions", adaptiveSessionRoutes);
v1Only.use("/users/me/training-profile", trainingProfilesRoutes);

export function mountRoutes(app: Express) {
  app.get("/api/openapi.json", (_req, res) => res.json(openapi));
  // Resolve relative Swagger assets the same way with or without a trailing slash.
  const docs = swaggerUi
    .generateHTML(openapi, { swaggerOptions: { persistAuthorization: false } })
    .replace("<head>", '<head><base href="/api/docs/">');
  app.get(["/api/docs", "/api/docs/index.html"], (_req, res) => res.send(docs));
  app.use("/api/docs", swaggerUi.serve);
  app.use("/api", shared);
  app.use("/api/v1", shared, v1Only);
}
