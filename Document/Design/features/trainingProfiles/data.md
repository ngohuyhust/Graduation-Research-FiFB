# Khai báo hồ sơ tập luyện: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

API dùng camelCase, ví dụ `days_per_week` thành `daysPerWeek`. Ba mảng `equipmentIds`, `priorityMuscleIds` và `dislikedExerciseIds` lấy từ ba bảng còn lại.

## Bảng

### `user_training_profiles`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `user_id` | uuid | Không | — | PK; FK `app_users.id` ON DELETE CASCADE |
| `goal` | text | Không | — | `general_fitness`, `build_muscle`, `lose_fat`, `strength` |
| `experience_level` | text | Không | — | `beginner`, `intermediate`, `advanced` |
| `days_per_week` | integer | Không | — | `days_per_week BETWEEN 1 AND 7` |
| `session_minutes` | integer | Không | — | `session_minutes BETWEEN 15 AND 180` |
| `location` | text | Không | — | `home`, `gym`, `both` |
| `limitations` | text | Không | `''` | `length(limitations) <= 1000` |
| `completed_at` | timestamptz | Không | `now()` | — |
| `updated_at` | timestamptz | Không | `now()` | — |

### `user_available_equipments`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `user_id` | uuid | Không | — | FK `user_training_profiles.user_id` ON DELETE CASCADE |
| `equipment_id` | uuid | Không | — | FK `equipments.id` |

- Khóa chính: `user_id`, `equipment_id`

### `user_priority_muscles`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `user_id` | uuid | Không | — | FK `user_training_profiles.user_id` ON DELETE CASCADE |
| `muscle_id` | uuid | Không | — | FK `muscles.id` |

- Khóa chính: `user_id`, `muscle_id`

### `user_exercise_preferences`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `user_id` | uuid | Không | — | FK `app_users.id` ON DELETE CASCADE |
| `exercise_id` | uuid | Không | — | FK `exercises.id` ON DELETE CASCADE |
| `preference` | text | Không | — | `disliked`, `liked` |

- Khóa chính: `user_id`, `exercise_id`

## Transaction

| Hàm | Các bước phải cùng thành công hoặc cùng hủy |
|---|---|
| `save` | Khóa user, kiểm tra ID, thay dữ liệu hồ sơ ở 4 bảng, đọc lại |

Mọi câu SQL trong callback phải chạy bằng `client` của transaction, xem [quy tắc chung](../../04-data-and-transactions.md).

## Lưu ý

`save` chỉ thay các dòng `disliked`. Dòng `liked` do [phản hồi sau buổi tập](../recommendations/data.md) ghi và được giữ, trừ khi chính bài đó bị đánh dấu không thích.
