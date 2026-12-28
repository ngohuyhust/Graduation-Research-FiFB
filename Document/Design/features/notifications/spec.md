# Thông báo trong ứng dụng và số chưa đọc

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Khi Admin duyệt bài tập, backend phải lưu kết quả để Lan xem được kể cả khi lúc đó cô chưa mở web.

## Lần theo mã khi đánh dấu tất cả đã đọc

[NotificationsPage.jsx · markAllRead](../../../../client/src/pages/user/NotificationsPage.jsx#L17) → [notificationApi.js · markAllRead](../../../../client/src/api/notificationApi.js#L7) → [PATCH /notifications/read-all](../../../../server/src/modules/notifications/notifications.routes.ts) → [NotificationsService.markAllRead](../../../../server/src/modules/notifications/notifications.service.ts#L14) → [NotificationsRepository.markAllRead](../../../../server/src/modules/notifications/notifications.repository.ts#L77)

Nút trên web gọi markAllRead không truyền mã người dùng. Backend dùng req.auth.userId, nên phạm vi cập nhật do phiên xác thực quyết định. Repository giới hạn cả recipient_id và read_at IS NULL, sau đó phát notification:count bằng 0 tới phòng riêng. Route dùng HTTP 204. React tải lại danh sách, còn listener socket có thể cập nhật huy hiệu độc lập.

```mermaid
sequenceDiagram
    autonumber
    participant UI as NotificationsPage
    participant P0 as NotificationsRoutes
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

2. Sau khi giao dịch commit, publishNotification phát notification:new đến phòng riêng của người nhận, đếm những dòng read_at còn trống và phát notification:count. React lắng nghe để cập nhật giao diện.

3. Khi mở danh sách, web đọc các dòng của chính tài khoản theo thứ tự mới trước. Đánh dấu một hoặc tất cả đã đọc sẽ ghi thời điểm đọc và cập nhật số chưa đọc.

## Ví dụ để tự đối chiếu

Sau khi Admin duyệt bài tập, mở trang Notifications của người gửi, đánh dấu đã đọc rồi tải lại. Thông báo vẫn có trong danh sách, số chưa đọc giảm.
