# Gửi email và tra kết quả gửi: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Tính năng này không có bảng trong PostgreSQL. Lịch sử gửi nằm trong một mảng của process, là biến cấp module và **mất khi server restart**.

| Field | Nội dung |
|---|---|
| `id` | Số thứ tự trong process, dạng chuỗi |
| `notification_id` | Thông báo liên quan, hoặc `null` |
| `recipient_email`, `subject`, `template_key` | Người nhận, tiêu đề, loại email |
| `status` | `pending`, `sent` hoặc `failed` |
| `provider_message_id` | ID do Resend trả về |
| `error_message` | Lý do thất bại |
| `metadata` | Dữ liệu kèm theo, ví dụ `userId` |
| `created_at`, `sent_at` | Lúc tạo và lúc gửi xong. `sent_at` chỉ có khi gửi thành công |

Email được gửi sau khi transaction của [auth](../auth/data.md) commit.
