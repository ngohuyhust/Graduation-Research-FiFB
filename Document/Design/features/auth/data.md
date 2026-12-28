# Đăng ký, đăng nhập và khôi phục phiên: dữ liệu

[Đặc tả](spec.md) · [API](api.md) · **Dữ liệu** · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Schema sau migration V1–V8. Nguồn quyết định là [server/flyway/sql](../../../../server/flyway/sql); index không liệt kê ở đây.

Bảng dùng của tính năng khác: [`app_users`](../users/data.md). Trong server hiện tại, `trainer_profiles` chỉ được ghi khi đăng ký với role `trainer`.

## Bảng

### `trainer_profiles`

| Cột | Kiểu | Cho NULL | Mặc định | Ràng buộc |
|---|---|---|---|---|
| `trainer_id` | uuid | Không | — | PK; FK `app_users.id` |
| `bio` | text | Có | — | — |
| `specialization` | text | Có | — | — |
| `years_of_experience` | integer | Không | `0` | `years_of_experience >= 0` |
| `is_verified` | boolean | Không | `false` | — |
| `verified_at` | timestamptz | Có | — | — |
| `verified_by` | uuid | Có | — | FK `app_users.id` |
| `created_at` | timestamptz | Không | `now()` | — |
| `updated_at` | timestamptz | Không | `now()` | — |

## Transaction

| Hàm | Các bước phải cùng thành công hoặc cùng hủy |
|---|---|
| `register` | Kiểm tra email, tạo user, tạo trainer profile nếu có |
| `login`, `refresh`, `logout`, `verifyEmail`, `requestPasswordReset`, `resetPassword`, `changePassword` | Đọc/ghi user; phần session/token nằm ở Redis |

Mọi câu SQL trong callback phải chạy bằng `client` của transaction, xem [quy tắc chung](../../04-data-and-transactions.md).

## Redis

Khi Redis tắt ngoài production, dữ liệu nằm trong các `Map` của process và mất khi restart. Production bắt buộc có Redis.

| Key | Nội dung | Thời hạn |
|---|---|---|
| `session:<hash>` | Phiên đăng nhập, theo hash của refresh token | `REFRESH_TOKEN_TTL_DAYS`, mặc định 30 ngày |
| `user_sessions:<userId>` | Danh sách phiên để thu hồi hàng loạt | Không đặt |
| `email_verification:<hash>` | OTP xác minh email | `EMAIL_VERIFICATION_TTL_HOURS`, mặc định 24 giờ |
| `password_reset:<userId>` | OTP đặt lại mật khẩu | `PASSWORD_RESET_TTL_MINUTES`, mặc định 5 phút |
| `password_reset_attempts:<userId>` | Số lần nhập, tối đa 5 | Lâu hơn OTP 60 giây |

Redis không rollback cùng PostgreSQL. `auth.repository` nhận `client` nhưng không dùng cho phần này, nên thứ tự lệnh trong `auth.service.ts` rất quan trọng. Refresh token và OTP chỉ được lưu dưới dạng hash.
