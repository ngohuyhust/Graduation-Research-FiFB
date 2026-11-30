# Nhật ký thao tác quản trị

Sau khi tài khoản bị khóa, Admin cần tra ai đã ra quyết định và dữ liệu đã đổi thế nào.

## Lần theo mã khi đọc trang đầu của nhật ký quản trị

[AdminAuditLogsPage.jsx · AdminAuditLogsPage](../../../client/src/pages/admin/AdminAuditLogsPage.jsx#L10) → [adminApi.js · auditLogs](../../../client/src/api/adminApi.js#L12) → [AdminController.listAuditLogs](../../../server/src/modules/admin/admin.controller.ts#L66) → [AdminService.listAuditLogs](../../../server/src/modules/admin/admin.service.ts#L37) → [AuditService.listAuditLogs](../../../server/src/modules/audit/audit.service.ts#L10) → [AuditRepository.listAuditLogs](../../../server/src/modules/audit/audit.repository.ts#L38)

useAsync gọi adminApi.auditLogs với page=1 và limit=50. Pipe Zod đổi query string thành số, kiểm tra miền giá trị. Với trang đầu, offset bằng 0. Repository dùng cùng mệnh đề WHERE cho câu đếm và câu đọc, tránh tình trạng danh sách đã lọc nhưng tổng vẫn tính mọi dòng. AuditService đổi rows thành items. React dùng asItems(data).map để vẽ action, đối tượng, người thực hiện và thời gian; lỗi tải sẽ đưa reload vào ErrorState. Đường ghi bắt đầu bên service tạo quyết định, ví dụ TrainerCertificatesService.review truyền cùng client giao dịch vào createAudit. Vì vậy trang này chỉ đọc, không sinh thêm nhật ký mỗi lần mở.

```mermaid
sequenceDiagram
    autonumber
    participant UI as AdminAuditLogsPage
    participant P0 as AdminController
    participant P1 as AdminService
    participant P2 as AuditService
    participant P3 as AuditRepository
    participant Store as PostgreSQL
    UI->>P0: GET /api/admin/audit-logs → listAuditLogs()
    P0->>P1: listAuditLogs()
    P1->>P2: listAuditLogs()
    P2->>P3: listAuditLogs()
    P3->>Store: Đếm audit_logs rồi lấy trang kèm actor_email
    Store-->>P3: Kết quả
    P3-->>P2: rows và total
    P2-->>P1: items, page, limit, total, totalPages
    P1-->>P0: Trang nhật ký
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Màn đọc nhật ký nằm trên React Admin. Flutter mới có khung điều hướng Admin, chưa có màn đọc dữ liệu audit tương đương.

## Từ thao tác đến kết quả

1. Tại các thao tác có ghi audit như đổi trạng thái tài khoản, sửa bài hoặc duyệt chứng chỉ, service nghiệp vụ thu thập người thực hiện, hành động và đối tượng bị tác động.

2. Repository ghi audit_logs, có thể kèm giá trị cũ/mới, địa chỉ IP và thông tin trình duyệt. Nghiệp vụ có thể ghi nhật ký trong cùng giao dịch với thay đổi chính.

3. Admin mở danh sách qua GET /admin/audit-logs, backend đọc các bản ghi theo bộ lọc và phân trang. Nhật ký này phục vụ việc tra lại quyết định.

## Ví dụ để tự đối chiếu

Một lần duyệt chứng chỉ thành công có thể tạo cả hành động xác minh Trainer và hành động duyệt chứng chỉ. Đây là hai đối tượng nghiệp vụ khác nhau.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /admin/audit-logs`

[AdminAuditLogsPage.jsx](../../../client/src/pages/admin/AdminAuditLogsPage.jsx) · [trainerCertificates.service.ts](../../../server/src/modules/trainerCertificates/trainerCertificates.service.ts) · [audit.service.ts](../../../server/src/modules/audit/audit.service.ts) · [admin.controller.ts](../../../server/src/modules/admin/admin.controller.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [audit.module.ts](../../../server/src/modules/audit/audit.module.ts)

**AuditModule**. Dùng module `DatabaseModule`. Nest khởi tạo `AuditRepository`, `AuditService`. Cho module khác dùng `AuditRepository`, `AuditService`.

### [audit.service.ts](../../../server/src/modules/audit/audit.service.ts)

- [AuditService.constructor(repository)](../../../server/src/modules/audit/audit.service.ts#L8) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `repository`.

- [AuditService.listAuditLogs(query)](../../../server/src/modules/audit/audit.service.ts#L10) — Đổi kết quả {rows,total} của repository thành danh sách items kèm page, limit và totalPages để giao diện phân trang. Gọi [AuditRepository.listAuditLogs](../../../server/src/modules/audit/audit.repository.ts#L38). Được gọi từ [AdminService.listAuditLogs](../../../server/src/modules/admin/admin.service.ts#L37).

### [audit.repository.ts](../../../server/src/modules/audit/audit.repository.ts)

- [AuditPayload](../../../server/src/modules/audit/audit.repository.ts#L5) — Khai báo trong file: `export interface AuditPayload { actorId?: string; action: string; entityType: string; entityId?: string | number; oldValues?: unknown; newValues?: unknown; ipAddress?: string; userAgent?: string; }`.

- [AuditRepository.constructor(db)](../../../server/src/modules/audit/audit.repository.ts#L18) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`.

- [AuditRepository.createAudit(client, payload)](../../../server/src/modules/audit/audit.repository.ts#L20) — Dùng client của giao dịch đang mở nếu có, còn lại dùng DatabaseService. Ghép tám giá trị vào INSERT, đổi mã đối tượng sang chuỗi và lưu hai ảnh chụp trước/sau để truy lại thay đổi. Được gọi từ [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L51), [ExercisesService.reviewExercise](../../../server/src/modules/exercises/exercises.service.ts#L71), [TrainerCertificatesService.review](../../../server/src/modules/trainerCertificates/trainerCertificates.service.ts#L42), [UsersService.updateUserStatus](../../../server/src/modules/users/users.service.ts#L49).

- [AuditRepository.listAuditLogs({ page, limit, action, entityType, actorId })](../../../server/src/modules/audit/audit.repository.ts#L38) — Tính số dòng cần bỏ qua từ page và limit. Mỗi bộ lọc thêm một tham số SQL. Cùng điều kiện được dùng để đếm và lấy trang dữ liệu, nối email người thao tác bằng LEFT JOIN rồi sắp mới nhất trước. Được gọi từ [AuditService.listAuditLogs](../../../server/src/modules/audit/audit.service.ts#L10).

### [audit.validation.ts](../../../server/src/modules/audit/audit.validation.ts)

- [auditQuerySchema](../../../server/src/modules/audit/audit.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`
  - `action` — `z.string().optional()`
  - `entityType` — `z.string().optional()`
  - `actorId` — `z.string().uuid().optional()`

- [AuditQuery](../../../server/src/modules/audit/audit.validation.ts#L12) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `auditQuerySchema`.

[Về mục lục dự án](../README.md)
