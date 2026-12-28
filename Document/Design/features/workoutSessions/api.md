# Tập trực tiếp, lưu set, phục hồi và thống kê: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/workout-sessions` | cả hai | user, trainer | 200 | `{ items, page, limit, total, totalPages }`, mỗi hàng có `logged_sets` | OK |
| POST | `/workout-sessions` | cả hai | user, trainer | 201 | `{ session }` | Workout session started |
| GET | `/workout-sessions/stats` | cả hai | user, trainer | 200 | `{ totalSessions, thisWeekSessions, totalVolumeKg, currentStreak, longestStreak, weeklyVolume, topExercises }` | OK |
| GET | `/workout-sessions/progression/:exerciseId` | cả hai | user, trainer | 200 | `{ exerciseId, exerciseName, progression, personalRecord }` | OK |
| GET | `/workout-sessions/:id` | cả hai | user, trainer | 200 | `{ session }` kèm `logs`, `planned_exercises` | OK |
| PATCH | `/workout-sessions/:id` | cả hai | user, trainer | 200 | `{ session }` | Workout session updated |
| POST | `/workout-sessions/:id/logs` | cả hai | user, trainer | 201 | `{ log }` | Exercise log added |
| PUT | `/workout-sessions/:id/logs/:logId` | cả hai | user, trainer | 200 | `{ log }` | Set updated |
| DELETE | `/workout-sessions/:id/logs/:logId` | cả hai | user, trainer | 200 | `{ log: { deleted: true } }` | Set removed |
| GET | `/workout-sessions/:id/previous` | cả hai | user, trainer | 200 | `{ items }` | OK |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

query của GET `/workout-sessions`:

- `page`: integer (> 0, ≤ 2147483647, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)

body của POST `/workout-sessions`:

- `workoutPlanId`: string (uuid)
- `title` **bắt buộc**: string (1–200 ký tự)
- `notes`: string (0–2000 ký tự)
- `clientOperationId`: string (uuid)
- `dayNumber`: integer (> 0, ≤ 2147483647)

body của PATCH `/workout-sessions/:id`:

- `title`: string (1–200 ký tự)
- `notes`: string (0–2000 ký tự, nullable)
- `completed`: boolean
- `paused`: boolean
- `restEndsAt`: string (date-time, nullable)

body của POST `/workout-sessions/:id/logs`, PUT `/workout-sessions/:id/logs/:logId`:

- `exerciseId` **bắt buộc**: string (uuid)
- `setNumber`: integer (> 0, ≤ 2147483647, mặc định 1)
- `actualReps`: integer (> 0, ≤ 2147483647)
- `actualWeightKg`: number (≥ 0, ≤ 100000)
- `durationSeconds`: integer (> 0, ≤ 2147483647)
- `note`: string (0–1000 ký tự)
- `clientOperationId`: string (uuid)
- `restEndsAt`: string (date-time, nullable)

query của GET `/workout-sessions/:id/previous`:

- `exerciseId` **bắt buộc**: string (uuid)

## Ràng buộc và lưu ý

- **Session:** `dayNumber` cần có `workoutPlanId`. PATCH phải có ít nhất một field.
- **Set log:** cần ít nhất một trong `actualReps`, `actualWeightKg`, `durationSeconds`.
- **Chống gửi trùng:** cùng `clientOperationId` và cùng nội dung thì trả bản ghi cũ; khác nội dung thì 409.
- Các route đổi bài, phản hồi và gợi ý dưới `/workout-sessions/:id` thuộc [recommendations](../recommendations/api.md).
- **Bắt đầu buổi:** bài và mục tiêu được chụp lại từ plan, sửa plan sau đó không ảnh hưởng. Bỏ `dayNumber` thì chụp toàn bộ plan.
- **Phạm vi mã thao tác:** của buổi tập tính theo tài khoản, của set tính theo buổi. Không gửi `clientOperationId` thì server không chống trùng được.
- **Gửi lại POST set:** trả set cũ, không chạy lại đồng hồ nghỉ, kể cả khi buổi đã xong. Set đã xóa không được tạo lại.
- **PUT set** thay toàn bộ: số đo hoặc ghi chú bỏ qua sẽ bị xóa. Không đổi được `exerciseId`.
- **DELETE set** là xóa mềm, gọi lại vẫn an toàn. Set đã xóa không tính vào chi tiết, lịch sử và thống kê.
- **Hoàn tất buổi** tắt `paused` và xóa `restEndsAt`. Gọi lại vẫn an toàn; các thay đổi khác trên buổi đã xong không được nhận.
- `previous` lấy set của buổi hoàn tất gần nhất trước khi buổi này bắt đầu. Danh sách rỗng nghĩa là chưa có.
