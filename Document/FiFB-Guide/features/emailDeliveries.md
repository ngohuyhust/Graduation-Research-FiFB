# Gửi email và tra kết quả gửi

Khi Lan đăng ký nhưng chưa thấy thư, Admin cần biết FiFB đã gọi nhà cung cấp email thành công hay gặp lỗi.

## Lần theo mã khi mở lịch sử gửi thư của API

[AdminEmailDeliveriesPage.jsx · AdminEmailDeliveriesPage](../../../client/src/pages/admin/AdminEmailDeliveriesPage.jsx#L12) → [adminApi.js · emailDeliveries](../../../client/src/api/adminApi.js#L13) → [AdminController.listEmailDeliveries](../../../server/src/modules/admin/admin.controller.ts#L71) → [AdminService.listEmailDeliveries](../../../server/src/modules/admin/admin.service.ts#L41) → [EmailDeliveriesService.list](../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts#L10) → [EmailDeliveriesRepository.listDeliveries](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L94)

useAsync yêu cầu 50 lần gửi gần nhất. listDeliveries sao chép rồi đảo mảng, list cắt theo page và limit và trả items cùng tổng. DataTable đọc bản ghi để vẽ trạng thái. Có một chi tiết khi dò giao diện: cột người nhận đọc row.to nhưng logDelivery đặt tên trường recipient_email, nên dòng có địa chỉ vẫn có thể hiện dấu gạch. Gửi email là đường khác: AuthService.register gọi sendEmail sau giao dịch đăng ký. logDelivery trả tham chiếu đến chính phần tử trong mảng nên việc gán pending.status sau khi SendGrid trả về cũng đổi dòng Admin đọc lại.

```mermaid
sequenceDiagram
    autonumber
    participant UI as AdminEmailDeliveriesPage
    participant P0 as AdminController
    participant P1 as AdminService
    participant P2 as EmailDeliveriesService
    participant P3 as EmailDeliveriesRepository
    participant Store as Bộ nhớ API
    UI->>P0: GET /api/admin/email-deliveries → listEmailDeliveries()
    P0->>P1: listEmailDeliveries()
    P1->>P2: list()
    P2->>P3: listDeliveries()
    P3->>Store: Đọc bản sao mảng memoryDeliveries theo thứ tự đảo
    Store-->>P3: Kết quả
    P3-->>P2: Mảng theo thứ tự mới nhất trước
    P2->>P2: slice rồi paginate
    P2-->>P1: Trang lịch sử gửi
    P0-->>UI: Phản hồi HTTP
```

## Vì sao một lần gửi chỉ có một dòng lịch sử?

`logDelivery` gọi `memoryDeliveries.push(row)` và trả chính `row`. Biến mang tên `pending` trong `sendEmail` giữ tham chiếu đến đối tượng đó. Khi nhà cung cấp trả thành công, phép gán `pending.status = "sent"` sửa luôn phần tử đang nằm trong mảng. Bước đọc của Admin dùng `[...this.memoryDeliveries].reverse()`, tức là đảo một mảng mới để thứ tự lưu nội bộ được giữ nguyên. Hai tiến trình API sẽ có hai mảng riêng. [Cấu trúc lưu và đường ghi](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts)

```mermaid
sequenceDiagram
    participant A as AuthService
    participant R as EmailDeliveriesRepository
    participant M as memoryDeliveries
    participant S as SendGrid
    A->>R: sendEmail với địa chỉ, nội dung và templateKey
    alt Thiếu API key hoặc địa chỉ gửi
        R->>M: logDelivery tạo dòng failed
        R-->>A: Ném lỗi cấu hình
    else Đủ cấu hình
        R->>M: logDelivery tạo pending và trả row
        R->>S: sendWithSendGrid gửi message
        alt SendGrid chấp nhận
            S-->>R: Header có thể có x-message-id
            R->>M: Đổi cùng row thành sent và ghi sent_at
        else SendGrid báo lỗi
            R->>M: Đổi cùng row thành failed và lưu lý do
            R-->>A: Ném lại lỗi của nhà cung cấp
        end
    end
```

## Người dùng gặp tính năng ở đâu?

Người dùng của web và Flutter đều có thể kích hoạt gửi thư qua luồng auth. Màn tra tình trạng gửi là của Admin trên React.

## Từ thao tác đến kết quả

1. Auth tạo nội dung thư xác minh hoặc đặt lại mật khẩu và chuyển người nhận, tiêu đề, nội dung cho bộ gửi email.

2. Nếu thiếu cấu hình SendGrid, hệ thống ghi failed và báo lỗi. Nếu có cấu hình, hệ thống ghi pending, gọi SendGrid, rồi chuyển thành sent và lưu mã của nhà cung cấp nếu có, hoặc failed kèm lỗi.

3. Admin mở trang email để xem các lần gửi mới trước. Danh sách được giữ trong bộ nhớ của tiến trình API; khi tiến trình khởi động lại, lịch sử trong bộ nhớ mất.

## Ví dụ để tự đối chiếu

Trạng thái sent cho biết lời gọi gửi đến nhà cung cấp thành công. Để kiểm tra luồng xác minh đầu cuối, cần mở hộp thư và nhập OTP thực tế vào FiFB.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /admin/email-deliveries`

[AdminEmailDeliveriesPage.jsx](../../../client/src/pages/admin/AdminEmailDeliveriesPage.jsx) · [emailDeliveries.repository.ts](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts) · [emailDeliveries.service.ts](../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts) · [admin.controller.ts](../../../server/src/modules/admin/admin.controller.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [emailDeliveries.module.ts](../../../server/src/modules/emailDeliveries/emailDeliveries.module.ts)

**EmailDeliveriesModule**. Nest khởi tạo `EmailDeliveriesRepository`, `EmailDeliveriesService`. Cho module khác dùng `EmailDeliveriesRepository`, `EmailDeliveriesService`.

### [emailDeliveries.service.ts](../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts)

- [EmailDeliveriesService.constructor(repository)](../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts#L8) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `repository`.

- [EmailDeliveriesService.list(query)](../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts#L10) — Lấy danh sách trong bộ nhớ, tính chỉ số bắt đầu, cắt đúng số phần tử của trang rồi thêm tổng số bản ghi. Gọi [EmailDeliveriesRepository.listDeliveries](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L94). Được gọi từ [AdminService.listEmailDeliveries](../../../server/src/modules/admin/admin.service.ts#L41).

### [emailDeliveries.repository.ts](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts)

- [EmailDeliveriesRepository.hasSendGridConfig()](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L11) — Kiểm tra có cả API key và địa chỉ người gửi. Được gọi từ [EmailDeliveriesRepository.sendEmail](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L53).

- [EmailDeliveriesRepository.createSendGridMessage({ to, subject, html, text })](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L15) — Ghép địa chỉ người nhận, người gửi, tiêu đề, văn bản và HTML thành payload của SendGrid. Được gọi từ [EmailDeliveriesRepository.sendEmail](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L53).

- [EmailDeliveriesRepository.sendWithSendGrid(message)](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L30) — Gắn API key, gọi SendGrid rồi đọc x-message-id trong header phản hồi. Được gọi từ [EmailDeliveriesRepository.sendEmail](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L53).

- [EmailDeliveriesRepository.logDelivery(_client, payload)](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L36) — Tạo dòng nhật ký với mã tăng theo độ dài mảng và thời điểm hiện tại. Trả chính đối tượng vừa thêm để bên gửi cập nhật tiếp. Được gọi từ [EmailDeliveriesRepository.sendEmail](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L53).

- [EmailDeliveriesRepository.sendEmail(client, { to, subject, html, text, templateKey, metadata, notificationId })](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L53) — Thiếu cấu hình thì ghi failed và ném lỗi. Nếu đủ, ghi pending trước khi gửi; thành công cập nhật sent, sent_at và mã nhà cung cấp, lỗi thì ghi failed cùng lý do rồi ném tiếp. Gọi [EmailDeliveriesRepository.hasSendGridConfig](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L11), [EmailDeliveriesRepository.logDelivery](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L36), [EmailDeliveriesRepository.sendWithSendGrid](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L30), [EmailDeliveriesRepository.createSendGridMessage](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L15). Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L86), [AuthService.requestPasswordReset](../../../server/src/modules/auth/auth.service.ts#L193).

- [EmailDeliveriesRepository.listDeliveries()](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L94) — Sao chép mảng rồi đảo thứ tự để Admin thấy lần gửi mới nhất trước. Được gọi từ [EmailDeliveriesService.list](../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts#L10).

### [emailDeliveries.validation.ts](../../../server/src/modules/emailDeliveries/emailDeliveries.validation.ts)

- [deliveryQuerySchema](../../../server/src/modules/emailDeliveries/emailDeliveries.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`

- [DeliveryQuery](../../../server/src/modules/emailDeliveries/emailDeliveries.validation.ts#L9) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `deliveryQuerySchema`.

### [emailDeliveries.types.ts](../../../server/src/modules/emailDeliveries/emailDeliveries.types.ts)

- [EmailPayload](../../../server/src/modules/emailDeliveries/emailDeliveries.types.ts#L1) — Khai báo trong file: `export interface EmailPayload { to: string; subject: string; html?: string; text?: string; templateKey: string; metadata?: Record<string, unknown>; notificationId?: string; }`.

- [DeliveryPayload](../../../server/src/modules/emailDeliveries/emailDeliveries.types.ts#L10) — Khai báo trong file: `export interface DeliveryPayload extends EmailPayload { status: "pending" | "sent" | "failed"; providerMessageId?: string | null; errorMessage?: string; }`.

- [DeliveryRow](../../../server/src/modules/emailDeliveries/emailDeliveries.types.ts#L15) — Các trường của cấu trúc gồm `id`, `notification_id`, `recipient_email`, `subject`, `template_key`, `status`, `provider_message_id`, `error_message`, `metadata`, `created_at`, `sent_at`.

[Về mục lục dự án](../README.md)
