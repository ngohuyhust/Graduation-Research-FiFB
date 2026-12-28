# FiFB cho người mới

FiFB giúp người tập lên lịch, chọn bài phù hợp với dụng cụ đang có và ghi lại từng buổi tập. Bộ tài liệu này mô tả hành vi đang có trong mã nguồn. Để cài môi trường hoặc đưa app lên iPhone, đọc [Hướng dẫn dự án và iOS](FiFB_Project_and_iOS_Guide.md).

## Theo chân một người dùng

**Trên điện thoại**, Lan [tạo tài khoản và xác minh email](features/auth/spec.md). Ở Home, cô [khai báo dụng cụ, mục tiêu và số buổi muốn tập](features/trainingProfiles/spec.md). Lan có hai cách lập lịch. Cô có thể [tìm bài ở Explore](features/exercises/spec.md) rồi [tự soạn kế hoạch](features/workoutPlans/spec.md), hoặc [xem và chấp nhận lịch do bộ luật đề xuất](features/recommendations/spec.md). Đến ngày đã xếp lịch, Lan mở Today Workout, bắt đầu buổi, nhập từng hiệp, nghỉ và hoàn tất. [Buổi tập và lịch sử](features/workoutSessions/spec.md) giải thích điều gì xảy ra nếu điện thoại mất mạng giữa chừng.

**Ở phía quản trị**, Admin [khóa tài khoản](features/admin/spec.md) rồi [xem lại quyết định trong nhật ký](features/audit/spec.md). Nếu Lan gặp vấn đề ở bước nhận email đăng ký, Admin có thể [tra lần gửi email](features/emailDeliveries/spec.md).

## Một lần bấm Lưu đi qua những đâu?

1. **Giao diện** là màn hình Lan thao tác. Flutter vẽ màn hình điện thoại; React vẽ trang web. Khi Lan chọn ba ngày tập và bấm Lưu, Flutter đóng gói lựa chọn thành dữ liệu.
2. **API** là các địa chỉ để giao diện trao đổi với server. Ví dụ Flutter gửi `PUT /api/v1/users/me/training-profile`. `PUT` cho biết muốn ghi cả hồ sơ; `me` nghĩa là chủ của phiên đăng nhập.
3. **Backend Express** nhận yêu cầu. Router chọn đúng chức năng, bộ kiểm tra quyền xác định ai đang gọi, bộ kiểm tra dữ liệu xem đầu vào hợp lệ, rồi service áp dụng quy tắc nghiệp vụ. Ví dụ, số phút tập phải nằm trong khoảng cho phép và các mã dụng cụ phải tồn tại.
4. **PostgreSQL** là nơi giữ dữ liệu lâu dài. Backend dùng SQL để đọc hoặc ghi. Nhiều module đặt các câu lệnh này trong repository. Khi nhiều thay đổi phải thành công cùng nhau, chúng được thực hiện trong một *giao dịch*: nếu một bước ghi thất bại thì các bước còn lại của giao dịch được hoàn tác.
5. **Phản hồi** quay về giao diện. App hiển thị hồ sơ đã lưu hoặc lý do thất bại. Khi mở lại, app đọc hồ sơ theo tài khoản. Riêng màn ghi buổi tập còn có nháp và hàng đợi trên thiết bị để phục hồi thay đổi đang gửi.

## Từ vựng để đọc các trang tính năng

| Từ trong code | Cách hiểu trong FiFB |
| --- | --- |
| User / Trainer / Admin | Người tập / huấn luyện viên / người quản trị. Vai trò quyết định thao tác được phép. |
| ID, token, OTP | ID xác định một đối tượng như bài tập. Token cho server biết phiên đăng nhập. OTP là mã dùng một lần để xác minh email. |
| GET, POST, PUT, PATCH, DELETE | Các kiểu yêu cầu API để đọc, gửi thao tác hoặc tạo mới, ghi đầy đủ, cập nhật một phần và xóa. Từng module giải thích ý nghĩa thực tế, ví dụ DELETE một plan sẽ lưu trữ plan. |
| Plan, session, set, reps | Kế hoạch dự kiến, một buổi tập thực tế, một hiệp trong buổi đó và số lần lặp động tác trong hiệp. |
| Cache, Socket.IO, push | Cache là bản dữ liệu giữ để đọc nhanh. Socket.IO là kênh trao đổi sự kiện khi có kết nối. Push là thông báo do hệ điều hành nhận; luồng thông báo FiFB hiện dùng API và Socket.IO. |
| Phân trang | Chia danh sách dài thành nhiều lần tải. Ví dụ trang đầu của Explore chỉ chứa một phần thư viện bài. |

