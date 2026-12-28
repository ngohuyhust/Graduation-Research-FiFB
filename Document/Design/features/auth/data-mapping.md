# Đăng ký, đăng nhập và khôi phục phiên: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `POST /auth/register` | Email đã đăng ký | 409 | `CONFLICT` | Email is already registered |
| | Không gửi được email xác minh | 503 | `SERVICE_UNAVAILABLE` | Could not send the verification email. Please try again later. Tài khoản không được tạo, gửi lại được |
| `POST /auth/login`<br>`POST /auth/mobile/login` | Email không tồn tại hoặc sai mật khẩu | 401 | `UNAUTHENTICATED` | Invalid email or password |
| | Đúng mật khẩu, tài khoản không active | 403 | `FORBIDDEN` | Account status is `<status>`, ví dụ `pending_verification` |
| | Đúng mật khẩu, tài khoản active nhưng chưa xác minh email | 403 | `FORBIDDEN` | Email verification required |
| `POST /auth/refresh` | Không có cookie `fifb_refresh_token` | 401 | `UNAUTHENTICATED` | Missing refresh token |
| `POST /auth/refresh`<br>`POST /auth/mobile/refresh` | Refresh token sai, hết hạn, đã thu hồi hoặc đã dùng | 401 | `UNAUTHENTICATED` | Invalid refresh token |
| | Tài khoản không active | 403 | `FORBIDDEN` | Account is not active |
| | Chưa xác minh email | 403 | `FORBIDDEN` | Email verification required |
| `POST /auth/logout` | Không có cookie hoặc token đã hết hiệu lực | 204 | — | Không phải lỗi |
| `POST /auth/mobile/logout` | `refreshToken` thiếu hoặc không dài 20–512 ký tự | 400 | `VALIDATION_ERROR` | Zod. Token đúng độ dài nhưng không còn hiệu lực vẫn trả 204 |
| `GET /auth/me` | — | — | — | Chỉ có lỗi chung |
| `POST /auth/verify-email` | Mã sai, hết hạn hoặc đã dùng | 400 | `BAD_REQUEST` | Invalid or expired verification code |
| | Mã không đủ 6 chữ số | 400 | `VALIDATION_ERROR` | Zod, `fieldErrors.otp: ["OTP must be 6 digits"]` |
| `POST /auth/request-password-reset` | Email không tồn tại | 200 | — | Cùng response với khi gửi thành công |
| | Không gửi được email | 200 | — | Cùng response với khi gửi thành công. Lỗi chỉ nằm trong log |
| `POST /auth/reset-password` | Mã sai, hết hạn, đã dùng, quá 5 lần nhập, hoặc email không tồn tại | 400 | `BAD_REQUEST` | Invalid or expired reset code |
| `POST /auth/change-password` | Sai mật khẩu hiện tại | 400 | `BAD_REQUEST` | Current password is incorrect |

### Ví dụ: đăng ký thiếu và sai field

```http
POST /api/v1/auth/register
Content-Type: application/json

{ "email": "x", "password": "1" }
```

```http
HTTP/1.1 400 Bad Request

{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": {
      "formErrors": [],
      "fieldErrors": {
        "email": ["Invalid email"],
        "password": ["String must contain at least 8 character(s)"],
        "phone": ["Required"]
      }
    }
  },
  "requestId": "…"
}
```

### Ví dụ: đăng nhập khi chưa xác minh email

```http
POST /api/v1/auth/mobile/login
Content-Type: application/json

{ "email": "an@example.com", "password": "correct-password" }
```

```http
HTTP/1.1 403 Forbidden

{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Account status is pending_verification",
    "details": null
  },
  "requestId": "…"
}
```
