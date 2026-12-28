# Đánh dấu bài tập yêu thích: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `GET /favorites` | — | — | — | Chỉ có lỗi chung |
| `POST /favorites` | Bài không tồn tại hoặc không active | 400 | `BAD_REQUEST` | Exercise must be active |
| | Bài đã được yêu thích | 201 | — | Không phải lỗi, trả lại bản ghi đã có |
| `GET /favorites/:id` | Không có bài tập | 200 | — | `isFavorite: false` |
| `DELETE /favorites/:id` | Bài chưa được yêu thích | 204 | — | Không phải lỗi |
