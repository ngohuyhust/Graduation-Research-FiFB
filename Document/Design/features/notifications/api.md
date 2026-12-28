# Thông báo trong ứng dụng và số chưa đọc: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/notifications` | cả hai | đăng nhập | 200 | `{ items, page, limit, total, totalPages }` | OK |
| PATCH | `/notifications/read-all` | cả hai | đăng nhập | 204 | rỗng | — |
| PATCH | `/notifications/:id/read` | cả hai | đăng nhập | 200 | `{ notification \| null }` | Notification marked read |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

query của GET `/notifications`:

- `page`: integer (> 0, ≤ 2147483647, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)

## Socket.IO

Handshake gửi access token trong `auth.token`. Server kiểm tra token, trạng thái và email như HTTP, rồi đưa socket vào phòng `user:<id>`.

| Hướng | Event | Payload |
|---|---|---|
| Server → user | `notification:new`, `notification:count` | Thông báo, số chưa đọc |

Socket `notification:*` chỉ phát sau khi transaction commit. Lỗi handshake nằm ở [bảng lỗi chung](../../05-error-mapping.md#62-socketio).

Sau khi kết nối lại, đọc thông báo đã lưu qua `GET /notifications`.
