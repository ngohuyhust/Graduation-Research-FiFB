import { Module } from "@nestjs/common";
import { HttpModule } from "../../common/http.module";
import { DatabaseModule } from "../../db/database.module";
import { RecommendationsService } from "./recommendations.service";
import { AdaptiveSessionService } from "./adaptive-session.service";
import {
  RecommendationsController,
  AdaptiveSessionController,
  AdminRecommendationTemplatesController,
} from "./recommendations.controller";
@Module({
  imports: [HttpModule, DatabaseModule],
  providers: [RecommendationsService, AdaptiveSessionService],
  controllers: [RecommendationsController, AdaptiveSessionController, AdminRecommendationTemplatesController],
})
export class RecommendationsModule {}
