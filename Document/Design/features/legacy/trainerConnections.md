# Gửi lời mời và thiết lập quan hệ tập luyện

> **Tài liệu lịch sử tại `08c81cd`.** Server Express đã gỡ tính năng này. Các liên kết mã backend dưới đây trỏ tới phiên bản cũ.

Một lời mời đang chờ khác với quan hệ đã hoạt động. Chỉ sau khi được chấp nhận, hai bên mới có quan hệ để chat.

## Lần theo mã khi trainer chấp thuận yêu cầu đang chờ

[TrainerRequestsPage.jsx · approve](../../../../client/src/pages/trainer/TrainerRequestsPage.jsx#L22) → [trainerApi.js · approveRequest](../../../../client/src/api/trainerApi.js#L24) → [TrainerConnectionsController.approve](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L44) → [TrainerConnectionsService.decide](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L47) → [TrainerConnectionsRepository.createConnection](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L72)

approve nhận id của lời mời đang hiển thị. Controller truyền quyết định approved cùng danh tính Trainer. decide tìm lời mời pending của đúng Trainer và kiểm tra chưa tồn tại kết nối active. Sau khi đổi trạng thái, hàm tạo quan hệ rồi ghi thông báo cho người gửi. Mã lời mời dùng để duyệt; mã quan hệ vừa tạo mới là connectionId mà module chat cần.

```mermaid
sequenceDiagram
    autonumber
    participant UI as TrainerRequestsPage
    participant P0 as TrainerConnectionsController
    participant P1 as TrainerConnectionsService
    participant P2 as TrainerConnectionsRepository
    participant Store as PostgreSQL
    UI->>P0: PATCH /api/trainer-connection-requests/:id/approve → approve()
    P0->>P1: decide()
    P1->>P2: createConnection()
    P2->>Store: Tạo quan hệ từ cặp tài khoản trong yêu cầu pending
    Store-->>P2: Kết quả
    P2-->>P1: Kết nối đã tạo
    P1->>P1: Ghi thông báo cho người gửi lời mời
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Các màn gửi, quản lý và duyệt yêu cầu thuộc React. Flutter hiện chưa có màn quản lý kết nối.

## Từ thao tác đến kết quả

1. Từ trang chi tiết Trainer, người tập gửi yêu cầu kèm lời nhắn hoặc mục tiêu. Server kiểm tra đích hợp lệ, tránh tự gửi, tránh có hai lời mời đang chờ hoặc kết nối đã hoạt động.

2. Server tạo yêu cầu pending và thông báo cho Trainer. Khi còn chờ, người gửi có thể hủy. Trainer nhận yêu cầu có thể duyệt hoặc từ chối.

3. Nếu duyệt thành công, server cập nhật yêu cầu, tạo quan hệ user_trainer_connections và thông báo kết quả cho người tập. Nếu từ chối, server lưu quyết định và người tập nhận thông báo.

4. Danh sách yêu cầu và danh sách quan hệ được đọc riêng. Mã quan hệ đã tạo dùng làm connectionId cho chat.

## Ví dụ để tự đối chiếu

Mở hai tài khoản web. Sau khi User gửi, yêu cầu xuất hiện ở phía Trainer. Sau khi Trainer duyệt, kiểm tra cả hai thấy kết nối rồi mới mở hội thoại.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /trainer-connection-requests`
- `GET /trainer-connection-requests/connections`
- `POST /trainer-connection-requests`
- `PATCH /trainer-connection-requests/:id/cancel`
- `PATCH /trainer-connection-requests/:id/approve`
- `PATCH /trainer-connection-requests/:id/reject`

[TrainerDetailPage.jsx](../../../../client/src/pages/user/TrainerDetailPage.jsx) · [ConnectionsPage.jsx](../../../../client/src/pages/user/ConnectionsPage.jsx) · [TrainerRequestsPage.jsx](../../../../client/src/pages/trainer/TrainerRequestsPage.jsx) · [trainerConnections.controller.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts) · [trainerConnections.service.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [trainerConnections.module.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.module.ts)

**TrainerConnectionsModule**. Dùng module `NotificationsModule`, `HttpModule`, `DatabaseModule`. Nhận request qua `TrainerConnectionsController`. Nest khởi tạo `TrainerConnectionsService`, `TrainerConnectionsRepository`. Cho module khác dùng `TrainerConnectionsService`, `TrainerConnectionsRepository`.

### [trainerConnections.controller.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts)

**TrainerConnectionsController** · `@Controller("trainer-connection-requests")` `@UseGuards(AuthGuard)`

- [TrainerConnectionsController.constructor(service)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L12) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [TrainerConnectionsController.list(req)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L14) — Nest ánh xạ `@Get()` tới phương thức này. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainerConnectionsService.listRequests](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L74).

- [TrainerConnectionsController.listConnections(req)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L19) — Nest ánh xạ `@Get("connections")` tới phương thức này. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainerConnectionsService.listConnections](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L78).

