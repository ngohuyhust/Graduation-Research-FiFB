# Soạn lịch tập và xem buổi hôm nay: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

Bảng dùng của tính năng khác: [`exercises`](../exercises/data.md). Response dùng snake_case như trong bảng.

## Bảng

### `workout_plans`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `owner_id` | uuid | Không | — | FK `app_users.id` |
| `created_by` | uuid | Có | — | FK `app_users.id` |
| `title` | text | Không | — | — |
| `description` | text | Có | — | — |
| `visibility` | text | Không | `'private'` | `private`, `trainer_visible`, `public` |
| `status` | text | Không | `'active'` | `active`, `archived` |
| `created_at` | timestamptz | Không | `now()` | — |
| `updated_at` | timestamptz | Không | `now()` | — |
| `schedule` | jsonb | Không | `'[]'` | JSON array, tối đa 7 phần tử |

- UNIQUE (`id`, `owner_id`)

### `workout_plan_items`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `workout_plan_id` | uuid | Không | — | FK `workout_plans.id` |
| `exercise_id` | uuid | Không | — | FK `exercises.id` |
| `day_number` | integer | Không | `1` | `day_number > 0` |
| `sort_order` | integer | Không | `1` | `sort_order > 0` |
| `sets` | integer | Có | — | `sets > 0` |
| `reps` | integer | Có | — | `reps > 0` |
| `duration_seconds` | integer | Có | — | `duration_seconds > 0` |
| `rest_seconds` | integer | Có | — | `rest_seconds >= 0` |
| `note` | text | Có | — | — |
| `created_at` | timestamptz | Không | `now()` | — |
| `updated_at` | timestamptz | Không | `now()` | — |

## Transaction

| Hàm | Các bước phải cùng thành công hoặc cùng hủy |
|---|---|
| `create`, `update` | Plan, items, kiểm tra lịch |

Mọi câu SQL trong callback phải chạy bằng `client` của transaction, xem [quy tắc chung](../../04-data-and-transactions.md).

## Lưu ý

- `schedule` là mảng `{ weekday, dayNumber }`.
- DELETE chỉ đổi `status` thành `archived`, không xóa dòng.
- PATCH có `items` thì thay toàn bộ items cũ.
