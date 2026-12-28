# Thông báo trong ứng dụng và số chưa đọc: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

Response dùng snake_case như trong bảng.

## Bảng

### `notifications`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `recipient_id` | uuid | Không | — | FK `app_users.id` |
| `actor_id` | uuid | Có | — | FK `app_users.id` |
| `type` | text | Không | — | — |
| `title` | text | Không | — | — |
| `content` | text | Có | — | — |
| `action_url` | text | Có | — | — |
| `is_important` | boolean | Không | `false` | — |
| `metadata` | jsonb | Không | `'{}'` | JSON object |
| `read_at` | timestamptz | Có | — | — |
| `created_at` | timestamptz | Không | `now()` | — |

## Ai tạo thông báo

Module [users](../users/data.md) và [exercises](../exercises/data.md) tạo thông báo trong transaction của mình.

## Socket.IO

Socket chỉ còn đẩy `notification:new` và `notification:count`. `publishNotification` trong `notifications.repository` chạy sau khi transaction commit và gọi `emitters`, `emitters` lấy `io` từ `socket/index`. `socket/index` import `usersRepository` và hàm JWT; hai file này không được import ngược lại notifications để tránh vòng.
