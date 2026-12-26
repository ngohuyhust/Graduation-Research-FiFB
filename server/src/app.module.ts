import { RecommendationsModule } from "./modules/recommendations/recommendations.module";
import { Module } from "@nestjs/common";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { AdminModule } from "./modules/admin/admin.module";

@Module({
  imports: [RecommendationsModule, AuthModule, UsersModule, AdminModule],
})
export class AppModule {}
