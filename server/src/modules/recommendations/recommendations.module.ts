import { Module } from "@nestjs/common";
import { HttpModule } from "../../common/http.module";
import { AuditModule } from "../audit/audit.module";
import { DatabaseModule } from "../../db/database.module";
import { TrainingProfilesModule } from "../trainingProfiles/trainingProfiles.module";
import { WorkoutPlansModule } from "../workoutPlans/workoutPlans.module";
import { RecommendationsService } from "./recommendations.service";
import { AdaptiveSessionService } from "./adaptive-session.service";
import {
  RecommendationsController,
  AdaptiveSessionController,
  AdminRecommendationTemplatesController,
} from "./recommendations.controller";
@Module({
  imports: [HttpModule, AuditModule, DatabaseModule, TrainingProfilesModule, WorkoutPlansModule],
  providers: [RecommendationsService, AdaptiveSessionService],
  controllers: [RecommendationsController, AdaptiveSessionController, AdminRecommendationTemplatesController],
})
export class RecommendationsModule {}
