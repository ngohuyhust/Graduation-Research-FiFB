# Đăng ký, đăng nhập và khôi phục phiên: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| POST | `/auth/register` | cả hai | public | 201 | `{ user: PublicUser }` · limiter auth | Registration created. Check email to verify account. |
| POST | `/auth/login` | cả hai | public | 200 | `{ accessToken, expiresAt }` + cookie refresh · limiter auth | Logged in |
| POST | `/auth/refresh` | cả hai | public | 200 | `{ accessToken, expiresAt }` + cookie mới | Token refreshed |
| POST | `/auth/logout` | cả hai | public | 204 | rỗng, xóa cookie | — |
| GET | `/auth/me` | cả hai | đăng nhập | 200 | `{ user: PublicUser }` | OK |
| POST | `/auth/verify-email` | cả hai | public | 200 | `{ user: PublicUser }` · limiter auth | Email verified |
| POST | `/auth/request-password-reset` | cả hai | public | 200 | `null` · limiter auth | If the email exists, a reset code has been sent |
| POST | `/auth/reset-password` | cả hai | public | 204 | rỗng · limiter auth | — |
| POST | `/auth/change-password` | cả hai | đăng nhập | 204 | rỗng | — |
| POST | `/auth/mobile/login` | **v1** | public | 200 | `{ accessToken, refreshToken, expiresAt }` · limiter auth · `Cache-Control: no-store` | Logged in |
| POST | `/auth/mobile/refresh` | **v1** | public | 200 | `{ accessToken, refreshToken, expiresAt }` · `Cache-Control: no-store` | Token refreshed |
| POST | `/auth/mobile/logout` | **v1** | public | 204 | rỗng | — |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

body của POST `/auth/register`:

- `email` **bắt buộc**: string (email, 0–320 ký tự)
- `password` **bắt buộc**: string (8–128 ký tự)
- `fullName`: string (1–120 ký tự)
- `phone` **bắt buộc**: string (1–40 ký tự)
- `role`: "user" \| "trainer" (mặc định "user")
- `fitnessGoal`: "lose_weight" \| "gain_muscle" \| "increase_strength"
- `gender`: "male" \| "female"
- `weight`: number (> 0, ≤ 500)
- `height`: number (> 0, ≤ 300)
- `experienceLevel`: "beginner" \| "intermediate" \| "advanced"

body của POST `/auth/login`, POST `/auth/mobile/login`:

- `email` **bắt buộc**: string (email)
- `password` **bắt buộc**: string (1–∞ ký tự)

body của POST `/auth/verify-email`:

- `email` **bắt buộc**: string (email, 0–320 ký tự)
- `otp` **bắt buộc**: string (^\d{6}$)

body của POST `/auth/request-password-reset`:

- `email` **bắt buộc**: string (email)

body của POST `/auth/reset-password`:

- `email` **bắt buộc**: string (email, 0–320 ký tự)
- `otp` **bắt buộc**: string (^\d{6}$)
- `newPassword` **bắt buộc**: string (8–128 ký tự)

body của POST `/auth/change-password`:

- `currentPassword` **bắt buộc**: string (1–∞ ký tự)
- `newPassword` **bắt buộc**: string (8–128 ký tự)

body của POST `/auth/mobile/refresh`, POST `/auth/mobile/logout` (strict: field lạ bị từ chối):

- `refreshToken` **bắt buộc**: string (20–512 ký tự)

## Ràng buộc và lưu ý

- Mã đặt lại mật khẩu sống 5 phút (`PASSWORD_RESET_TTL_MINUTES`), dùng một lần, hết hiệu lực sau 5 lần nhập hoặc khi yêu cầu mã mới. Mã sai và email không tồn tại trả cùng một lỗi 400.
- Hai yêu cầu refresh đồng thời dùng cùng một token: chỉ một yêu cầu thành công, yêu cầu còn lại nhận 401.
- Route `/auth/mobile/*` không đọc và không đặt cookie. Quy tắc cookie và limiter nằm ở [API contract chung](../../03-api-contract.md#3-lỗi-quyền-và-header).
