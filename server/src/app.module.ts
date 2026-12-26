import { RecommendationsModule } from "./modules/recommendations/recommendations.module";
import { TrainingProfilesModule } from "./modules/trainingProfiles/trainingProfiles.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { WorkoutSessionsModule } from "./modules/workoutSessions/workoutSessions.module";
import { WorkoutPlansModule } from "./modules/workoutPlans/workoutPlans.module";
import { FavoritesModule } from "./modules/favorites/favorites.module";
import { Module } from "@nestjs/common";
import { ExercisesModule } from "./modules/exercises/exercises.module";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { AdminModule } from "./modules/admin/admin.module";

@Module({
  imports: [
    TrainingProfilesModule,
    RecommendationsModule,
    NotificationsModule,
    WorkoutSessionsModule,
    WorkoutPlansModule,
    FavoritesModule,
    ExercisesModule,
    AuthModule,
    UsersModule,
    AdminModule,
  ],
})
export class AppModule {}
