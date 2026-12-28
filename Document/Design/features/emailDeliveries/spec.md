# Gửi email và tra kết quả gửi

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Khi Lan đăng ký nhưng chưa thấy thư, Admin cần biết FiFB đã gọi nhà cung cấp email thành công hay gặp lỗi.

## Lần theo mã khi mở lịch sử gửi thư của API

[AdminEmailDeliveriesPage.jsx · AdminEmailDeliveriesPage](../../../../client/src/pages/admin/AdminEmailDeliveriesPage.jsx#L12) → [adminApi.js · emailDeliveries](../../../../client/src/api/adminApi.js#L13) → [GET /admin/email-deliveries](../../../../server/src/modules/admin/admin.routes.ts) → [EmailDeliveriesService.list](../../../../server/src/modules/emailDeliveries/emailDeliveries.service.ts#L5) → [EmailDeliveriesRepository.listDeliveries](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts)

useAsync yêu cầu 50 lần gửi gần nhất. listDeliveries sao chép rồi đảo mảng, list cắt theo page và limit và trả items cùng tổng. DataTable đọc bản ghi để vẽ trạng thái. Có một chi tiết khi dò giao diện: cột người nhận đọc row.to nhưng logDelivery đặt tên trường recipient_email, nên dòng có địa chỉ vẫn có thể hiện dấu gạch. Gửi email là đường khác: AuthService.register gọi sendEmail trước khi giao dịch đăng ký commit. logDelivery trả tham chiếu đến chính phần tử trong mảng nên việc gán pending.status sau khi Resend trả về cũng đổi dòng Admin đọc lại.

```mermaid
sequenceDiagram
    autonumber
    participant UI as AdminEmailDeliveriesPage
    participant P0 as AdminRoutes
    participant P2 as EmailDeliveriesService
    participant P3 as EmailDeliveriesRepository
    participant Store as Bộ nhớ API
    UI->>P0: GET /api/admin/email-deliveries → listEmailDeliveries()
    P0->>P2: list()
    P2->>P3: listDeliveries()
    P3->>Store: Đọc bản sao mảng memoryDeliveries theo thứ tự đảo
    Store-->>P3: Kết quả
    P3-->>P2: Mảng theo thứ tự mới nhất trước
    P2->>P2: slice rồi paginate
    P2-->>P0: Trang lịch sử gửi
    P0-->>UI: Phản hồi HTTP
```

## Vì sao một lần gửi chỉ có một dòng lịch sử?

`logDelivery` gọi `memoryDeliveries.push(row)` và trả chính `row`. Biến mang tên `pending` trong `sendEmail` giữ tham chiếu đến đối tượng đó. Khi nhà cung cấp trả thành công, phép gán `pending.status = "sent"` sửa luôn phần tử đang nằm trong mảng. Bước đọc của Admin dùng `[...memoryDeliveries].reverse()`, tức là đảo một mảng mới để thứ tự lưu nội bộ được giữ nguyên. Hai tiến trình API sẽ có hai mảng riêng. [Cấu trúc lưu và đường ghi](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts)

```mermaid
sequenceDiagram
    participant A as AuthService
    participant R as EmailDeliveriesRepository
    participant M as memoryDeliveries
    participant S as Resend
    A->>R: sendEmail với địa chỉ, nội dung và templateKey
    alt Thiếu API key hoặc địa chỉ gửi
        R->>M: logDelivery tạo dòng failed
        R-->>A: Ném lỗi cấu hình
    else Đủ cấu hình
        R->>M: logDelivery tạo pending và trả row
        R->>S: sendWithResend gửi message
        alt Resend chấp nhận
            S-->>R: Trả id của email
            R->>M: Đổi cùng row thành sent và ghi sent_at
        else Resend báo lỗi
            R->>M: Đổi cùng row thành failed và lưu lý do
            R-->>A: Ném lại lỗi của nhà cung cấp
        end
    end
```

## Người dùng gặp tính năng ở đâu?

Người dùng của web và Flutter đều có thể kích hoạt gửi thư qua luồng auth. Màn tra tình trạng gửi là của Admin trên React.

## Từ thao tác đến kết quả

1. Auth tạo nội dung thư xác minh hoặc đặt lại mật khẩu và chuyển người nhận, tiêu đề, nội dung cho bộ gửi email.

2. Nếu thiếu cấu hình Resend, hệ thống ghi failed và báo lỗi. Nếu có cấu hình, hệ thống ghi pending, gọi Resend, rồi chuyển thành sent và lưu mã của nhà cung cấp nếu có, hoặc failed kèm lỗi.

3. Admin mở trang email để xem các lần gửi mới trước. Danh sách được giữ trong bộ nhớ của tiến trình API; khi tiến trình khởi động lại, lịch sử trong bộ nhớ mất.

## Ví dụ để tự đối chiếu

Trạng thái sent cho biết lời gọi gửi đến nhà cung cấp thành công. Để kiểm tra luồng xác minh đầu cuối, cần mở hộp thư và nhập OTP thực tế vào FiFB.
