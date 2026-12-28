# Nhật ký thao tác quản trị: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /admin/audit-logs`

[AdminAuditLogsPage.jsx](../../../../client/src/pages/admin/AdminAuditLogsPage.jsx) · [audit.service.ts](../../../../server/src/modules/audit/audit.service.ts) · [admin.routes.ts](../../../../server/src/modules/admin/admin.routes.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../../server/src/routes.ts) và [route Express](../../../../server/src/modules/admin/admin.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [audit.service.ts](../../../../server/src/modules/audit/audit.service.ts)


- [AuditService.listAuditLogs(query)](../../../../server/src/modules/audit/audit.service.ts#L5) — Đổi kết quả {rows,total} của repository thành danh sách items kèm page, limit và totalPages để giao diện phân trang. Gọi [AuditRepository.listAuditLogs](../../../../server/src/modules/audit/audit.repository.ts#L32). Được gọi từ [GET /admin/audit-logs](../../../../server/src/modules/admin/admin.routes.ts).

### [audit.repository.ts](../../../../server/src/modules/audit/audit.repository.ts)

- [AuditPayload](../../../../server/src/modules/audit/audit.repository.ts#L3) — Khai báo trong file: `export interface AuditPayload { actorId?: string; action: string; entityType: string; entityId?: string | number; oldValues?: unknown; newValues?: unknown; ipAddress?: string; userAgent?: string; }`.


- [AuditRepository.createAudit(client, payload)](../../../../server/src/modules/audit/audit.repository.ts#L14) — Dùng client của giao dịch đang mở nếu có, còn lại dùng `db`. Ghép tám giá trị vào INSERT, đổi mã đối tượng sang chuỗi và lưu hai ảnh chụp trước/sau để truy lại thay đổi. Được gọi từ [ExercisesService.updateExercise](../../../../server/src/modules/exercises/exercises.service.ts#L52), [ExercisesService.reviewExercise](../../../../server/src/modules/exercises/exercises.service.ts#L72), [UsersService.updateUserStatus](../../../../server/src/modules/users/users.service.ts#L39).

- [AuditRepository.listAuditLogs({ page, limit, action, entityType, actorId })](../../../../server/src/modules/audit/audit.repository.ts#L32) — Tính số dòng cần bỏ qua từ page và limit. Mỗi bộ lọc thêm một tham số SQL. Cùng điều kiện được dùng để đếm và lấy trang dữ liệu, nối email người thao tác bằng LEFT JOIN rồi sắp mới nhất trước. Được gọi từ [AuditService.listAuditLogs](../../../../server/src/modules/audit/audit.service.ts#L5).

### [audit.validation.ts](../../../../server/src/modules/audit/audit.validation.ts)

- [auditQuerySchema](../../../../server/src/modules/audit/audit.validation.ts#L5) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().max(MAX_INT).default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`
  - `action` — `z.string().optional()`
  - `entityType` — `z.string().optional()`
  - `actorId` — `z.string().uuid().optional()`

- [AuditQuery](../../../../server/src/modules/audit/audit.validation.ts#L13) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `auditQuerySchema`.
