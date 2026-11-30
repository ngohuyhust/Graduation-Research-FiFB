# Thông báo trong ứng dụng và số chưa đọc

Khi Trainer duyệt yêu cầu của Lan, backend phải lưu kết quả để Lan xem được kể cả khi lúc đó cô chưa mở web.

## Lần theo mã khi đánh dấu tất cả đã đọc

[NotificationsPage.jsx · markAllRead](../../../client/src/pages/user/NotificationsPage.jsx#L17) → [notificationApi.js · markAllRead](../../../client/src/api/notificationApi.js#L7) → [NotificationsController.markAllRead](../../../server/src/modules/notifications/notifications.controller.ts#L22) → [NotificationsService.markAllRead](../../../server/src/modules/notifications/notifications.service.ts#L19) → [NotificationsRepository.markAllRead](../../../server/src/modules/notifications/notifications.repository.ts#L74)

Nút trên web gọi markAllRead không truyền mã người dùng. Backend dùng req.auth.userId, nên phạm vi cập nhật do phiên xác thực quyết định. Repository giới hạn cả recipient_id và read_at IS NULL, sau đó phát notification:count bằng 0 tới phòng riêng. Controller dùng HTTP 204. React tải lại danh sách, còn listener socket có thể cập nhật huy hiệu độc lập.

```mermaid
sequenceDiagram
    autonumber
    participant UI as NotificationsPage
    participant P0 as NotificationsController
    participant P1 as NotificationsService
    participant P2 as NotificationsRepository
    participant Store as PostgreSQL
    UI->>P0: PATCH /api/notifications/read-all → markAllRead()
    P0->>P1: markAllRead()
    P1->>P2: markAllRead()
    P2->>Store: Điền read_at cho các dòng chưa đọc của chính người gọi
    Store-->>P2: Kết quả
    P2->>P2: emitToUser gửi notification:count bằng 0
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

React có trang Notifications và xử lý socket. Flutter hiện chưa có hộp thông báo này. Sự kiện trong app và thông báo đẩy do hệ điều hành hiển thị là hai cơ chế riêng; repo đang có cơ chế trong app.

## Từ thao tác đến kết quả

1. Nghiệp vụ tạo một thông báo gồm người nhận, loại, tiêu đề và thông tin liên quan. Repository ghi dòng vào notifications với người nhận cụ thể.

2. Repository phát notification:new đến phòng riêng của người nhận, đếm những dòng read_at còn trống và phát notification:count. React lắng nghe để cập nhật giao diện.

3. Khi mở danh sách, web đọc các dòng của chính tài khoản theo thứ tự mới trước. Đánh dấu một hoặc tất cả đã đọc sẽ ghi thời điểm đọc và cập nhật số chưa đọc.

## Ví dụ để tự đối chiếu

Sau khi Trainer duyệt lời mời, mở trang Notifications của người gửi, đánh dấu đã đọc rồi tải lại. Thông báo vẫn có trong danh sách, số chưa đọc giảm.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /notifications`
- `PATCH /notifications/read-all`
- `PATCH /notifications/:id/read`

[NotificationsPage.jsx](../../../client/src/pages/user/NotificationsPage.jsx) · [SocketContext.jsx](../../../client/src/contexts/SocketContext.jsx) · [notifications.repository.ts](../../../server/src/modules/notifications/notifications.repository.ts) · [notifications.controller.ts](../../../server/src/modules/notifications/notifications.controller.ts) · [notifications.service.ts](../../../server/src/modules/notifications/notifications.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [notifications.module.ts](../../../server/src/modules/notifications/notifications.module.ts)

**NotificationsModule**. Dùng module `HttpModule`, `DatabaseModule`. Nhận request qua `NotificationsController`. Nest khởi tạo `NotificationsService`, `NotificationsRepository`. Cho module khác dùng `NotificationsService`, `NotificationsRepository`.

### [notifications.controller.ts](../../../server/src/modules/notifications/notifications.controller.ts)

**NotificationsController** · `@Controller("notifications")` `@UseGuards(AuthGuard)`

- [NotificationsController.constructor(service)](../../../server/src/modules/notifications/notifications.controller.ts#L12) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [NotificationsController.list(req, query)](../../../server/src/modules/notifications/notifications.controller.ts#L14) — Nest ánh xạ `@Get("")` tới phương thức này. Dữ liệu đi qua `notificationQuerySchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [NotificationsService.listMine](../../../server/src/modules/notifications/notifications.service.ts#L10).

- [NotificationsController.markAllRead(req)](../../../server/src/modules/notifications/notifications.controller.ts#L22) — Nest ánh xạ `@Patch("read-all")` tới phương thức này. Dùng ID trong phiên làm chủ thao tác. Trả HTTP 204 với phần thân rỗng. Gọi [NotificationsService.markAllRead](../../../server/src/modules/notifications/notifications.service.ts#L19).

- [NotificationsController.markRead(req, { id })](../../../server/src/modules/notifications/notifications.controller.ts#L28) — Nest ánh xạ `@Patch(":id/read")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [NotificationsService.markRead](../../../server/src/modules/notifications/notifications.service.ts#L15).

### [notifications.service.ts](../../../server/src/modules/notifications/notifications.service.ts)

- [NotificationsService.constructor(repository)](../../../server/src/modules/notifications/notifications.service.ts#L8) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `repository`.

- [NotificationsService.listMine(userId, query)](../../../server/src/modules/notifications/notifications.service.ts#L10) — Đổi các dòng và tổng số của repository thành trang thông báo. Gọi [NotificationsRepository.listMine](../../../server/src/modules/notifications/notifications.repository.ts#L48). Được gọi từ [NotificationsController.list](../../../server/src/modules/notifications/notifications.controller.ts#L14).

- [NotificationsService.markRead(userId, id)](../../../server/src/modules/notifications/notifications.service.ts#L15) — Đóng gói kết quả cập nhật vào thuộc tính notification. Gọi [NotificationsRepository.markRead](../../../server/src/modules/notifications/notifications.repository.ts#L61). Được gọi từ [NotificationsController.markRead](../../../server/src/modules/notifications/notifications.controller.ts#L28).

- [NotificationsService.markAllRead(userId)](../../../server/src/modules/notifications/notifications.service.ts#L19) — Chờ repository ghi trạng thái đã đọc cho cả danh sách. Gọi [NotificationsRepository.markAllRead](../../../server/src/modules/notifications/notifications.repository.ts#L74). Được gọi từ [NotificationsController.markAllRead](../../../server/src/modules/notifications/notifications.controller.ts#L22).

### [notifications.repository.ts](../../../server/src/modules/notifications/notifications.repository.ts)

- [NotificationPayload](../../../server/src/modules/notifications/notifications.repository.ts#L5) — Khai báo trong file: `export interface NotificationPayload { recipientId: string; actorId?: string | null; type: string; title: string; content?: string | null; actionUrl?: string; isImportant?: boolean; metadata?: Record<string, unknown>; }`.

- [NotificationsRepository.constructor(db)](../../../server/src/modules/notifications/notifications.repository.ts#L19) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`.

- [NotificationsRepository.createNotification(client, payload)](../../../server/src/modules/notifications/notifications.repository.ts#L21) — INSERT bằng client được truyền vào hoặc DB mặc định. Phát notification:new, đếm lại số chưa đọc rồi phát notification:count. Sự kiện có thể được phát khi giao dịch của bên gọi còn đang mở. Được gọi từ [ExercisesService.reviewExercise](../../../server/src/modules/exercises/exercises.service.ts#L71), [TrainerCertificatesService.review](../../../server/src/modules/trainerCertificates/trainerCertificates.service.ts#L42), [TrainerConnectionsService.sendRequest](../../../server/src/modules/trainerConnections/trainerConnections.service.ts#L18), [TrainerConnectionsService.decide](../../../server/src/modules/trainerConnections/trainerConnections.service.ts#L47), [UsersService.updateUserStatus](../../../server/src/modules/users/users.service.ts#L49).

- [NotificationsRepository.listMine(userId, { page, limit })](../../../server/src/modules/notifications/notifications.repository.ts#L48) — Đếm và lấy thông báo theo recipient_id, sắp xếp mới nhất trước. Được gọi từ [NotificationsService.listMine](../../../server/src/modules/notifications/notifications.service.ts#L10).

- [NotificationsRepository.markRead(userId, id)](../../../server/src/modules/notifications/notifications.repository.ts#L61) — Điền read_at nếu còn trống, giới hạn đúng người nhận. Đếm và phát lại số chưa đọc, trả dòng cập nhật hoặc null. Được gọi từ [NotificationsService.markRead](../../../server/src/modules/notifications/notifications.service.ts#L15).

- [NotificationsRepository.markAllRead(userId)](../../../server/src/modules/notifications/notifications.repository.ts#L74) — Đánh dấu toàn bộ dòng chưa đọc của người nhận rồi phát số đếm bằng 0. Được gọi từ [NotificationsService.markAllRead](../../../server/src/modules/notifications/notifications.service.ts#L19).

### [notifications.validation.ts](../../../server/src/modules/notifications/notifications.validation.ts)

- [notificationQuerySchema](../../../server/src/modules/notifications/notifications.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`

- [NotificationQuery](../../../server/src/modules/notifications/notifications.validation.ts#L9) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `notificationQuerySchema`.

[Về mục lục dự án](../README.md)
