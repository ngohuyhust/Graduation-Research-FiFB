# Nhật ký thao tác quản trị

Sau khi tài khoản bị khóa, Admin cần tra ai đã ra quyết định và dữ liệu đã đổi thế nào.

## Lần theo mã khi đọc trang đầu của nhật ký quản trị

[AdminAuditLogsPage.jsx · AdminAuditLogsPage](../../../client/src/pages/admin/AdminAuditLogsPage.jsx#L10) → [adminApi.js · auditLogs](../../../client/src/api/adminApi.js#L12) → [GET /admin/audit-logs](../../../server/src/modules/admin/admin.routes.ts) → [AuditService.listAuditLogs](../../../server/src/modules/audit/audit.service.ts#L5) → [AuditRepository.listAuditLogs](../../../server/src/modules/audit/audit.repository.ts#L32)

useAsync gọi adminApi.auditLogs với page=1 và limit=50. Schema Zod đổi query string thành số, kiểm tra miền giá trị. Với trang đầu, offset bằng 0. Repository dùng cùng mệnh đề WHERE cho câu đếm và câu đọc, tránh tình trạng danh sách đã lọc nhưng tổng vẫn tính mọi dòng. AuditService đổi rows thành items. React dùng asItems(data).map để vẽ action, đối tượng, người thực hiện và thời gian; lỗi tải sẽ đưa reload vào ErrorState. Đường ghi bắt đầu bên service tạo quyết định, ví dụ UsersService.updateUserStatus truyền cùng client giao dịch vào createAudit. Vì vậy trang này chỉ đọc, không sinh thêm nhật ký mỗi lần mở.

```mermaid
sequenceDiagram
    autonumber
    participant UI as AdminAuditLogsPage
    participant P0 as AdminRoutes
    participant P2 as AuditService
    participant P3 as AuditRepository
    participant Store as PostgreSQL
    UI->>P0: GET /api/admin/audit-logs → listAuditLogs()
    P0->>P2: listAuditLogs()
    P2->>P3: listAuditLogs()
    P3->>Store: Đếm audit_logs rồi lấy trang kèm actor_email
    Store-->>P3: Kết quả
    P3-->>P2: rows và total
    P2-->>P0: items, page, limit, total, totalPages
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Admin có thể xem nhật ký trong [Flutter](../../../mobile/lib/admin/admin_records.dart) và trên web.

## Từ thao tác đến kết quả

1. Tại các thao tác có ghi audit như đổi trạng thái tài khoản, sửa bài hoặc duyệt mẫu gợi ý, service nghiệp vụ thu thập người thực hiện, hành động và đối tượng bị tác động.

2. Repository ghi audit_logs, có thể kèm giá trị cũ/mới, địa chỉ IP và thông tin trình duyệt. Nghiệp vụ có thể ghi nhật ký trong cùng giao dịch với thay đổi chính.

3. Admin mở danh sách qua GET /admin/audit-logs, backend đọc các bản ghi theo bộ lọc và phân trang. Nhật ký này phục vụ việc tra lại quyết định.

## Ví dụ để tự đối chiếu

Khi khóa một tài khoản, tìm hành động `user.locked` theo ID người thực hiện và kiểm tra trạng thái cũ, mới.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /admin/audit-logs`

[AdminAuditLogsPage.jsx](../../../client/src/pages/admin/AdminAuditLogsPage.jsx) · [audit.service.ts](../../../server/src/modules/audit/audit.service.ts) · [admin.routes.ts](../../../server/src/modules/admin/admin.routes.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../server/src/routes.ts) và [route Express](../../../server/src/modules/admin/admin.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [audit.service.ts](../../../server/src/modules/audit/audit.service.ts)


- [AuditService.listAuditLogs(query)](../../../server/src/modules/audit/audit.service.ts#L5) — Đổi kết quả {rows,total} của repository thành danh sách items kèm page, limit và totalPages để giao diện phân trang. Gọi [AuditRepository.listAuditLogs](../../../server/src/modules/audit/audit.repository.ts#L32). Được gọi từ [GET /admin/audit-logs](../../../server/src/modules/admin/admin.routes.ts).

### [audit.repository.ts](../../../server/src/modules/audit/audit.repository.ts)

- [AuditPayload](../../../server/src/modules/audit/audit.repository.ts#L3) — Khai báo trong file: `export interface AuditPayload { actorId?: string; action: string; entityType: string; entityId?: string | number; oldValues?: unknown; newValues?: unknown; ipAddress?: string; userAgent?: string; }`.


- [AuditRepository.createAudit(client, payload)](../../../server/src/modules/audit/audit.repository.ts#L14) — Dùng client của giao dịch đang mở nếu có, còn lại dùng `db`. Ghép tám giá trị vào INSERT, đổi mã đối tượng sang chuỗi và lưu hai ảnh chụp trước/sau để truy lại thay đổi. Được gọi từ [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L41), [ExercisesService.reviewExercise](../../../server/src/modules/exercises/exercises.service.ts#L61), [UsersService.updateUserStatus](../../../server/src/modules/users/users.service.ts#L39).

- [AuditRepository.listAuditLogs({ page, limit, action, entityType, actorId })](../../../server/src/modules/audit/audit.repository.ts#L32) — Tính số dòng cần bỏ qua từ page và limit. Mỗi bộ lọc thêm một tham số SQL. Cùng điều kiện được dùng để đếm và lấy trang dữ liệu, nối email người thao tác bằng LEFT JOIN rồi sắp mới nhất trước. Được gọi từ [AuditService.listAuditLogs](../../../server/src/modules/audit/audit.service.ts#L5).

### [audit.validation.ts](../../../server/src/modules/audit/audit.validation.ts)

- [auditQuerySchema](../../../server/src/modules/audit/audit.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`
  - `action` — `z.string().optional()`
  - `entityType` — `z.string().optional()`
  - `actorId` — `z.string().uuid().optional()`

- [AuditQuery](../../../server/src/modules/audit/audit.validation.ts#L12) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `auditQuerySchema`.

[Về mục lục dự án](../README.md)
