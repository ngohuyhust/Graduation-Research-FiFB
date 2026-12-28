# Đánh dấu bài tập yêu thích: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/favorites` | cả hai | user, trainer | 200 | `{ items, page, limit, total, totalPages }` của Exercise | OK |
| POST | `/favorites` | cả hai | user, trainer | 201 | `{ favorite }` | Favorite added |
| GET | `/favorites/:id` | cả hai | user, trainer | 200 | `{ isFavorite: boolean }` | OK |
| DELETE | `/favorites/:id` | cả hai | user, trainer | 204 | rỗng | — |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

query của GET `/favorites`:

- `page`: integer (> 0, ≤ 2147483647, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)

body của POST `/favorites`:

- `exerciseId` **bắt buộc**: string (uuid)
