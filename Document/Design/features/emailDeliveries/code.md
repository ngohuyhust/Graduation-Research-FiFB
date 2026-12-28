# Gửi email và tra kết quả gửi: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /admin/email-deliveries`

[AdminEmailDeliveriesPage.jsx](../../../../client/src/pages/admin/AdminEmailDeliveriesPage.jsx) · [emailDeliveries.repository.ts](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts) · [emailDeliveries.service.ts](../../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts) · [admin.routes.ts](../../../../server/src/modules/admin/admin.routes.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../../server/src/routes.ts) và [route Express](../../../../server/src/modules/admin/admin.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [emailDeliveries.service.ts](../../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts)


- [EmailDeliveriesService.list(query)](../../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts#L5) — Lấy danh sách trong bộ nhớ, tính chỉ số bắt đầu, cắt đúng số phần tử của trang rồi thêm tổng số bản ghi. Gọi [EmailDeliveriesRepository.listDeliveries](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts). Được gọi từ [GET /admin/email-deliveries](../../../../server/src/modules/admin/admin.routes.ts).

### [emailDeliveries.repository.ts](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts)

- [EmailDeliveriesRepository.sendWithResend(apiKey, fromEmail, email)](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts) — Gửi yêu cầu tới API của Resend rồi trả `id` của email. Resend trả lỗi thì ném lỗi kèm mã HTTP và nội dung. Được gọi từ [EmailDeliveriesRepository.sendEmail](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts).

- [EmailDeliveriesRepository.logDelivery(_client, payload)](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts) — Tạo dòng nhật ký với mã tăng theo độ dài mảng và thời điểm hiện tại. Trả chính đối tượng vừa thêm để bên gửi cập nhật tiếp. Được gọi từ [EmailDeliveriesRepository.sendEmail](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts).

- [EmailDeliveriesRepository.sendEmail(client, { to, subject, html, text, templateKey, metadata, notificationId })](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts) — Thiếu cấu hình thì ghi failed và ném lỗi. Nếu đủ, ghi pending trước khi gửi; thành công cập nhật sent, sent_at và mã nhà cung cấp, lỗi thì ghi failed cùng lý do rồi ném tiếp. Gọi [EmailDeliveriesRepository.logDelivery](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts), [EmailDeliveriesRepository.sendWithResend](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts). Được gọi từ [AuthService.register](../../../../server/src/modules/auth/auth.service.ts#L75), [AuthService.requestPasswordReset](../../../../server/src/modules/auth/auth.service.ts#L196).

- [EmailDeliveriesRepository.listDeliveries()](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts) — Sao chép mảng rồi đảo thứ tự để Admin thấy lần gửi mới nhất trước. Được gọi từ [EmailDeliveriesService.list](../../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts#L5).

### [emailDeliveries.validation.ts](../../../../server/src/modules/emailDeliveries/emailDeliveries.validation.ts)

- [deliveryQuerySchema](../../../../server/src/modules/emailDeliveries/emailDeliveries.validation.ts#L5) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().max(MAX_INT).default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`

- [DeliveryQuery](../../../../server/src/modules/emailDeliveries/emailDeliveries.validation.ts#L10) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `deliveryQuerySchema`.

### [emailDeliveries.types.ts](../../../../server/src/modules/emailDeliveries/emailDeliveries.types.ts)

- [EmailPayload](../../../../server/src/modules/emailDeliveries/emailDeliveries.types.ts#L1) — Khai báo trong file: `export interface EmailPayload { to: string; subject: string; html?: string; text?: string; templateKey: string; metadata?: Record<string, unknown>; notificationId?: string; }`.

- [DeliveryPayload](../../../../server/src/modules/emailDeliveries/emailDeliveries.types.ts#L10) — Khai báo trong file: `export interface DeliveryPayload extends EmailPayload { status: "pending" | "sent" | "failed"; providerMessageId?: string | null; errorMessage?: string; }`.

- [DeliveryRow](../../../../server/src/modules/emailDeliveries/emailDeliveries.types.ts#L15) — Các trường của cấu trúc gồm `id`, `notification_id`, `recipient_email`, `subject`, `template_key`, `status`, `provider_message_id`, `error_message`, `metadata`, `created_at`, `sent_at`.
