# Đánh dấu bài tập yêu thích: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

Bảng dùng của tính năng khác: [`exercises`](../exercises/data.md).

## Bảng

### `favorite_exercises`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `user_id` | uuid | Không | — | FK `app_users.id` |
| `exercise_id` | uuid | Không | — | FK `exercises.id` |
| `created_at` | timestamptz | Không | `now()` | — |

- Khóa chính: `user_id`, `exercise_id`

## Transaction

| Hàm | Các bước phải cùng thành công hoặc cùng hủy |
|---|---|
| `addFavorite` | Kiểm tra bài active, thêm favorite |

Mọi câu SQL trong callback phải chạy bằng `client` của transaction, xem [quy tắc chung](../../04-data-and-transactions.md).

## Lưu ý

Danh sách chỉ trả bài đang active. Bài ngừng dùng vẫn còn dòng favorite nhưng không hiện.
