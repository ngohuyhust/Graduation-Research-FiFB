# Danh mục dụng cụ, bộ phận và nhóm cơ: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

## Bảng

### `body_parts`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `name` | text | Không | — | UNIQUE |
| `created_at` | timestamptz | Không | `now()` | — |

### `equipments`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `name` | text | Không | — | UNIQUE |
| `created_at` | timestamptz | Không | `now()` | — |

### `muscles`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `name` | text | Không | — | UNIQUE |
| `created_at` | timestamptz | Không | `now()` | — |

## Cache

Danh sách được cache 900 giây với prefix `taxonomy:`. Tạo mục xóa cache `taxonomy:`; đổi tên hoặc xóa mục xóa cả `taxonomy:` và `exercises:`.

Không xóa được mục đang được bài tập hoặc hồ sơ tập tham chiếu, do khóa ngoại.
