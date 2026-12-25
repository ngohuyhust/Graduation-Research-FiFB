import { Body, Controller, Get, Param, Patch, Query, Req, UseGuards } from "@nestjs/common";
import { AuthGuard, Roles } from "../../common/auth.guard";
import type { AuthenticatedRequest } from "../../common/auth.guard";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { AdminService } from "./admin.service";
import { usersQuerySchema, statusSchema, uuidParam, auditQuerySchema, deliveryQuerySchema } from "./admin.validation";
import type { AuditQuery, DeliveryQuery } from "./admin.validation";
import type { UsersQuery, UserStatus } from "../users/users.validation";

@Controller("admin")
@UseGuards(AuthGuard)
@Roles("admin")
export class AdminController {
  constructor(private readonly service: AdminService) {}

  @Get("users")
  async listUsers(@Query(new ZodValidationPipe(usersQuerySchema)) query: UsersQuery) {
    return { success: true, data: await this.service.listUsers(query), message: "OK" };
  }

  @Patch("users/:id/status")
  async updateUserStatus(
    @Req() req: AuthenticatedRequest,
    @Param(new ZodValidationPipe(uuidParam)) { id }: { id: string },
    @Body(new ZodValidationPipe(statusSchema)) body: { status: UserStatus },
  ) {
    return {
      success: true,
      data: await this.service.updateUserStatus(req.auth, id, body.status, {
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      }),
      message: "User status updated",
    };
  }

  @Get("audit-logs")
  async listAuditLogs(@Query(new ZodValidationPipe(auditQuerySchema)) query: AuditQuery) {
    return { success: true, data: await this.service.listAuditLogs(query), message: "OK" };
  }

  @Get("email-deliveries")
  async listEmailDeliveries(@Query(new ZodValidationPipe(deliveryQuerySchema)) query: DeliveryQuery) {
    return { success: true, data: await this.service.listEmailDeliveries(query), message: "OK" };
  }
}
