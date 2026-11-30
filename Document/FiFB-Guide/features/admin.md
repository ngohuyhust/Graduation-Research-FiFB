# Khu vực quản trị và phân quyền

Admin vận hành hệ thống qua các màn quản trị. Mỗi quyết định được module sở hữu dữ liệu kiểm tra và lưu.

## Lần theo mã khi thay trạng thái một tài khoản

[AdminUsersPage.jsx · setStatus](../../../client/src/pages/admin/AdminUsersPage.jsx#L20) → [adminApi.js · updateUserStatus](../../../client/src/api/adminApi.js#L6) → [AdminController.updateUserStatus](../../../server/src/modules/admin/admin.controller.ts#L29) → [AdminService.updateUserStatus](../../../server/src/modules/admin/admin.service.ts#L25) → [UsersService.updateUserStatus](../../../server/src/modules/users/users.service.ts#L49) → [UsersRepository.setStatus](../../../server/src/modules/users/users.repository.ts#L147)

setStatus nhận hai giá trị từ thao tác trên bảng: mã dòng và trạng thái mới. adminApi đưa id vào URL, gửi status trong body. AuthGuard lấy danh tính Admin từ token, pipe kiểm tra UUID và giá trị status; controller bổ sung IP và user-agent. AdminService chuyển nguyên đối số sang UsersService. Trong giao dịch, UsersService dùng kết quả oldUser/user để ghi audit, tạo thông báo, sau cùng trả user công khai. Trang React gọi reload để đọc lại bảng.

```mermaid
sequenceDiagram
    autonumber
    participant UI as AdminUsersPage
    participant P0 as AdminController
    participant P1 as AdminService
    participant P2 as UsersService
    participant P3 as UsersRepository
    participant Store as PostgreSQL
    UI->>P0: PATCH /api/admin/users/:id/status → updateUserStatus()
    P0->>P1: updateUserStatus()
    P1->>P2: updateUserStatus()
    P2->>P3: setStatus()
    P3->>Store: Đọc bản cũ rồi cập nhật trạng thái theo id
    Store-->>P3: Kết quả
    P2->>P2: Ghi audit và thông báo trong cùng giao dịch
    P2-->>P1: user đã qua publicUser
    P0-->>UI: Phản hồi HTTP
```

## Một bộ lọc đi từ URL đến từng dòng trong bảng như thế nào?

Lấy URL của trang quản trị với query `?role=user&status=active&keyword=mai&page=2&limit=20`. Trong phiên bản hiện tại, trang đọc bộ lọc từ URL. Các điều khiển thực sự hiện trên trang là chuyển trang và ba nút đổi trạng thái.

| Điểm dừng trong IDE | Giá trị vào → thao tác → kết quả |
| --- | --- |
| [AdminUsersPage](../../../client/src/pages/admin/AdminUsersPage.jsx#L15) | `useSearchParams` đọc các chuỗi trong URL. `Object.fromEntries(params)` tạo đối tượng tham số. Vì `params` nằm trong danh sách phụ thuộc của `useAsync`, đổi trang bằng `setParams` sẽ tải lại dữ liệu. |
| [adminApi.users](../../../client/src/api/adminApi.js#L5) | Gọi `httpClient.get("/admin/users", { params })`. Axios ghép tiền tố API, tuần tự hóa query và gắn bearer token cho request này. [HTTP client](../../../client/src/api/httpClient.js) |
| [AuthGuard.canActivate](../../../server/src/common/auth.guard.ts#L32) | Kiểm tra token, tải tài khoản hiện hành rồi so quyền với `@Roles("admin")`. User thường bị từ chối trước khi code đọc danh sách chạy. |
| [AdminController.listUsers](../../../server/src/modules/admin/admin.controller.ts#L23) | `@Query` cho pipe đọc query. Schema đổi chuỗi page, limit thành số và kiểm tra role, status. `admin.validation.ts` xuất lại cùng schema mà module users dùng. [Schema gốc](../../../server/src/modules/users/users.validation.ts) |
| [AdminService.listUsers](../../../server/src/modules/admin/admin.service.ts) → [UsersService.listUsers](../../../server/src/modules/users/users.service.ts#L33) | AdminService chuyển query sang service sở hữu dữ liệu tài khoản. UsersService chờ repository lấy trang rồi áp dụng `publicUser` cho từng dòng. |
| [UsersRepository.listUsers](../../../server/src/modules/users/users.repository.ts) | Mảng điều kiện bắt đầu với `deleted_at IS NULL`. Có role, status, keyword mới thêm từng điều kiện. Với ví dụ trên, mảng giá trị lần lượt chứa user, active và %mai%. PostgreSQL so keyword với email hoặc full_name bằng ILIKE. Offset là (2 − 1) × 20 = 20. Câu đếm dùng bộ lọc giống câu lấy dữ liệu, còn câu lấy dữ liệu có thêm LIMIT và OFFSET. |
| [Bảng kết quả](../../../client/src/pages/admin/AdminUsersPage.jsx) | Backend trả `data.items` cùng thông tin phân trang. Interceptor Axios lấy `response.data.data`; `asItems(data)` cấp các dòng cho DataTable và `asPagination(data)` cấp số trang cho Pagination. Nhấn nút khóa gửi một PATCH riêng, sau đó reload mới chạy lại GET này. |

## Người dùng gặp tính năng ở đâu?

React có dashboard, người dùng, bài tập, chứng chỉ, nhật ký, email. Flutter cho Admin đăng nhập và có shell riêng với thông tin tài khoản; các màn nghiệp vụ quản trị chi tiết chủ yếu ở React.

## Từ thao tác đến kết quả

1. Khi vào route quản trị, React kiểm tra vai trò để hiển thị đúng trang. Backend cũng kiểm tra phiên và vai trò admin khi nhận yêu cầu.

2. Ví dụ Admin lọc người dùng rồi đổi trạng thái. AdminController giao việc cho nghiệp vụ người dùng, nơi cập nhật tài khoản, ghi audit và tạo thông báo.

3. Duyệt chứng chỉ đi qua nghiệp vụ chứng chỉ. Duyệt bài có controller quản trị trong module exercises. Hai màn xem audit và lịch sử email đọc dữ liệu từ hai nguồn riêng.

## Ví dụ để tự đối chiếu

Kiểm tra một quyết định duyệt chứng chỉ theo ba phía: trang Admin có trạng thái mới, Trainer thấy thông báo, audit có hành động tương ứng.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /admin/users`
- `PATCH /admin/users/:id/status`
- `GET /admin/certificates`
- `PATCH /admin/certificates/:id/review`
- `GET /admin/audit-logs`
- `GET /admin/email-deliveries`

[admin](../../../client/src/pages/admin) · [app_shell.dart](../../../mobile/lib/shell/app_shell.dart) · [admin.controller.ts](../../../server/src/modules/admin/admin.controller.ts) · [admin.service.ts](../../../server/src/modules/admin/admin.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [admin.module.ts](../../../server/src/modules/admin/admin.module.ts)

**AdminModule**. Dùng module `EmailDeliveriesModule`, `AuditModule`, `HttpModule`, `UsersModule`, `TrainerCertificatesModule`. Nhận request qua `AdminController`. Nest khởi tạo `AdminService`. Cho module khác dùng `AdminService`.

### [admin.controller.ts](../../../server/src/modules/admin/admin.controller.ts)

**AdminController** · `@Controller("admin")` `@UseGuards(AuthGuard)` `@Roles("admin")`

- [AdminController.constructor(service)](../../../server/src/modules/admin/admin.controller.ts#L22) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [AdminController.listUsers(query)](../../../server/src/modules/admin/admin.controller.ts#L24) — Nest ánh xạ `@Get("users")` tới phương thức này. Dữ liệu đi qua `usersQuerySchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [AdminService.listUsers](../../../server/src/modules/admin/admin.service.ts#L21).

- [AdminController.updateUserStatus(req, { id }, body)](../../../server/src/modules/admin/admin.controller.ts#L29) — Nest ánh xạ `@Patch("users/:id/status")` tới phương thức này. Dữ liệu đi qua `uuidParam`, `statusSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [AdminService.updateUserStatus](../../../server/src/modules/admin/admin.service.ts#L25).

- [AdminController.listCertificates(query)](../../../server/src/modules/admin/admin.controller.ts#L45) — Nest ánh xạ `@Get("certificates")` tới phương thức này. Dữ liệu đi qua `certificateQuerySchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [AdminService.listCertificates](../../../server/src/modules/admin/admin.service.ts#L29).

- [AdminController.reviewCertificate(req, { id }, body)](../../../server/src/modules/admin/admin.controller.ts#L50) — Nest ánh xạ `@Patch("certificates/:id/review")` tới phương thức này. Dữ liệu đi qua `uuidParam`, `certificateReviewDecisionSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [AdminService.reviewCertificate](../../../server/src/modules/admin/admin.service.ts#L33).

- [AdminController.listAuditLogs(query)](../../../server/src/modules/admin/admin.controller.ts#L66) — Nest ánh xạ `@Get("audit-logs")` tới phương thức này. Dữ liệu đi qua `auditQuerySchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [AdminService.listAuditLogs](../../../server/src/modules/admin/admin.service.ts#L37).

- [AdminController.listEmailDeliveries(query)](../../../server/src/modules/admin/admin.controller.ts#L71) — Nest ánh xạ `@Get("email-deliveries")` tới phương thức này. Dữ liệu đi qua `deliveryQuerySchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [AdminService.listEmailDeliveries](../../../server/src/modules/admin/admin.service.ts#L41).

### [admin.service.ts](../../../server/src/modules/admin/admin.service.ts)

- [RequestMeta](../../../server/src/modules/admin/admin.service.ts#L10) — Khai báo trong file: `type RequestMeta = { ipAddress?: string; userAgent?: string }`.

- [AdminService.constructor(users, certificates, audit, emailDeliveries)](../../../server/src/modules/admin/admin.service.ts#L14) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `users`, `certificates`, `audit`, `emailDeliveries`.

- [AdminService.listUsers(query)](../../../server/src/modules/admin/admin.service.ts#L21) — Chuyển các đối số tới module sở hữu nghiệp vụ và trả kết quả về controller. Gọi [UsersService.listUsers](../../../server/src/modules/users/users.service.ts#L33). Được gọi từ [AdminController.listUsers](../../../server/src/modules/admin/admin.controller.ts#L24).

- [AdminService.updateUserStatus(actor, id, status, meta)](../../../server/src/modules/admin/admin.service.ts#L25) — Chuyển các đối số tới module sở hữu nghiệp vụ và trả kết quả về controller. Gọi [UsersService.updateUserStatus](../../../server/src/modules/users/users.service.ts#L49). Được gọi từ [AdminController.updateUserStatus](../../../server/src/modules/admin/admin.controller.ts#L29).

- [AdminService.listCertificates(query)](../../../server/src/modules/admin/admin.service.ts#L29) — Chuyển các đối số tới module sở hữu nghiệp vụ và trả kết quả về controller. Gọi [TrainerCertificatesService.listAll](../../../server/src/modules/trainerCertificates/trainerCertificates.service.ts#L37). Được gọi từ [AdminController.listCertificates](../../../server/src/modules/admin/admin.controller.ts#L45).

- [AdminService.reviewCertificate(actor, id, decision, meta)](../../../server/src/modules/admin/admin.service.ts#L33) — Chuyển các đối số tới module sở hữu nghiệp vụ và trả kết quả về controller. Gọi [TrainerCertificatesService.review](../../../server/src/modules/trainerCertificates/trainerCertificates.service.ts#L42). Được gọi từ [AdminController.reviewCertificate](../../../server/src/modules/admin/admin.controller.ts#L50).

- [AdminService.listAuditLogs(query)](../../../server/src/modules/admin/admin.service.ts#L37) — Chuyển các đối số tới module sở hữu nghiệp vụ và trả kết quả về controller. Gọi [AuditService.listAuditLogs](../../../server/src/modules/audit/audit.service.ts#L10). Được gọi từ [AdminController.listAuditLogs](../../../server/src/modules/admin/admin.controller.ts#L66).

- [AdminService.listEmailDeliveries(query)](../../../server/src/modules/admin/admin.service.ts#L41) — Chuyển các đối số tới module sở hữu nghiệp vụ và trả kết quả về controller. Gọi [EmailDeliveriesService.list](../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts#L10). Được gọi từ [AdminController.listEmailDeliveries](../../../server/src/modules/admin/admin.controller.ts#L71).

### [admin.validation.ts](../../../server/src/modules/admin/admin.validation.ts)

- [export](../../../server/src/modules/admin/admin.validation.ts#L2) — Dùng lại khai báo từ module khác: `export { usersQuerySchema, statusSchema } from "../users/users.validation";`.

- [export](../../../server/src/modules/admin/admin.validation.ts#L3) — Dùng lại khai báo từ module khác: `export { uuidParamSchema as uuidParam } from "../../common/zod-validation.pipe";`.

- [export](../../../server/src/modules/admin/admin.validation.ts#L4) — Dùng lại khai báo từ module khác: `export { certificateQuerySchema, reviewDecisionSchema as certificateReviewDecisionSchema, } from "../trainerCertificates/trainerCertificates.validation";`.

- [export](../../../server/src/modules/admin/admin.validation.ts#L8) — Dùng lại khai báo từ module khác: `export { auditQuerySchema } from "../audit/audit.validation";`.

- [export](../../../server/src/modules/admin/admin.validation.ts#L9) — Dùng lại khai báo từ module khác: `export { deliveryQuerySchema } from "../emailDeliveries/emailDeliveries.validation";`.

- [CertificateQuery](../../../server/src/modules/admin/admin.validation.ts#L14) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `certificateQuerySchema`.

- [CertificateDecision](../../../server/src/modules/admin/admin.validation.ts#L15) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `reviewDecisionSchema`.

- [AuditQuery](../../../server/src/modules/admin/admin.validation.ts#L16) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `auditQuerySchema`.

- [DeliveryQuery](../../../server/src/modules/admin/admin.validation.ts#L17) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `deliveryQuerySchema`.

[Về mục lục dự án](../README.md)
