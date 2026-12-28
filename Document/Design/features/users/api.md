# Tài khoản và thông tin cá nhân: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/users/me` | cả hai | đăng nhập | 200 | `{ user: PublicUser }` | OK |
| PATCH | `/users/me` | cả hai | đăng nhập | 200 | `{ user: PublicUser }` | Profile updated |
| GET | `/users` | cả hai | admin | 200 | `{ items, page, limit, total, totalPages }` của PublicUser | OK |
| PATCH | `/users/:id/status` | cả hai | admin | 200 | `{ user: PublicUser }` | User status updated |
| GET | `/users/:id` | cả hai | admin | 200 | `{ user: PublicUser }` | OK |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

body của PATCH `/users/me`:

- `fullName`: string (1–120 ký tự)
- `phone`: string (1–40 ký tự)
- `avatarUrl`: string (uri)
- `fitnessGoal`: "lose_weight" \| "gain_muscle" \| "increase_strength"
- `gender`: "male" \| "female"
- `weight`: number (> 0, ≤ 500)
- `height`: number (> 0, ≤ 300)
- `experienceLevel`: "beginner" \| "intermediate" \| "advanced"

query của GET `/users`:

- `page`: integer (> 0, ≤ 2147483647, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)
- `role`: "user" \| "trainer" \| "admin"
- `status`: "active" \| "locked" \| "disabled" \| "pending_verification"
- `keyword`: string (0–120 ký tự)

body của PATCH `/users/:id/status`:

- `status` **bắt buộc**: "active" \| "locked" \| "disabled" \| "pending_verification"
