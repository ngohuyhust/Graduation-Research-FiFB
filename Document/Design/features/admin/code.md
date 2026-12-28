# Khu vực quản trị và phân quyền: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

## Bốn route trong [admin.routes.ts](../../../../server/src/modules/admin/admin.routes.ts)

Cả bốn route đều chạy `requireAuth` rồi `requireRole("admin")`. Các đường dẫn dưới đây dùng được với cả `/api` và `/api/v1`.

| Route | Kiểm tra đầu vào | Hàm xử lý |
| --- | --- | --- |
| `GET /admin/users` | `usersQuerySchema` | [listUsers](../../../../server/src/modules/users/users.service.ts#L23) |
| `PATCH /admin/users/:id/status` | `statusSchema` trước `uuidParam` | [updateUserStatus](../../../../server/src/modules/users/users.service.ts#L39) |
| `GET /admin/audit-logs` | `auditQuerySchema` | [listAuditLogs](../../../../server/src/modules/audit/audit.service.ts#L5) |
| `GET /admin/email-deliveries` | `deliveryQuerySchema` | [list](../../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts#L5) |

Các route duyệt [bài tập](../../../../server/src/modules/exercises/exercises.routes.ts) và [mẫu gợi ý](../../../../server/src/modules/recommendations/recommendations.routes.ts) nằm trong module tương ứng.
