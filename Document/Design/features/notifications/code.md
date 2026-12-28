# Thông báo trong ứng dụng và số chưa đọc: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /notifications`
- `PATCH /notifications/read-all`
- `PATCH /notifications/:id/read`

[NotificationsPage.jsx](../../../../client/src/pages/user/NotificationsPage.jsx) · [SocketContext.jsx](../../../../client/src/contexts/SocketContext.jsx) · [notifications.repository.ts](../../../../server/src/modules/notifications/notifications.repository.ts) · [notifications.routes.ts](../../../../server/src/modules/notifications/notifications.routes.ts) · [notifications.service.ts](../../../../server/src/modules/notifications/notifications.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../../server/src/routes.ts) và [route Express](../../../../server/src/modules/notifications/notifications.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [notifications.service.ts](../../../../server/src/modules/notifications/notifications.service.ts)


- [NotificationsService.listMine(userId, query)](../../../../server/src/modules/notifications/notifications.service.ts#L5) — Đổi các dòng và tổng số của repository thành trang thông báo. Gọi [NotificationsRepository.listMine](../../../../server/src/modules/notifications/notifications.repository.ts#L51). Được gọi từ [GET /notifications](../../../../server/src/modules/notifications/notifications.routes.ts).

- [NotificationsService.markRead(userId, id)](../../../../server/src/modules/notifications/notifications.service.ts#L10) — Đóng gói kết quả cập nhật vào thuộc tính notification. Gọi [NotificationsRepository.markRead](../../../../server/src/modules/notifications/notifications.repository.ts#L64). Được gọi từ [PATCH /notifications/:id/read](../../../../server/src/modules/notifications/notifications.routes.ts).

- [NotificationsService.markAllRead(userId)](../../../../server/src/modules/notifications/notifications.service.ts#L14) — Chờ repository ghi trạng thái đã đọc cho cả danh sách. Gọi [NotificationsRepository.markAllRead](../../../../server/src/modules/notifications/notifications.repository.ts#L77). Được gọi từ [PATCH /notifications/read-all](../../../../server/src/modules/notifications/notifications.routes.ts).

### [notifications.repository.ts](../../../../server/src/modules/notifications/notifications.repository.ts)

- [NotificationPayload](../../../../server/src/modules/notifications/notifications.repository.ts#L5) — Khai báo trong file: `export interface NotificationPayload { recipientId: string; actorId?: string | null; type: string; title: string; content?: string | null; actionUrl?: string; isImportant?: boolean; metadata?: Record<string, unknown>; }`.


- [NotificationsRepository.createNotification(client, payload)](../../../../server/src/modules/notifications/notifications.repository.ts#L16) — INSERT bằng client được truyền vào hoặc DB mặc định. Chỉ ghi DB và trả dòng vừa tạo, chưa phát sự kiện. Được gọi từ [ExercisesService.reviewExercise](../../../../server/src/modules/exercises/exercises.service.ts#L72), [UsersService.updateUserStatus](../../../../server/src/modules/users/users.service.ts#L39).

- [NotificationsRepository.publishNotification(notification)](../../../../server/src/modules/notifications/notifications.repository.ts#L37) — Bên gọi dùng sau khi giao dịch commit. Phát notification:new, đếm lại số chưa đọc rồi phát notification:count. Lỗi chỉ được ghi log, không làm hỏng thay đổi đã lưu. Được gọi từ [ExercisesService.reviewExercise](../../../../server/src/modules/exercises/exercises.service.ts#L72), [UsersService.updateUserStatus](../../../../server/src/modules/users/users.service.ts#L39).

- [NotificationsRepository.listMine(userId, { page, limit })](../../../../server/src/modules/notifications/notifications.repository.ts#L51) — Đếm và lấy thông báo theo recipient_id, sắp xếp mới nhất trước. Được gọi từ [NotificationsService.listMine](../../../../server/src/modules/notifications/notifications.service.ts#L5).

- [NotificationsRepository.markRead(userId, id)](../../../../server/src/modules/notifications/notifications.repository.ts#L64) — Điền read_at nếu còn trống, giới hạn đúng người nhận. Đếm và phát lại số chưa đọc, trả dòng cập nhật hoặc null. Được gọi từ [NotificationsService.markRead](../../../../server/src/modules/notifications/notifications.service.ts#L10).

- [NotificationsRepository.markAllRead(userId)](../../../../server/src/modules/notifications/notifications.repository.ts#L77) — Đánh dấu toàn bộ dòng chưa đọc của người nhận rồi phát số đếm bằng 0. Được gọi từ [NotificationsService.markAllRead](../../../../server/src/modules/notifications/notifications.service.ts#L14).

### [notifications.validation.ts](../../../../server/src/modules/notifications/notifications.validation.ts)

- [notificationQuerySchema](../../../../server/src/modules/notifications/notifications.validation.ts#L5) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().max(MAX_INT).default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`

- [NotificationQuery](../../../../server/src/modules/notifications/notifications.validation.ts#L10) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `notificationQuerySchema`.
