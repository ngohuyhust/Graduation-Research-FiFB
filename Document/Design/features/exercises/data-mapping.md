# Thư viện bài tập và duyệt bài: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `GET /exercises`<br>`GET /admin/exercises` | — | — | — | Chỉ có lỗi chung |
| `GET /exercises/:id` | Không có bài tập, hoặc bài không active | 404 | `NOT_FOUND` | Exercise not found |
| `POST /exercises` | `externalId` trùng, hoặc ID taxonomy không tồn tại | 500 | `SERVER_ERROR` | Xem [G3](../../05-error-mapping.md#7-hành-vi-cần-sửa) |
| `PATCH /exercises/:id` | Không có bài tập | 404 | `NOT_FOUND` | Exercise not found |
| | `externalId` trùng, hoặc ID taxonomy không tồn tại | 500 | `SERVER_ERROR` | Xem [G3](../../05-error-mapping.md#7-hành-vi-cần-sửa) |
| `PATCH /admin/exercises/:id/review` | `rejected` mà thiếu `rejectionReason` | 400 | `VALIDATION_ERROR` | Zod, "Rejection reason is required" |
| | Không có bài tập | 404 | `NOT_FOUND` | Exercise not found |
| | Bài đang `active` hoặc `inactive` | 409 | `CONFLICT` | Only pending or rejected exercises can be reviewed |
| `PATCH /admin/exercises/:id/deactivate` | Không có bài tập | 404 | `NOT_FOUND` | Exercise not found |
