# Nhắn tin giữa người tập và Trainer

> **Tài liệu lịch sử tại `08c81cd`.** Server Express đã gỡ tính năng này. Các liên kết mã backend dưới đây trỏ tới phiên bản cũ.

Lan và Trainer đã kết nối. Họ cần đọc được cả tin mới trong lúc mở màn hình và lịch sử sau khi rời trang.

## Lần theo mã khi tải lịch sử khi mở phòng chat

[ChatWindow.jsx · chatApi.messages](../../../../client/src/components/ChatWindow.jsx#L20) → [chatApi.js · messages](../../../../client/src/api/chatApi.js#L5) → [ChatController.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts#L20) → [ChatService.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L22) → [ChatRepository.listMessages](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L21)

useEffect phụ thuộc connectionId tải lịch sử qua HTTP và yêu cầu đánh dấu đã đọc. ChatService.list gọi membership trước khi đọc tin. Khi gửi trực tiếp, submit trong ChatWindow chọn chat:send nếu socket đang kết nối. Callback trong registerChatHandlers kiểm tra payload, gọi ChatService.send rồi ack về trình duyệt. Sau khi ghi vào DB, service phát chat:receive. Handler receive kiểm tra đúng hội thoại và mã tin chưa có trước khi nối vào state. Khi socket chưa kết nối, submit chuyển qua POST HTTP. Hai cửa vào gặp nhau ở cùng ChatService.send.

```mermaid
sequenceDiagram
    autonumber
    participant UI as ChatWindow
    participant P0 as ChatController
    participant P1 as ChatService
    participant P2 as ChatRepository
    participant Store as PostgreSQL
    UI->>P0: GET /api/chat/:connectionId/messages → list()
    P0->>P1: list()
    P1->>P2: listMessages()
    P2->>Store: Đếm tin theo connection_id, lấy một trang theo thời gian
    Store-->>P2: Kết quả
    P2-->>P1: rows và total
    P1->>P1: paginate thành items
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Hiện User và Trainer chat trên React. Flutter chưa có màn chat hay kết nối Socket.IO. ChatService hiện lưu tin và phát sự kiện phòng; repo chưa triển khai gửi push cho tin nhắn tới màn hình khóa iPhone.

## Từ thao tác đến kết quả

1. Khi mở hội thoại React, trang tải lịch sử bằng HTTP theo connectionId và đánh dấu đã đọc. Server kiểm tra người gọi là thành viên của kết nối đang hoạt động.

2. Với Socket.IO, client kết nối bằng access token rồi gửi chat:join. Server kiểm tra tài khoản, kiểm tra tư cách thành viên và đưa socket vào phòng của quan hệ đó.

3. Khi gửi chat:send, service ghi vào chat_messages rồi phát chat:receive tới phòng. React so mã tin để tránh hiển thị trùng. Khi socket chưa kết nối, trang có nhánh gửi qua POST HTTP dùng cùng service.

4. Tín hiệu chat:typing báo người kia đang gõ. Trạng thái đọc được cập nhật riêng. Khi mở lại, màn chat vẫn lấy lịch sử từ database.

## Ví dụ để tự đối chiếu

Thử giữa hai tài khoản có kết nối. Một bên đóng trang trong lúc bên kia gửi tin, rồi mở lại hội thoại để lấy lịch sử qua HTTP.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /chat/unread`
- `GET /chat/:connectionId/messages`
- `POST /chat/:connectionId/messages`
- `PATCH /chat/:connectionId/read`

[ChatWindow.jsx](../../../../client/src/components/ChatWindow.jsx) · [SocketContext.jsx](../../../../client/src/contexts/SocketContext.jsx) · [chatHandler.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/socket/chatHandler.ts) · [chat.controller.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts) · [chat.service.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [chat.module.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.module.ts)

**ChatModule**. Dùng module `HttpModule`, `DatabaseModule`. Nhận request qua `ChatController`. Nest khởi tạo `ChatService`, `ChatRepository`. Cho module khác dùng `ChatService`, `ChatRepository`.

### [chat.controller.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts)

**ChatController** · `@Controller("chat")` `@UseGuards(AuthGuard)` `@Roles("user", "trainer")`

- [ChatController.constructor(service)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts#L13) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [ChatController.unread(req)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts#L15) — Nest ánh xạ `@Get("unread")` tới phương thức này. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [ChatService.unread](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L44).

- [ChatController.list(req, { connectionId }, query)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts#L20) — Nest ánh xạ `@Get(":connectionId/messages")` tới phương thức này. Dữ liệu đi qua `connectionParam`, `messageQuery`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [ChatService.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L22).

- [ChatController.send(req, { connectionId }, body)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts#L29) — Nest ánh xạ `@Post(":connectionId/messages")` tới phương thức này. Dữ liệu đi qua `connectionParam`, `messageSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [ChatService.send](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L28).

- [ChatController.markRead(req, { connectionId })](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts#L42) — Nest ánh xạ `@Patch(":connectionId/read")` tới phương thức này. Dữ liệu đi qua `connectionParam`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [ChatService.markRead](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L36).

### [chat.service.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts)

- [ioInstance()](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L8) — Lấy đối tượng Socket.IO đang chạy để service có thể phát sự kiện. Được gọi từ [ChatService.send](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L28), [ChatService.markRead](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L36).

- [ChatService.constructor(repository)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L14) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `repository`.

- [ChatService.membership(connectionId, userId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L16) — Chặn người ngoài hoặc kết nối không còn active bằng lỗi 403. Gọi [ChatRepository.findMembership](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L9). Được gọi từ [ChatService.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L22), [ChatService.send](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L28), [ChatService.markRead](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L36).

- [ChatService.list(userId, connectionId, filters)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L22) — Kiểm tra tư cách thành viên trước, lấy lịch sử và đóng gói trang. Gọi [ChatService.membership](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L16), [ChatRepository.listMessages](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L21). Được gọi từ [ChatController.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts#L20).

- [ChatService.send(userId, connectionId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L28) — Sau khi xác nhận thành viên, lưu tin vào database rồi phát chat:receive đến phòng nếu có socket. Trả tin đã lưu cho bên gửi. Gọi [ChatService.membership](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L16), [ChatRepository.createMessage](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L39), [ioInstance](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L8). Được gọi từ [ChatController.send](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts#L29).

- [ChatService.markRead(userId, connectionId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L36) — Kiểm tra thành viên, ghi trạng thái đọc rồi phát chat:read mang số tin thay đổi. Gọi [ChatService.membership](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L16), [ChatRepository.markRead](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L48), [ioInstance](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L8). Được gọi từ [ChatController.markRead](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts#L42).

- [ChatService.unread(userId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L44) — Trả danh sách số chưa đọc theo hội thoại. Gọi [ChatRepository.unreadCounts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L59). Được gọi từ [ChatController.unread](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.controller.ts#L15).

### [chat.repository.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts)

- [ChatRepository.constructor(db)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L7) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`.

- [ChatRepository.findMembership(connectionId, userId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L9) — Tìm kết nối active theo mã và yêu cầu người gọi là một trong hai thành viên. Được gọi từ [ChatService.membership](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L16).

- [ChatRepository.listMessages(connectionId, { page, limit })](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L21) — Đếm tin rồi tính offset từ cuối cuộc hội thoại. Bên trong trang, tin được trả theo thời gian tăng dần kèm tên người gửi. Được gọi từ [ChatService.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L22).

- [ChatRepository.createMessage(connectionId, senderId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L39) — Ghi một tin kèm mã quan hệ, tác giả, nội dung và loại; trả dòng vừa lưu. Được gọi từ [ChatService.send](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L28).

- [ChatRepository.markRead(connectionId, userId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L48) — Điền thời điểm đọc trên các tin chưa đọc của người kia trong hội thoại và trả số dòng đổi. Được gọi từ [ChatService.markRead](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L36).

- [ChatRepository.unreadCounts(userId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.repository.ts#L59) — Đếm tin chưa đọc theo từng quan hệ active của tài khoản, bỏ tin chính mình gửi. Được gọi từ [ChatService.unread](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.service.ts#L44).

### [chat.validation.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.validation.ts)

- [connectionParam](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `connectionId` — `z.string().uuid()`

- [messageSchema](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.validation.ts#L5) — Ràng buộc của từng trường bên dưới.
  - `content` — `z.string().trim().min(1).max(5000)`
  - `messageType` — `z.enum(["text", "image"]).default("text")`

- [messageQuery](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.validation.ts#L9) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(50)`

- [MessagePayload](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.validation.ts#L14) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `messageSchema`.

- [MessageQuery](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.validation.ts#L15) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `messageQuery`.

- [ConnectionParam](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/chat/chat.validation.ts#L16) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `connectionParam`.

[Về mục lục dự án](../../README.md)
