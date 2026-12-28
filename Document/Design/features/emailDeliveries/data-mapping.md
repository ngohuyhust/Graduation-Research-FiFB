# Gửi email và tra kết quả gửi: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `GET /admin/email-deliveries` | — | — | — | Chỉ có lỗi chung |

Lỗi gửi email không xuất hiện ở route này mà ở route đã gọi gửi: [đăng ký và quên mật khẩu](../auth/data-mapping.md), xem G1 và G2 trong [danh sách cần sửa](../../05-error-mapping.md#7-hành-vi-cần-sửa).
