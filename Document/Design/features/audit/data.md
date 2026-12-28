# Nhật ký thao tác quản trị: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

Response có thêm `actor_email` lấy từ [`app_users`](../users/data.md).

## Bảng

### `audit_logs`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `id` | uuid | Không | `gen_random_uuid()` | PK |
| `actor_id` | uuid | Có | — | FK `app_users.id` |
| `action` | text | Không | — | — |
| `entity_type` | text | Không | — | — |
| `entity_id` | text | Có | — | — |
| `old_values` | jsonb | Có | — | — |
| `new_values` | jsonb | Có | — | — |
| `ip_address` | inet | Có | — | — |
| `user_agent` | text | Có | — | — |
| `created_at` | timestamptz | Không | `now()` | — |

## Ai ghi nhật ký

Module [users](../users/data.md), [exercises](../exercises/data.md) và [recommendations](../recommendations/data.md) ghi audit trong transaction của mình. Ghi audit lỗi thì thay đổi cũng bị hủy.
