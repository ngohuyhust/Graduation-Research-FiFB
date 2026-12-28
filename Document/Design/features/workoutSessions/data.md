# Tập trực tiếp, lưu set, phục hồi và thống kê: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

Bảng dùng của tính năng khác: [`workout_plans`](../workoutPlans/data.md), [`exercises`](../exercises/data.md). Response dùng snake_case như trong bảng.

## Bảng

### `workout_sessions`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `user_id` | uuid | Không | — | FK `app_users.id` |
| `workout_plan_id` | uuid | Có | — | FK `workout_plans.id` |
| `title` | text | Không | — | — |
| `notes` | text | Có | — | — |
| `started_at` | timestamptz | Không | `now()` | — |
| `completed_at` | timestamptz | Có | — | — |
| `created_at` | timestamptz | Không | `now()` | — |
| `client_operation_id` | uuid | Có | — | Mã chống gửi trùng |
| `creation_request` | jsonb | Có | — | Request gốc để so khi gửi lại |
| `planned_snapshot` | jsonb | Có | — | Bản chụp bài tập của plan lúc bắt đầu |
| `paused` | boolean | Không | `false` | — |
| `rest_ends_at` | timestamptz | Có | — | — |

- UNIQUE (`user_id`, `client_operation_id`)
- UNIQUE (`id`, `user_id`)

### `session_exercise_logs`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `session_id` | uuid | Không | — | FK `workout_sessions.id` ON DELETE CASCADE |
| `exercise_id` | uuid | Không | — | FK `exercises.id` |
| `set_number` | integer | Không | `1` | `set_number > 0` |
| `actual_reps` | integer | Có | — | `actual_reps > 0` |
| `actual_weight_kg` | numeric(8,2) | Có | — | `actual_weight_kg >= 0` |
| `duration_seconds` | integer | Có | — | `duration_seconds > 0` |
| `note` | text | Có | — | — |
| `created_at` | timestamptz | Không | `now()` | — |
| `client_operation_id` | uuid | Có | — | Mã chống gửi trùng |
| `creation_request` | jsonb | Có | — | Request gốc để so khi gửi lại |
| `deleted_at` | timestamptz | Có | — | Xóa mềm |

- UNIQUE (`session_id`, `client_operation_id`)

## Transaction

| Hàm | Các bước phải cùng thành công hoặc cùng hủy |
|---|---|
| `create`, `addLog`, `changeLog` | Khóa, kiểm tra gửi trùng, ghi |

Mọi câu SQL trong callback phải chạy bằng `client` của transaction, xem [quy tắc chung](../../04-data-and-transactions.md).

## Chống gửi trùng

Flutter gửi lại nguyên request khi mất mạng, nên các bước sau không được đổi thứ tự:

1. **Tạo session:** `pg_advisory_xact_lock` theo `userId:clientOperationId` → tìm bản ghi cũ → so nội dung → tạo mới.
2. **Thêm set:** khóa session bằng `FOR UPDATE` → tìm `clientOperationId` cũ → **sau đó** mới kiểm tra session đã hoàn thành chưa. Nhờ vậy gửi lại một set cũ vẫn thành công sau khi buổi tập kết thúc.

## Cache

Thống kê được cache ở `stats:<userId>` trong 1800 giây và bị xóa sau mỗi lần ghi session hoặc set.
