# Thông báo trong ứng dụng và số chưa đọc: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `GET /notifications`<br>`PATCH /notifications/read-all` | — | — | — | Chỉ có lỗi chung |
| `PATCH /notifications/:id/read` | Không có thông báo, hoặc của người khác | 200 | — | `notification: null`, không trả 404 |
