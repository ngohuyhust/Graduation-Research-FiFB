# Nhật ký thao tác quản trị

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Sau khi tài khoản bị khóa, Admin cần tra ai đã ra quyết định và dữ liệu đã đổi thế nào.

## Lần theo mã khi đọc trang đầu của nhật ký quản trị

[AdminAuditLogsPage.jsx · AdminAuditLogsPage](../../../../client/src/pages/admin/AdminAuditLogsPage.jsx#L10) → [adminApi.js · auditLogs](../../../../client/src/api/adminApi.js#L12) → [GET /admin/audit-logs](../../../../server/src/modules/admin/admin.routes.ts) → [AuditService.listAuditLogs](../../../../server/src/modules/audit/audit.service.ts#L5) → [AuditRepository.listAuditLogs](../../../../server/src/modules/audit/audit.repository.ts#L32)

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

Admin có thể xem nhật ký trong [Flutter](../../../../mobile/lib/admin/admin_records.dart) và trên web.

## Từ thao tác đến kết quả

1. Tại các thao tác có ghi audit như đổi trạng thái tài khoản, sửa bài hoặc duyệt mẫu gợi ý, service nghiệp vụ thu thập người thực hiện, hành động và đối tượng bị tác động.

2. Repository ghi audit_logs, có thể kèm giá trị cũ/mới, địa chỉ IP và thông tin trình duyệt. Nghiệp vụ có thể ghi nhật ký trong cùng giao dịch với thay đổi chính.

3. Admin mở danh sách qua GET /admin/audit-logs, backend đọc các bản ghi theo bộ lọc và phân trang. Nhật ký này phục vụ việc tra lại quyết định.

## Ví dụ để tự đối chiếu

Khi khóa một tài khoản, tìm hành động `user.locked` theo ID người thực hiện và kiểm tra trạng thái cũ, mới.
