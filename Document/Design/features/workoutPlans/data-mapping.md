# Soạn lịch tập và xem buổi hôm nay: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `GET /workout-plans`<br>`GET /workout-plans/today` | — | — | — | Chỉ có lỗi chung |
| `POST /workout-plans`<br>`PATCH /workout-plans/:id` | Hai bài cùng `dayNumber` và `sortOrder` | 409 | `CONFLICT` | Workout plan item order must be unique per day |
| | Lịch trỏ tới ngày không có bài tập | 400 | `BAD_REQUEST` | Scheduled days must contain at least one exercise |
| | Có bài không tồn tại hoặc không active | 400 | `BAD_REQUEST` | Exercise must be active |
| | Một `weekday` xuất hiện hai lần | 400 | `VALIDATION_ERROR` | Zod, "Each weekday can have only one workout day per plan" |
| `GET /workout-plans/:id`<br>`PATCH /workout-plans/:id`<br>`DELETE /workout-plans/:id` | Không có plan, hoặc plan của người khác | 404 | `NOT_FOUND` | Workout plan not found |

### Ví dụ: trùng thứ tự bài tập

Đây là lỗi nghiệp vụ duy nhất có `details`.

```http
POST /api/v1/workout-plans
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "title": "Push day",
  "items": [
    { "exerciseId": "11111111-1111-4111-8111-111111111111", "dayNumber": 1, "sortOrder": 1 },
    { "exerciseId": "22222222-2222-4222-8222-222222222222", "dayNumber": 1, "sortOrder": 1 }
  ]
}
```

```http
HTTP/1.1 409 Conflict

{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "message": "Workout plan item order must be unique per day",
    "details": { "dayNumber": 1, "sortOrder": 1 }
  },
  "requestId": "…"
}
```
