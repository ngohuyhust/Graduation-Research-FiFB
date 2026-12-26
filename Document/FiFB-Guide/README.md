# FiFB cho người mới

FiFB giúp người tập lên lịch, chọn bài phù hợp với dụng cụ đang có và ghi lại từng buổi tập. Thư mục này mô tả hành vi đang có trong mã nguồn. Để cài môi trường hoặc đưa app lên iPhone, đọc [Hướng dẫn dự án và iOS](FiFB_Project_and_iOS_Guide.md).

## Theo chân một người dùng

**Trên điện thoại**, Lan [tạo tài khoản và xác minh email](features/auth.md). Ở Home, cô [khai báo dụng cụ, mục tiêu và số buổi muốn tập](features/trainingProfiles.md). Lan có hai cách lập lịch. Cô có thể [tìm bài ở Explore](features/exercises.md) rồi [tự soạn kế hoạch](features/workoutPlans.md), hoặc [xem và chấp nhận lịch do bộ luật đề xuất](features/recommendations.md). Đến ngày đã xếp lịch, Lan mở Today Workout, bắt đầu buổi, nhập từng hiệp, nghỉ và hoàn tất. [Buổi tập và lịch sử](features/workoutSessions.md) giải thích điều gì xảy ra nếu điện thoại mất mạng giữa chừng.

**Ở phía quản trị**, Admin [khóa tài khoản](features/admin.md) rồi [xem lại quyết định trong nhật ký](features/audit.md). Nếu Lan gặp vấn đề ở bước nhận email đăng ký, Admin có thể [tra lần gửi email](features/emailDeliveries.md).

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

Mở [Auth](features/auth.md) nếu muốn theo **một giá trị**. Tìm mục “Từ ký tự trong ô Email đến lúc nhận OTP”, rồi mở lần lượt các liên kết theo thứ tự. Trước khi bấm gửi, email ở `TextEditingController`; trên đường truyền, nó là một field JSON; vào backend, nó đi qua schema rồi mới được chuẩn hóa và dùng để tra tài khoản. Mở [Admin](features/admin.md) nếu muốn theo **một truy vấn** từ URL qua bộ kiểm tra quyền, điều kiện SQL, phân trang và quay lại bảng React. Với [Workout sessions](features/workoutSessions.md), hãy theo cùng một `clientOperationId` qua hai lần gửi để hiểu cách khôi phục sau khi mất phản hồi.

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
- **Ai ghi dữ liệu?** [db.withTransaction](../../server/src/db/database.ts) dùng [pool](../../server/src/db/pool.ts) để mượn một kết nối. Service truyền cùng `client` cho mọi thao tác SQL trong giao dịch. Redis, SendGrid và Socket.IO có vòng đời riêng.
- **Kết quả trở lại màn hình thế nào?** Với Flutter, `ApiClient.send` dựng request, giải JSON, kiểm tra HTTP status và trường success rồi trả phần data; HTTP 204 thành map rỗng. Với React, interceptor Axios trả `response.data.data` cho hàm của trang. Vì vậy route có thể trả cả phong bì `{success, data, message}` mà nơi hiển thị vẫn chỉ đọc `items` hoặc `user`. [HTTP Flutter](../../mobile/lib/core/api_client.dart#L19) · [HTTP React](../../client/src/api/httpClient.js)

## Tra theo module

Mỗi trang dưới đây mô tả một module nghiệp vụ trong `server/src/modules/`, gồm giao diện đang có, các bước xử lý, ví dụ, API và liên kết tới code. Các bước thử trong tài liệu là tình huống minh họa hành vi theo mã nguồn.

### Tài khoản và quá trình tập

- [Đăng ký, đăng nhập và khôi phục phiên](features/auth.md)
- [Tài khoản và thông tin cá nhân](features/users.md)
- [Khai báo hồ sơ tập luyện](features/trainingProfiles.md)
- [Danh mục dụng cụ, bộ phận và nhóm cơ](features/exerciseTaxonomy.md)
- [Thư viện bài tập và duyệt bài](features/exercises.md)
- [Đánh dấu bài tập yêu thích](features/favorites.md)
- [Soạn lịch tập và xem buổi hôm nay](features/workoutPlans.md)
- [Tập trực tiếp, lưu set, phục hồi và thống kê](features/workoutSessions.md)
- [Gợi ý lịch, đổi bài và điều chỉnh mức tập](features/recommendations.md)

### Tài liệu lịch sử của các tính năng đã gỡ khỏi server

- [Tìm huấn luyện viên và lập hồ sơ nghề nghiệp](features/trainers.md)
- [Nộp và duyệt chứng chỉ huấn luyện viên](features/trainerCertificates.md)
- [Gửi lời mời và thiết lập quan hệ tập luyện](features/trainerConnections.md)
- [Chấm điểm và nhận xét Trainer](features/reviews.md)
- [Nhắn tin giữa người tập và Trainer](features/chat.md)

### Quản trị và vận hành

- [Thông báo trong ứng dụng và số chưa đọc](features/notifications.md)
- [Khu vực quản trị và phân quyền](features/admin.md)
- [Nhật ký thao tác quản trị](features/audit.md)
- [Gửi email và tra kết quả gửi](features/emailDeliveries.md)
