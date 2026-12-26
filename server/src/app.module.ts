import { Module } from "@nestjs/common";
import { UsersModule } from "./modules/users/users.module";
import { AdminModule } from "./modules/admin/admin.module";

@Module({
  imports: [UsersModule, AdminModule],
})
export class AppModule {}