- [TrainerConnectionsController.create(req, body)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L24) — Nest ánh xạ `@Post()` tới phương thức này. Dữ liệu đi qua `connectionRequestSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainerConnectionsService.sendRequest](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L18).

- [TrainerConnectionsController.cancel(req, { id })](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L36) — Nest ánh xạ `@Patch(":id/cancel")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainerConnectionsService.cancelRequest](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L41).

- [TrainerConnectionsController.approve(req, { id })](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L44) — Nest ánh xạ `@Patch(":id/approve")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainerConnectionsService.decide](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L47).

- [TrainerConnectionsController.reject(req, { id }, body)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L53) — Nest ánh xạ `@Patch(":id/reject")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`, `rejectConnectionSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainerConnectionsService.decide](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L47).

### [trainerConnections.service.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts)

- [TrainerConnectionsService.constructor(notificationRepository, repository, database)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L12) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `notificationRepository`, `repository`, `database`.

- [TrainerConnectionsService.sendRequest(userId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L18) — Kiểm tra đích, chặn tự mời, trùng pending hoặc đã có quan hệ active. Sau đó tạo lời mời và thông báo. Gọi [TrainerConnectionsRepository.findTrainerProfile](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L27), [TrainerConnectionsRepository.findPending](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L11), [TrainerConnectionsRepository.findActiveConnection](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L19), [TrainerConnectionsRepository.createRequest](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L38), [NotificationsRepository.createNotification](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/notifications/notifications.repository.ts#L21). Được gọi từ [TrainerConnectionsController.create](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L24).

- [TrainerConnectionsService.cancelRequest(userId, id)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L41) — Hủy lời mời của người gửi; báo không tìm thấy nếu không có dòng hợp lệ. Gọi [TrainerConnectionsRepository.cancel](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L47). Được gọi từ [TrainerConnectionsController.cancel](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L36).

- [TrainerConnectionsService.decide(actor, id, status, rejectReason)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L47) — Kiểm tra quyền của Trainer trên lời mời. Chỉ nhánh approved tạo quan hệ active. Cả hai nhánh ghi quyết định và thông báo cho người gửi. Gọi [TrainerConnectionsRepository.findPendingForTrainer](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L56), [TrainerConnectionsRepository.findActiveConnection](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L19), [TrainerConnectionsRepository.setDecision](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L64), [TrainerConnectionsRepository.createConnection](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L72), [NotificationsRepository.createNotification](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/notifications/notifications.repository.ts#L21). Được gọi từ [TrainerConnectionsController.approve](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L44), [TrainerConnectionsController.reject](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L53).

- [TrainerConnectionsService.listRequests(user)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L74) — Trả danh sách yêu cầu theo người đang xem. Gọi [TrainerConnectionsRepository.listRequests](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L79). Được gọi từ [TrainerConnectionsController.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L14).

- [TrainerConnectionsService.listConnections(user)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L78) — Trả danh sách quan hệ của tài khoản. Gọi [TrainerConnectionsRepository.listConnections](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L109). Được gọi từ [TrainerConnectionsController.listConnections](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.controller.ts#L19).

### [trainerConnections.repository.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts)

- [TrainerConnectionsRepository.constructor(database)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L9) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `database`.

- [TrainerConnectionsRepository.findPending(client, userId, trainerId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L11) — Tra yêu cầu đang chờ giữa hai tài khoản. Được gọi từ [TrainerConnectionsService.sendRequest](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L18).

- [TrainerConnectionsRepository.findActiveConnection(client, userId, trainerId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L19) — Kiểm tra cặp người tập–Trainer đã có kết nối active. Được gọi từ [TrainerConnectionsService.sendRequest](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L18), [TrainerConnectionsService.decide](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L47).

- [TrainerConnectionsRepository.findTrainerProfile(client, trainerId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L27) — Tra hồ sơ Trainer đích trước khi nhận lời mời. Được gọi từ [TrainerConnectionsService.sendRequest](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L18).

- [TrainerConnectionsRepository.createRequest(client, userId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L38) — Ghi yêu cầu mới cùng thông tin mà người tập gửi. Được gọi từ [TrainerConnectionsService.sendRequest](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L18).

- [TrainerConnectionsRepository.cancel(userId, id)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L47) — Chỉ hủy lời mời còn đang chờ thuộc người gửi. Được gọi từ [TrainerConnectionsService.cancelRequest](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L41).

- [TrainerConnectionsRepository.findPendingForTrainer(client, id, trainerId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L56) — Tìm yêu cầu đang chờ thuộc đúng Trainer nhận. Được gọi từ [TrainerConnectionsService.decide](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L47).

- [TrainerConnectionsRepository.setDecision(client, id, status, rejectReason)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L64) — Ghi quyết định và lý do, ràng buộc trạng thái pending. Được gọi từ [TrainerConnectionsService.decide](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L47).

- [TrainerConnectionsRepository.createConnection(client, request)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L72) — Tạo quan hệ thực từ hai tài khoản trong yêu cầu vừa được duyệt. Được gọi từ [TrainerConnectionsService.decide](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L47).

- [TrainerConnectionsRepository.listRequests(user)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L79) — Đọc lời mời và chọn phía quan hệ theo vai trò người xem. Được gọi từ [TrainerConnectionsService.listRequests](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L74).

- [TrainerConnectionsRepository.listConnections(user)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.repository.ts#L109) — Đọc các quan hệ để giao diện lấy connectionId. Được gọi từ [TrainerConnectionsService.listConnections](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.service.ts#L78).

### [trainerConnections.validation.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.validation.ts)

- [connectionRequestSchema](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `trainerId` — `z.string().uuid()`
  - `goalSnapshot` — `z.string().trim().min(1).max(1000).optional()`
  - `message` — `z.string().trim().min(1).max(1000).optional()`

- [rejectConnectionSchema](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.validation.ts#L10) — Ràng buộc của từng trường bên dưới.
  - `rejectReason` — `z.string().trim().min(1).max(1000)`

- [ConnectionRequestPayload](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.validation.ts#L12) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `connectionRequestSchema`.

- [RejectConnectionPayload](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.validation.ts#L13) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `rejectConnectionSchema`.

### [trainerConnections.types.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.types.ts)

- [ConnectionRequestRow](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.types.ts#L1) — Các trường của cấu trúc gồm `id`, `user_id`, `trainer_id`, `status`, `goal_snapshot`, `message`, `reject_reason`.

- [ConnectionRow](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerConnections/trainerConnections.types.ts#L11) — Khai báo trong file: `export interface ConnectionRow extends Record<string, unknown> { id: string; user_id: string; trainer_id: string; request_id: string; status: string; unread_count: number; }`.

[Về mục lục dự án](../../README.md)
