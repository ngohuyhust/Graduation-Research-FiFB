# Soạn lịch tập và xem buổi hôm nay: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/workout-plans` | cả hai | user, trainer, admin | 200 | `{ items, page, limit, total, totalPages }` của hàng `workout_plans` | OK |
| POST | `/workout-plans` | cả hai | user, trainer, admin | 201 | `{ plan }` kèm `items` | Workout plan created |
| GET | `/workout-plans/today` | cả hai | user, trainer, admin | 200 | `{ items: [{ planId, title, dayNumber, items }] }` | OK |
| GET | `/workout-plans/:id` | cả hai | user, trainer, admin | 200 | `{ plan }` kèm `items` | OK |
| PATCH | `/workout-plans/:id` | cả hai | user, trainer, admin | 200 | `{ plan }` kèm `items` | Workout plan updated |
| DELETE | `/workout-plans/:id` | cả hai | user, trainer, admin | 200 | `{ plan }` | Workout plan archived |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

query của GET `/workout-plans`:

- `page`: integer (> 0, ≤ 2147483647, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)

body của POST `/workout-plans`:

- `title` **bắt buộc**: string (1–200 ký tự)
- `description`: string (0–2000 ký tự)
- `visibility`: "private" \| "trainer_visible" \| "public" (mặc định "private")
- `items`: array<{ exerciseId: string (uuid); dayNumber?: integer (> 0, ≤ 2147483647, mặc định 1); sortOrder?: integer (> 0, ≤ 2147483647, mặc định 1); sets?: integer (> 0, ≤ 2147483647); reps?: integer (> 0, ≤ 2147483647); durationSeconds?: integer (> 0, ≤ 2147483647); restSeconds?: integer (≥ 0, ≤ 2147483647); note?: string (1–1000 ký tự) }> (mặc định [])
- `schedule`: array<{ weekday: integer (≥ 1, ≤ 7); dayNumber: integer (> 0, ≤ 2147483647) }> (tối đa 7 phần tử, mặc định [])

query của GET `/workout-plans/today`:

- `weekday` **bắt buộc**: integer (≥ 1, ≤ 7)

body của PATCH `/workout-plans/:id`:

- `title`: string (1–200 ký tự)
- `description`: string (0–2000 ký tự)
- `visibility`: "private" \| "trainer_visible" \| "public"
- `items`: array<{ exerciseId: string (uuid); dayNumber?: integer (> 0, ≤ 2147483647, mặc định 1); sortOrder?: integer (> 0, ≤ 2147483647, mặc định 1); sets?: integer (> 0, ≤ 2147483647); reps?: integer (> 0, ≤ 2147483647); durationSeconds?: integer (> 0, ≤ 2147483647); restSeconds?: integer (≥ 0, ≤ 2147483647); note?: string (1–1000 ký tự) }>
- `schedule`: array<{ weekday: integer (≥ 1, ≤ 7); dayNumber: integer (> 0, ≤ 2147483647) }> (tối đa 7 phần tử)
- `status`: "active" \| "archived"

## Ràng buộc và lưu ý

- Mỗi `weekday` chỉ xuất hiện một lần trong `schedule`; ngày được xếp lịch phải có bài tập.
- **Lịch tuần:** `weekday` theo ISO, 1 là thứ Hai và 7 là Chủ nhật. Một `dayNumber` có thể lặp ở nhiều thứ.
- **Today:** client gửi thứ theo giờ thiết bị; server không tự suy ra từ múi giờ của mình. Nhiều plan active trùng thứ thì trả tất cả.
- **PATCH:** field bỏ qua thì giữ nguyên. `schedule: []` xóa lịch, `description: ""` xóa mô tả. Có `items` thì thay toàn bộ danh sách bài.
- Đổi `items` làm lịch đang giữ trỏ tới ngày không còn bài thì cả lần sửa bị hủy. Hãy gửi `schedule` mới cùng `items`.
- Mỗi bài trong plan có thêm `exercise_name` và `exercise_status`. Bài đã ngừng vẫn hiện, nhưng `items` gửi lên chỉ nhận bài active.
- DELETE chỉ lưu trữ, không xóa bài hay lịch. Khôi phục bằng PATCH `status: "active"`.