## Cách đọc code trong IDE

Mở [Auth](features/auth/spec.md) nếu muốn theo **một giá trị**. Tìm mục “Từ ký tự trong ô Email đến lúc nhận OTP”, rồi mở lần lượt các liên kết theo thứ tự. Trước khi bấm gửi, email ở `TextEditingController`; trên đường truyền, nó là một field JSON; vào backend, nó đi qua schema rồi mới được chuẩn hóa và dùng để tra tài khoản. Mở [Admin](features/admin/spec.md) nếu muốn theo **một truy vấn** từ URL qua bộ kiểm tra quyền, điều kiện SQL, phân trang và quay lại bảng React. Với [Workout sessions](features/workoutSessions/spec.md), hãy theo cùng một `clientOperationId` qua hai lần gửi để hiểu cách khôi phục sau khi mất phản hồi.

### Từ request đến dữ liệu

Ví dụ, khi Admin mở nhật ký, [router quản trị](../../server/src/modules/admin/admin.routes.ts) kiểm tra quyền và phân tích query rồi gọi thẳng [audit service](../../server/src/modules/audit/audit.service.ts). [Audit repository](../../server/src/modules/audit/audit.repository.ts) chạy SQL và trả các dòng cùng tổng số bản ghi. Service phân trang trước khi route gửi JSON.

```mermaid
flowchart LR
    A[GET /api/v1/admin/audit-logs] --> B[requireAuth]
    B --> C[requireRole admin]
    C --> D[auditQuerySchema.parse]
    D --> E[auditService.listAuditLogs]
    E --> F[auditRepository.listAuditLogs]
    F --> G[(PostgreSQL)]
```

