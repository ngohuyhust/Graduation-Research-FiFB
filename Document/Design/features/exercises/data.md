# Thư viện bài tập và duyệt bài: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

Bảng dùng của tính năng khác: [`body_parts`](../exerciseTaxonomy/data.md), [`equipments`](../exerciseTaxonomy/data.md), [`muscles`](../exerciseTaxonomy/data.md).

## Bảng

### `exercises`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `external_id` | text | Có | — | UNIQUE |
| `source` | text | Không | `'exercisedb_v1'` | `exercisedb_v1`, `admin`, `trainer_submission` |
| `name` | text | Không | — | — |
| `gif_url` | text | Có | — | — |
| `instructions` | jsonb | Không | `'[]'` | JSON array |
| `status` | text | Không | `'active'` | `pending`, `active`, `inactive`, `rejected` |
| `created_by` | uuid | Có | — | FK `app_users.id` |
| `reviewed_by` | uuid | Có | — | FK `app_users.id` |
| `reviewed_at` | timestamptz | Có | — | — |
| `rejection_reason` | text | Có | — | — |
| `raw_data` | jsonb | Không | `'{}'` | JSON object |
| `created_at` | timestamptz | Không | `now()` | — |
| `updated_at` | timestamptz | Không | `now()` | — |

### `exercise_body_parts`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `exercise_id` | uuid | Không | — | FK `exercises.id` |
| `body_part_id` | uuid | Không | — | FK `body_parts.id` |

- Khóa chính: `exercise_id`, `body_part_id`

### `exercise_equipments`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `exercise_id` | uuid | Không | — | FK `exercises.id` |
| `equipment_id` | uuid | Không | — | FK `equipments.id` |

- Khóa chính: `exercise_id`, `equipment_id`

### `exercise_muscles`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `exercise_id` | uuid | Không | — | FK `exercises.id` |
| `muscle_id` | uuid | Không | — | FK `muscles.id` |
| `muscle_role` | text | Không | — | `target`, `secondary` |

- Khóa chính: `exercise_id`, `muscle_id`, `muscle_role`

## Transaction

| Hàm | Các bước phải cùng thành công hoặc cùng hủy |
|---|---|
| `createExercise` | Exercise và các bảng nối |
| `updateExercise` | Exercise, bảng nối nếu có gửi, audit |
| `reviewExercise` | Trạng thái duyệt, notification cho người tạo, audit |

Mọi câu SQL trong callback phải chạy bằng `client` của transaction, xem [quy tắc chung](../../04-data-and-transactions.md).

## Cache

`GET /exercises` được cache 300 giây với prefix `exercises:`. Tạo, sửa, duyệt và ngừng dùng bài đều xóa prefix này.

Gửi bất kỳ mảng ID taxonomy nào trong PATCH sẽ thay **toàn bộ** liên kết. Mảng không gửi kèm bị xóa hết liên kết.
