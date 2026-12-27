# Khu vực quản trị và phân quyền

Admin vận hành hệ thống qua các màn quản trị. Mỗi quyết định được module sở hữu dữ liệu kiểm tra và lưu.

## Lần theo mã khi thay trạng thái một tài khoản

[AdminUsersPage.jsx · setStatus](../../../client/src/pages/admin/AdminUsersPage.jsx#L20) → [adminApi.js · updateUserStatus](../../../client/src/api/adminApi.js#L6) → [PATCH /admin/users/:id/status](../../../server/src/modules/admin/admin.routes.ts) → [UsersService.updateUserStatus](../../../server/src/modules/users/users.service.ts#L39) → [UsersRepository.setStatus](../../../server/src/modules/users/users.repository.ts#L139)

setStatus nhận hai giá trị từ thao tác trên bảng: mã dòng và trạng thái mới. adminApi đưa id vào URL, gửi status trong body. requireAuth lấy danh tính Admin từ token, route kiểm tra status rồi UUID; route bổ sung IP và user-agent. Trong giao dịch, UsersService dùng kết quả oldUser/user để ghi audit, tạo thông báo, sau cùng trả user công khai. Trang React gọi reload để đọc lại bảng.

```mermaid
sequenceDiagram
    autonumber
    participant UI as AdminUsersPage
    participant P0 as AdminRoutes
    participant P2 as UsersService
    participant P3 as UsersRepository
    participant Store as PostgreSQL
    UI->>P0: PATCH /api/admin/users/:id/status → updateUserStatus()
    P0->>P2: updateUserStatus()
    P2->>P3: setStatus()
    P3->>Store: Đọc bản cũ rồi cập nhật trạng thái theo id
    Store-->>P3: Kết quả
    P2->>P2: Ghi audit và thông báo trong cùng giao dịch
    P2-->>P0: user đã qua publicUser
    P0-->>UI: Phản hồi HTTP
```

## Một bộ lọc đi từ URL đến từng dòng trong bảng như thế nào?

Lấy URL của trang quản trị với query `?role=user&status=active&keyword=mai&page=2&limit=20`. Trong phiên bản hiện tại, trang đọc bộ lọc từ URL. Các điều khiển thực sự hiện trên trang là chuyển trang và ba nút đổi trạng thái.

| Điểm dừng trong IDE | Giá trị vào → thao tác → kết quả |
| --- | --- |
| [AdminUsersPage](../../../client/src/pages/admin/AdminUsersPage.jsx#L15) | `useSearchParams` đọc các chuỗi trong URL. `Object.fromEntries(params)` tạo đối tượng tham số. Vì `params` nằm trong danh sách phụ thuộc của `useAsync`, đổi trang bằng `setParams` sẽ tải lại dữ liệu. |
| [adminApi.users](../../../client/src/api/adminApi.js#L5) | Gọi `httpClient.get("/admin/users", { params })`. Axios ghép tiền tố API, tuần tự hóa query và gắn bearer token cho request này. [HTTP client](../../../client/src/api/httpClient.js) |
| [requireAuth](../../../server/src/middlewares/auth.ts#L40) | Kiểm tra token, tải tài khoản hiện hành rồi so quyền với `requireRole("admin")`. User thường bị từ chối trước khi code đọc danh sách chạy. |
| [GET /admin/users](../../../server/src/modules/admin/admin.routes.ts) | Route gọi `usersQuerySchema.parse(req.query)`. Schema đổi chuỗi page, limit thành số và kiểm tra role, status. [Schema gốc](../../../server/src/modules/users/users.validation.ts) |
| [UsersService.listUsers](../../../server/src/modules/users/users.service.ts#L23) | UsersService chờ repository lấy trang rồi áp dụng `publicUser` cho từng dòng. |
| [UsersRepository.listUsers](../../../server/src/modules/users/users.repository.ts#L111) | Mảng điều kiện bắt đầu với `deleted_at IS NULL`. Có role, status, keyword mới thêm từng điều kiện. Với ví dụ trên, mảng giá trị lần lượt chứa user, active và %mai%. PostgreSQL so keyword với email hoặc full_name bằng ILIKE. Offset là (2 − 1) × 20 = 20. Câu đếm dùng bộ lọc giống câu lấy dữ liệu, còn câu lấy dữ liệu có thêm LIMIT và OFFSET. |
| [Bảng kết quả](../../../client/src/pages/admin/AdminUsersPage.jsx) | Backend trả `data.items` cùng thông tin phân trang. Interceptor Axios lấy `response.data.data`; `asItems(data)` cấp các dòng cho DataTable và `asPagination(data)` cấp số trang cho Pagination. Nhấn nút khóa gửi một PATCH riêng, sau đó reload mới chạy lại GET này. |

## Kiểm tra quyền và giao dịch

Trong [màn quản trị Flutter](../../../mobile/lib/admin/admin_records.dart), Admin có thể xem tài khoản và nhật ký. Với cùng access token, tài khoản vừa bị khóa sẽ nhận 403 ngay ở request kế tiếp. Khi ghi audit hoặc thông báo thất bại, giao dịch đổi trạng thái phải rollback. Xem [test HTTP](../../../server/tests/users-admin.http.test.ts) và [test transaction](../../../server/tests/users.transactions.test.ts).

## Bốn route trong [admin.routes.ts](../../../server/src/modules/admin/admin.routes.ts)

Cả bốn route đều chạy `requireAuth` rồi `requireRole("admin")`. Các đường dẫn dưới đây dùng được với cả `/api` và `/api/v1`.

| Route | Kiểm tra đầu vào | Hàm xử lý |
| --- | --- | --- |
| `GET /admin/users` | `usersQuerySchema` | [listUsers](../../../server/src/modules/users/users.service.ts#L23) |
| `PATCH /admin/users/:id/status` | `statusSchema` trước `uuidParam` | [updateUserStatus](../../../server/src/modules/users/users.service.ts#L39) |
| `GET /admin/audit-logs` | `auditQuerySchema` | [listAuditLogs](../../../server/src/modules/audit/audit.service.ts#L5) |
| `GET /admin/email-deliveries` | `deliveryQuerySchema` | [list](../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts#L5) |

Các route duyệt [bài tập](../../../server/src/modules/exercises/exercises.routes.ts) và [mẫu gợi ý](../../../server/src/modules/recommendations/recommendations.routes.ts) nằm trong module tương ứng.
