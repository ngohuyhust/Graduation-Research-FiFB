# Tài khoản và thông tin cá nhân: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

API trả `PublicUser` dạng camelCase, ví dụ `full_name` thành `fullName`. `password_hash`, `password_changed_at` và `deleted_at` không được trả ra.

## Bảng

### `app_users`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `email` | citext | Không | — | UNIQUE |
| `password_hash` | text | Không | — | — |
| `full_name` | text | Có | — | — |
| `phone` | text | Có | — | — |
| `avatar_url` | text | Có | — | — |
| `role` | text | Không | `'user'` | `user`, `trainer`, `admin` |
| `status` | text | Không | `'active'` | `active`, `locked`, `disabled`, `pending_verification` |
| `email_verified_at` | timestamptz | Có | — | — |
| `last_login_at` | timestamptz | Có | — | — |
| `password_changed_at` | timestamptz | Có | — | — |
| `fitness_goal` | text | Có | — | — |
| `experience_level` | text | Có | — | `beginner`, `intermediate`, `advanced` |
| `created_at` | timestamptz | Không | `now()` | — |
| `updated_at` | timestamptz | Không | `now()` | — |
| `deleted_at` | timestamptz | Có | — | — |
| `gender` | varchar | Có | — | `male`, `female` |
| `height` | real | Có | — | `height > 0` |
| `weight` | real | Có | — | `weight > 0` |

## Transaction

| Hàm | Các bước phải cùng thành công hoặc cùng hủy |
|---|---|
| `updateUserStatus` | Đổi trạng thái, ghi audit, tạo notification |

Mọi câu SQL trong callback phải chạy bằng `client` của transaction, xem [quy tắc chung](../../04-data-and-transactions.md).
