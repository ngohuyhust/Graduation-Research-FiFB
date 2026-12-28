# Tài khoản và thông tin cá nhân: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `GET /users/me`<br>`GET /users` | — | — | — | Chỉ có lỗi chung |
| `PATCH /users/me` | Tài khoản bị xóa trong lúc xử lý | 404 | `NOT_FOUND` | User not found |
| `PATCH /users/:id/status`<br>`GET /users/:id` | Không có user | 404 | `NOT_FOUND` | User not found |
