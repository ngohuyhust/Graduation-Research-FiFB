# Gợi ý lịch, đổi bài và điều chỉnh mức tập: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| POST | `/recommendations` | **v1** | user | 201 | `{ runId, plan, selections, exclusions }` hoặc `{ runId, problem }` | OK |
| POST | `/recommendations/:id/accept` | **v1** | user | 201 | `{ planId }` | OK |
| POST | `/recommendations/:id/dismiss` | **v1** | user | 201 | `{ decision: "dismissed" }` | OK |
| POST | `/workout-sessions/:id/substitutions` | **v1** | user | 201 | `{ runId, replacement, reason, minutes }` hoặc `{ runId, problem }` | OK |
| POST | `/workout-sessions/:id/substitutions/accept` | **v1** | user | 201 | `{ applied, planned_exercises }` | OK |
| PUT | `/workout-sessions/:id/exercises/:exerciseId/feedback` | **v1** | user | 200 | `{ saved: true }` | OK |
| GET | `/workout-sessions/:id/exercises/:exerciseId/suggestion` | **v1** | user | 200 | `{ runId, action, reason, target }` hoặc `{ runId, problem }` · `Cache-Control: private, no-store` | OK |
| POST | `/workout-sessions/:id/exercises/:exerciseId/suggestion/accept` | **v1** | user | 201 | `{ applied, planned_exercises }` | OK |
| GET | `/admin/recommendation-templates` | cả hai | admin | 200 | `{ ruleVersion, items }` | OK |
| PATCH | `/admin/recommendation-templates/:id/review` | cả hai | admin | 200 | `{ template }` | OK |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

body của POST `/workout-sessions/:id/substitutions` (strict: field lạ bị từ chối):

- `slotId` **bắt buộc**: string (uuid)
- `expectedExerciseId` **bắt buộc**: string (uuid)
- `reason` **bắt buộc**: "equipment_busy" \| "at_home" \| "short_on_time" \| "disliked" \| "too_hard"
- `equipmentIds`: array<string (uuid)> (tối đa 100 phần tử)
- `remainingMinutes`: integer (> 0, ≤ 180)

body của POST `/workout-sessions/:id/substitutions/accept`, POST `/workout-sessions/:id/exercises/:exerciseId/suggestion/accept` (strict: field lạ bị từ chối):

- `runId` **bắt buộc**: string (uuid)

body của PUT `/workout-sessions/:id/exercises/:exerciseId/feedback` (strict: field lạ bị từ chối):

- `difficulty` **bắt buộc**: "easy" \| "right" \| "hard"
- `preference`: "liked" \| "disliked"

body của PATCH `/admin/recommendation-templates/:id/review` (strict: field lạ bị từ chối):

- `approved` **bắt buộc**: boolean

## Ràng buộc và lưu ý

- Accept và dismiss recommendation trả 201, không phải 200.
- Accept lại một run đã accept thì trả cùng `planId`.
- `problem` đi kèm status thành công. Client phải kiểm tra field này trước khi cho bấm Accept.
- Accept plan trả 409 nếu bản xem trước đã cũ hoặc đã bị bỏ qua. Dismiss một run đã accept cũng trả 409.
- `:id` ở các route `/workout-sessions` là mã buổi tập. `slotId` là `id` của mục trong `planned_exercises`.
- Phản hồi chỉ nhận cho bài đã ghi set trong buổi đã xong. Gợi ý mức tập chỉ dành cho bài chưa ghi set và xuất hiện đúng một lần trong buổi đang mở.
- **Mẫu lịch** gồm `id, title, daysPerWeek, schedule, slots, approved, reviewedBy, updatedAt`. `schedule` là các thứ theo ISO, `slots` là kiểu vận động theo từng ngày. Review trả `id, approved, reviewedBy, updatedAt`.
- Duyệt lần đầu và mỗi lần đổi quyết định đều ghi audit. Gửi lại quyết định cũ thì giữ nguyên người duyệt và thời điểm.
- Khi mẫu bị rút duyệt, preview mới cho số ngày đó trả `problem`, còn accept preview đang chờ trả 409.
