# Danh mục dụng cụ, bộ phận và nhóm cơ: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `GET /exercise-taxonomy/bodyParts`<br>`GET /exercise-taxonomy/equipments`<br>`GET /exercise-taxonomy/muscles` | — | — | — | Chỉ có lỗi chung |
| `POST /exercise-taxonomy/bodyParts`<br>`POST /exercise-taxonomy/equipments`<br>`POST /exercise-taxonomy/muscles` | Tên đã có | 201 | — | Không phải lỗi, trả lại mục đã có |
| `PATCH /exercise-taxonomy/:kind/:id` | Tên mới trùng mục khác | 409 | `CONFLICT` | That name already exists |
| | Không có mục | 404 | `NOT_FOUND` | Taxonomy item not found |
| `DELETE /exercise-taxonomy/:kind/:id` | Mục đang được dùng | 409 | `CONFLICT` | This taxonomy item is in use |
| | Không có mục | 404 | `NOT_FOUND` | Taxonomy item not found |