- **Ai được gọi?** [Middleware xác thực](../../server/src/middlewares/auth.ts) kiểm tra bearer token, đọc lại tài khoản, trạng thái và email trước khi kiểm tra vai trò.
- **Giá trị có hợp lệ?** Route gọi `schema.parse` theo thứ tự body, query, params. [Middleware xử lý lỗi](../../server/src/middlewares/errorHandler.ts) đổi lỗi Zod thành HTTP 400.
- **Ai ghi dữ liệu?** [db.withTransaction](../../server/src/db/database.ts) dùng [pool](../../server/src/db/pool.ts) để mượn một kết nối. Service truyền cùng `client` cho mọi thao tác SQL trong giao dịch. Redis, Resend và Socket.IO có vòng đời riêng.
- **Kết quả trở lại màn hình thế nào?** Với Flutter, `ApiClient.send` dựng request, giải JSON, kiểm tra HTTP status và trường success rồi trả phần data; HTTP 204 thành map rỗng. Với React, interceptor Axios trả `response.data.data` cho hàm của trang. Vì vậy route có thể trả cả phong bì `{success, data, message}` mà nơi hiển thị vẫn chỉ đọc `items` hoặc `user`. [HTTP Flutter](../../mobile/lib/core/api_client.dart#L19) · [HTTP React](../../client/src/api/httpClient.js)

## Tra theo tính năng

Mỗi tính năng có một folder trong `features/`, đặt tên theo module trong `server/src/modules/`:

| File | Trả lời câu hỏi |
|---|---|
| `spec.md` | Tính năng làm gì, chạy qua những bước nào? |
| `api.md` | Gọi route nào, gửi field gì, thành công trả gì? |
| `data.md` | Lưu ở bảng nào, transaction và cache ra sao? |
| `data-mapping.md` | Gửi gì thì nhận lỗi gì? |
| `code.md` | File và hàm nào xử lý? |

| Tính năng | Đặc tả | API | Dữ liệu | Gửi → trả | Mã nguồn |
|---|---|---|---|---|---|
| Đăng ký, đăng nhập và khôi phục phiên | [spec](features/auth/spec.md) | [api](features/auth/api.md) | [data](features/auth/data.md) | [data-mapping](features/auth/data-mapping.md) | [code](features/auth/code.md) |
| Tài khoản và thông tin cá nhân | [spec](features/users/spec.md) | [api](features/users/api.md) | [data](features/users/data.md) | [data-mapping](features/users/data-mapping.md) | [code](features/users/code.md) |
| Khai báo hồ sơ tập luyện | [spec](features/trainingProfiles/spec.md) | [api](features/trainingProfiles/api.md) | [data](features/trainingProfiles/data.md) | [data-mapping](features/trainingProfiles/data-mapping.md) | [code](features/trainingProfiles/code.md) |
| Danh mục dụng cụ, bộ phận và nhóm cơ | [spec](features/exerciseTaxonomy/spec.md) | [api](features/exerciseTaxonomy/api.md) | [data](features/exerciseTaxonomy/data.md) | [data-mapping](features/exerciseTaxonomy/data-mapping.md) | [code](features/exerciseTaxonomy/code.md) |
| Thư viện bài tập và duyệt bài | [spec](features/exercises/spec.md) | [api](features/exercises/api.md) | [data](features/exercises/data.md) | [data-mapping](features/exercises/data-mapping.md) | [code](features/exercises/code.md) |
| Đánh dấu bài tập yêu thích | [spec](features/favorites/spec.md) | [api](features/favorites/api.md) | [data](features/favorites/data.md) | [data-mapping](features/favorites/data-mapping.md) | [code](features/favorites/code.md) |
| Soạn lịch tập và xem buổi hôm nay | [spec](features/workoutPlans/spec.md) | [api](features/workoutPlans/api.md) | [data](features/workoutPlans/data.md) | [data-mapping](features/workoutPlans/data-mapping.md) | [code](features/workoutPlans/code.md) |
| Tập trực tiếp, lưu set, phục hồi và thống kê | [spec](features/workoutSessions/spec.md) | [api](features/workoutSessions/api.md) | [data](features/workoutSessions/data.md) | [data-mapping](features/workoutSessions/data-mapping.md) | [code](features/workoutSessions/code.md) |
| Gợi ý lịch, đổi bài và điều chỉnh mức tập | [spec](features/recommendations/spec.md) | [api](features/recommendations/api.md) | [data](features/recommendations/data.md) | [data-mapping](features/recommendations/data-mapping.md) | [code](features/recommendations/code.md) |
| Thông báo trong ứng dụng và số chưa đọc | [spec](features/notifications/spec.md) | [api](features/notifications/api.md) | [data](features/notifications/data.md) | [data-mapping](features/notifications/data-mapping.md) | [code](features/notifications/code.md) |
| Khu vực quản trị và phân quyền | [spec](features/admin/spec.md) | [api](features/admin/api.md) | — | [data-mapping](features/admin/data-mapping.md) | [code](features/admin/code.md) |
| Nhật ký thao tác quản trị | [spec](features/audit/spec.md) | [api](features/audit/api.md) | [data](features/audit/data.md) | [data-mapping](features/audit/data-mapping.md) | [code](features/audit/code.md) |
| Gửi email và tra kết quả gửi | [spec](features/emailDeliveries/spec.md) | [api](features/emailDeliveries/api.md) | [data](features/emailDeliveries/data.md) | [data-mapping](features/emailDeliveries/data-mapping.md) | [code](features/emailDeliveries/code.md) |

Admin không có `data.md` vì chỉ dùng dữ liệu của [users](features/users/data.md), [audit](features/audit/data.md) và [emailDeliveries](features/emailDeliveries/data.md).

## Tài liệu chung

- [Kiến trúc](01-architecture.md)
- [Quy ước viết code](02-coding-conventions.md)
- [API contract chung](03-api-contract.md): phiên bản, response, quyền, header
- [Dữ liệu và transaction chung](04-data-and-transactions.md)
- [Mã lỗi chung](05-error-mapping.md): danh mục mã, thứ tự kiểm tra, các hành vi cần sửa
- [Hướng dẫn dự án và iOS](FiFB_Project_and_iOS_Guide.md)

## Tài liệu lịch sử của các tính năng đã gỡ khỏi server

- [Tìm huấn luyện viên và lập hồ sơ nghề nghiệp](features/legacy/trainers.md)
- [Nộp và duyệt chứng chỉ huấn luyện viên](features/legacy/trainerCertificates.md)
- [Gửi lời mời và thiết lập quan hệ tập luyện](features/legacy/trainerConnections.md)
- [Chấm điểm và nhận xét Trainer](features/legacy/reviews.md)
- [Nhắn tin giữa người tập và Trainer](features/legacy/chat.md)
