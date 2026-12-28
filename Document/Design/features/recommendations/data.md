# Gợi ý lịch, đổi bài và điều chỉnh mức tập: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

Bảng dùng của tính năng khác: [`workout_plans`](../workoutPlans/data.md), [`workout_sessions`](../workoutSessions/data.md), [`user_training_profiles`](../trainingProfiles/data.md), [`user_exercise_preferences`](../trainingProfiles/data.md).

## Bảng

### `recommendation_exercises`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `exercise_id` | uuid | Không | — | PK; FK `exercises.id` |
| `movement_pattern` | text | Không | — | `squat`, `hinge`, `horizontal_push`, `vertical_push`, `horizontal_pull`, `vertical_pull`, `single_leg`, `core` |
| `difficulty` | integer | Không | — | `difficulty BETWEEN 1 AND 3` |
| `exercise_type` | text | Không | — | `strength`, `timed` |
| `beginner_friendly` | boolean | Không | — | — |
| `estimated_minutes` | integer | Không | — | `estimated_minutes BETWEEN 1 AND 30` |
| `replacement_group` | text | Không | — | Không được rỗng |
| `classification_confidence` | text | Không | — | `low`, `medium`, `high` |
| `review_status` | text | Không | — | `pending`, `approved`, `rejected` |
| `reviewed_by` | uuid | Có | — | FK `app_users.id` |
| `updated_at` | timestamptz | Không | `now()` | — |

### `recommendation_templates`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | text | Không | — | PK |
| `title` | text | Không | — | — |
| `days_per_week` | integer | Không | — | UNIQUE; `days_per_week BETWEEN 2 AND 4` |
| `schedule` | jsonb | Không | — | JSON array |
| `slots` | jsonb | Không | — | JSON array |
| `approved` | boolean | Không | `false` | — |
| `reviewed_by` | uuid | Có | — | FK `app_users.id` |
| `updated_at` | timestamptz | Không | `now()` | — |

- Hàm `valid_program` kiểm tra `schedule` và `slots` khớp `days_per_week`

### `recommendation_runs`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `user_id` | uuid | Không | — | FK `app_users.id` ON DELETE CASCADE |
| `rule_version` | text | Không | — | — |
| `input` | jsonb | Không | — | — |
| `result` | jsonb | Không | — | — |
| `saved_plan_id` | uuid | Có | — | — |
| `created_at` | timestamptz | Không | `now()` | — |
| `decision` | text | Không | `'pending'` | `pending`, `accepted`, `dismissed` |
| `kind` | text | Không | `'plan'` | `plan`, `substitution`, `progression` |

- FK (`saved_plan_id`, `user_id`) → `workout_plans` (`id`, `owner_id`) ON DELETE CASCADE
- `saved_plan_id` có giá trị khi và chỉ khi `kind = 'plan'` và `decision = 'accepted'`
- `rule_version` không rỗng; `input` và `result` là JSON object

### `recommendation_feedback`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `user_id` | uuid | Không | — | FK `app_users.id` ON DELETE CASCADE |
| `session_id` | uuid | Không | — | — |
| `exercise_id` | uuid | Không | — | FK `exercises.id` |
| `difficulty` | text | Không | — | `easy`, `right`, `hard` |
| `preference` | text | Có | — | `liked`, `disliked` |
| `updated_at` | timestamptz | Không | `now()` | — |

- Khóa chính: `session_id`, `exercise_id`
- FK (`session_id`, `user_id`) → `workout_sessions` (`id`, `user_id`) ON DELETE CASCADE

## Transaction

| Hàm | Các bước phải cùng thành công hoặc cùng hủy |
|---|---|
| `reviewTemplate` | Khóa template, đổi trạng thái duyệt, ghi audit |
| `preview`, `dismiss`, `accept` | Khóa run, tính lại, tạo plan, đánh dấu accepted |
| `substitution`, `feedback`, `suggestion`, `accept` của buổi tập | Khóa session, tính lại, ghi snapshot và run |

Mọi câu SQL trong callback phải chạy bằng `client` của transaction, xem [quy tắc chung](../../04-data-and-transactions.md).

## Chống gửi trùng

Accept recommendation: khóa run bằng `FOR UPDATE` → nếu đã accept thì trả `planId` cũ → tính lại và so sánh → tạo plan. Không được đổi thứ tự.
