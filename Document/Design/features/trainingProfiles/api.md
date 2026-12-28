# Khai báo hồ sơ tập luyện: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/users/me/training-profile` | **v1** | user | 200 | `{ profile: TrainingProfile \| null }` · `Cache-Control: no-store` | OK |
| PUT | `/users/me/training-profile` | **v1** | user | 200 | `{ profile: TrainingProfile }` · `Cache-Control: no-store` | Training profile saved |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

body của PUT `/users/me/training-profile` (strict: field lạ bị từ chối):

- `goal` **bắt buộc**: "general_fitness" \| "build_muscle" \| "lose_fat" \| "strength"
- `experienceLevel` **bắt buộc**: "beginner" \| "intermediate" \| "advanced"
- `daysPerWeek` **bắt buộc**: integer (≥ 1, ≤ 7)
- `sessionMinutes` **bắt buộc**: integer (≥ 15, ≤ 180)
- `location` **bắt buộc**: "home" \| "gym" \| "both"
- `equipmentIds` **bắt buộc**: array<string (uuid)> (tối đa 100 phần tử)
- `priorityMuscleIds` **bắt buộc**: array<string (uuid)> (tối đa 100 phần tử)
- `dislikedExerciseIds` **bắt buộc**: array<string (uuid)> (tối đa 100 phần tử)
- `limitations` **bắt buộc**: string (0–1000 ký tự)

## Ràng buộc và lưu ý

- Các mảng ID không được trùng phần tử.
- GET trả `profile: null` khi chưa khai báo. PUT thay toàn bộ hồ sơ.
- Mảng rỗng và `limitations: ""` hợp lệ. ID phải tồn tại; bài không thích phải active, trừ bài đã có sẵn trong danh sách này.
- `completedAt` là lần lưu đầu tiên, `updatedAt` là lần lưu gần nhất.
