import { Injectable } from "@nestjs/common";
import { UsersService } from "../users/users.service";
import type { UsersQuery, UserStatus } from "../users/users.validation";
import type { Actor } from "../../common/auth.guard";
import type { AuditQuery, DeliveryQuery } from "./admin.validation";
import { AuditService } from "../audit/audit.service";
import { EmailDeliveriesService } from "../emailDeliveries/emailDeliveries.service";

type RequestMeta = { ipAddress?: string; userAgent?: string };

@Injectable()
export class AdminService {
  constructor(
    private readonly users: UsersService,
    private readonly audit: AuditService,
    private readonly emailDeliveries: EmailDeliveriesService,
  ) {}

  listUsers(query: UsersQuery) {
    return this.users.listUsers(query);
  }

  updateUserStatus(actor: Actor, id: string, status: UserStatus, meta: RequestMeta) {
    return this.users.updateUserStatus(actor, id, status, meta);
  }

  listAuditLogs(query: AuditQuery) {
    return this.audit.listAuditLogs(query);
  }

  listEmailDeliveries(query: DeliveryQuery) {
    return this.emailDeliveries.list(query);
  }
}
