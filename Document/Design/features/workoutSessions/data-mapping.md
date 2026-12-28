# Tập trực tiếp, lưu set, phục hồi và thống kê: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `GET /workout-sessions`<br>`GET /workout-sessions/stats` | — | — | — | Chỉ có lỗi chung |
| `POST /workout-sessions` | Không có `clientOperationId`; plan không tồn tại hoặc của người khác | 404 | `NOT_FOUND` | Workout plan not found |
| | Plan đã lưu trữ; hoặc có `clientOperationId` mà plan không tồn tại hay của người khác | 404 | `NOT_FOUND` | Active workout plan not found |
| | `dayNumber` không có bài tập | 400 | `VALIDATION_ERROR` | Workout day has no exercises |
| | Có `dayNumber` mà thiếu `workoutPlanId` | 400 | `VALIDATION_ERROR` | Zod, "A workout day requires a plan" |
| | Dùng lại `clientOperationId` với nội dung khác | 409 | `CONFLICT` | Operation ID was already used for a different session |
| `GET /workout-sessions/progression/:exerciseId` | Không có bài tập | 404 | `NOT_FOUND` | Exercise not found |
| `GET /workout-sessions/:id` | Không có buổi tập, hoặc của người khác | 404 | `NOT_FOUND` | Workout session not found |
| `PATCH /workout-sessions/:id` | Body rỗng | 400 | `VALIDATION_ERROR` | Zod, "At least one field is required" |
| | Không có buổi tập, của người khác, hoặc đã kết thúc (trừ khi gửi `completed: true`) | 404 | `NOT_FOUND` | Workout session not found |
| `POST /workout-sessions/:id/logs`<br>`PUT /workout-sessions/:id/logs/:logId` | Thiếu cả reps, cân nặng và thời gian | 400 | `VALIDATION_ERROR` | Zod, "A log must include reps, weight, or duration" |
| `POST /workout-sessions/:id/logs` | Không có buổi tập, của người khác, hoặc đã kết thúc | 404 | `NOT_FOUND` | Active workout session not found |
| | Bài không active, **không** gửi `clientOperationId` | 400 | `BAD_REQUEST` | Exercise must be active |
| | Bài không active, **có** gửi `clientOperationId` | 400 | `VALIDATION_ERROR` | Exercise must be active |
| | Bài đã bị thay bằng bài khác trong buổi tập | 409 | `CONFLICT` | This exercise was replaced. Review the pending set. |
| | Dùng lại `clientOperationId` với nội dung khác | 409 | `CONFLICT` | Operation ID was already used for a different set |
| `PUT /workout-sessions/:id/logs/:logId` | Buổi tập không có, của người khác hoặc đã kết thúc; set không có, đã xóa hoặc thuộc bài khác | 404 | `NOT_FOUND` | Active session or set not found |
| `DELETE /workout-sessions/:id/logs/:logId` | Buổi tập không có, của người khác hoặc đã kết thúc | 404 | `NOT_FOUND` | Active session or set not found |
| | Set không có hoặc đã xóa | 200 | — | Không phải lỗi, trả `deleted: true` |
| `GET /workout-sessions/:id/previous` | Không có buổi tập, hoặc của người khác | 404 | `NOT_FOUND` | Session not found |

**Gửi lại an toàn.** Mất mạng khi tạo buổi tập hoặc ghi set thì gửi lại đúng body cũ với cùng `clientOperationId`:

| Lần gửi | Body | Kết quả |
|---|---|---|
| 1 | `clientOperationId: A`, 8 reps | 201, tạo set |
| 2 | `clientOperationId: A`, 8 reps | 201, trả lại set cũ, không tạo thêm |
| 3 | `clientOperationId: A`, 10 reps | 409 `CONFLICT` |
