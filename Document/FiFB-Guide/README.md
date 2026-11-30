# FiFB cho người mới

FiFB giúp người tập lên lịch, chọn bài phù hợp với dụng cụ đang có và ghi lại từng buổi tập. Trang web còn kết nối người tập với huấn luyện viên. Thư mục này mô tả hành vi đang có trong mã nguồn. Để cài môi trường hoặc đưa app lên iPhone, đọc [Hướng dẫn dự án và iOS](FiFB_Project_and_iOS_Guide.md).

## Theo chân một người dùng

**Trên điện thoại**, Lan [tạo tài khoản và xác minh email](features/auth.md). Ở Home, cô [khai báo dụng cụ, mục tiêu và số buổi muốn tập](features/trainingProfiles.md). Lan có hai cách lập lịch. Cô có thể [tìm bài ở Explore](features/exercises.md) rồi [tự soạn kế hoạch](features/workoutPlans.md), hoặc [xem và chấp nhận lịch do bộ luật đề xuất](features/recommendations.md). Đến ngày đã xếp lịch, Lan mở Today Workout, bắt đầu buổi, nhập từng hiệp, nghỉ và hoàn tất. [Buổi tập và lịch sử](features/workoutSessions.md) giải thích điều gì xảy ra nếu điện thoại mất mạng giữa chừng.

**Trên web**, Lan [tìm Trainer](features/trainers.md) và [gửi lời mời](features/trainerConnections.md). Trainer mở tài khoản của mình để chấp nhận. Lúc này mới có kết nối hoạt động cho phép hai người [nhắn tin](features/chat.md) và Lan [viết đánh giá](features/reviews.md). Quyết định duyệt lời mời tạo [thông báo trong app](features/notifications.md). Chat và hộp thông báo trong luồng này hiện nằm ở React.

**Ở phía quản trị**, Trainer [nộp chứng chỉ](features/trainerCertificates.md). Khi Admin duyệt thành công, hồ sơ Trainer được xác minh, Trainer nhận thông báo, còn Admin có thể [xem lại quyết định trong nhật ký](features/audit.md). Nếu Lan gặp vấn đề ở bước nhận email đăng ký, Admin có thể [tra lần gửi email](features/emailDeliveries.md).

## Một lần bấm Lưu đi qua những đâu?

1. **Giao diện** là màn hình Lan thao tác. Flutter vẽ màn hình điện thoại; React vẽ trang web. Khi Lan chọn ba ngày tập và bấm Lưu, Flutter đóng gói lựa chọn thành dữ liệu.
2. **API** là các địa chỉ để giao diện trao đổi với server. Ví dụ Flutter gửi `PUT /api/v1/users/me/training-profile`. `PUT` cho biết muốn ghi cả hồ sơ; `me` nghĩa là chủ của phiên đăng nhập.
3. **Backend NestJS** nhận yêu cầu. Controller chọn đúng chức năng, bộ kiểm tra quyền xác định ai đang gọi, bộ kiểm tra dữ liệu xem đầu vào hợp lệ, rồi service áp dụng quy tắc nghiệp vụ. Ví dụ, số phút tập phải nằm trong khoảng cho phép và các mã dụng cụ phải tồn tại.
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

Trong mỗi trang, sơ đồ tuần tự đọc từ trên xuống. Mũi tên liền là lời gọi, mũi tên đứt là kết quả. Một sơ đồ chọn một đường thực thi tiêu biểu; mục “Đọc từng file và hàm” có đường dẫn cho các nhánh khác. Hai hàm cũng có thể trùng tên ở hai tầng khác nhau. Ví dụ, `AdminController.listAuditLogs` nhận HTTP còn `AuditRepository.listAuditLogs` chạy SQL.

### Vì sao có nhiều lớp cho một thao tác?

Sơ đồ lớp này theo đúng quan hệ phụ thuộc của đường đọc nhật ký. Khi Nest tạo `AdminService`, nó dùng constructor để cung cấp instance của `AuditService`. Khi xử lý request, các service dùng instance đã được cung cấp. Bạn có thể bắt đầu ở constructor để biết biến `this.audit` hoặc `this.repository` thực sự trỏ đến lớp nào. [AdminModule](../../server/src/modules/admin/admin.module.ts) · [AuditModule](../../server/src/modules/audit/audit.module.ts)

```mermaid
classDiagram
    AdminController --> AdminService : service
    AdminService --> AuditService : audit
    AuditService --> AuditRepository : repository
    AuditRepository --> DatabaseService : db
    class AdminController {
        +listAuditLogs(query)
    }
    class AuditRepository {
        +listAuditLogs(query)
        +createAudit(client, payload)
    }
```

- **Ai được gọi?** Trên route có `AuthGuard`, Nest gọi `canActivate` trước khi vào phương thức controller. Guard xác minh bearer token, tải user hiện hành rồi so vai trò. Vì vậy người gửi tự thêm `role: "admin"` trong JSON cũng không thay đổi quyền của request. [AuthGuard](../../server/src/common/auth.guard.ts#L32)
- **Giá trị có hợp lệ?** `ZodValidationPipe.transform` chạy `schema.parse` trên body, query hoặc params được gắn pipe. Trong các bảng schema của tài liệu, `.optional()` cho phép bỏ trường, `.coerce.number()` chuyển chuỗi sang số, còn `.min()` và `.max()` đặt giới hạn. Kiểu TypeScript suy ra bằng `z.infer` giúp người viết code biết hình dạng dữ liệu sau kiểm tra. [ZodValidationPipe](../../server/src/common/zod-validation.pipe.ts#L12)
- **Ai thực sự ghi vào ổ lưu trữ?** `DatabaseService.query` chuyển SQL và tham số cho pool PostgreSQL. `withTransaction` mượn một kết nối, chạy BEGIN, gọi callback rồi COMMIT hoặc ROLLBACK và trả kết nối về pool. Một service truyền cùng `client` cho nhiều repository để các lệnh SQL thuộc cùng giao dịch. Redis, SendGrid và sự kiện socket có vòng đời riêng. [DatabaseService](../../server/src/db/database.service.ts) · [Pool và transaction](../../server/src/db/pool.ts)
- **Kết quả trở lại màn hình thế nào?** Với Flutter, `ApiClient.send` dựng request, giải JSON, kiểm tra HTTP status và trường success rồi trả phần data; HTTP 204 thành map rỗng. Với React, interceptor Axios trả `response.data.data` cho hàm của trang. Vì vậy controller có thể trả cả phong bì `{success, data, message}` mà nơi hiển thị vẫn chỉ đọc `items` hoặc `user`. [HTTP Flutter](../../mobile/lib/core/api_client.dart#L19) · [HTTP React](../../client/src/api/httpClient.js)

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

### Huấn luyện viên và trao đổi trên web

- [Tìm huấn luyện viên và lập hồ sơ nghề nghiệp](features/trainers.md)
- [Nộp và duyệt chứng chỉ huấn luyện viên](features/trainerCertificates.md)
- [Gửi lời mời và thiết lập quan hệ tập luyện](features/trainerConnections.md)
- [Chấm điểm và nhận xét Trainer](features/reviews.md)
- [Nhắn tin giữa người tập và Trainer](features/chat.md)
- [Thông báo trong ứng dụng và số chưa đọc](features/notifications.md)

### Quản trị và vận hành

- [Khu vực quản trị và phân quyền](features/admin.md)
- [Nhật ký thao tác quản trị](features/audit.md)
- [Gửi email và tra kết quả gửi](features/emailDeliveries.md)
