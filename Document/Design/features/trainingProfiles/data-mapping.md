# Khai báo hồ sơ tập luyện: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `GET /users/me/training-profile` | Chưa có hồ sơ tập | 200 | — | Không phải lỗi, trả `profile: null` |
| `PUT /users/me/training-profile` | Có ID dụng cụ không tồn tại | 400 | `VALIDATION_ERROR` | Invalid equipments selection |
| | Có ID nhóm cơ không tồn tại | 400 | `VALIDATION_ERROR` | Invalid muscles selection |
| | Có ID bài tập không tồn tại, hoặc không active và chưa từng bị đánh dấu không thích | 400 | `VALIDATION_ERROR` | Invalid exercises selection |
| | Mảng ID có phần tử trùng | 400 | `VALIDATION_ERROR` | Zod, "Duplicate IDs" ở field đó |

Ba lỗi "Invalid … selection" có `details: null`.
