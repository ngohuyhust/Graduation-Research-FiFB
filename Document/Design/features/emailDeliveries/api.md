# Gửi email và tra kết quả gửi: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/admin/email-deliveries` | cả hai | admin | 200 | `{ items, page, limit, total, totalPages }` | OK |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

query của GET `/admin/email-deliveries`:

- `page`: integer (> 0, ≤ 2147483647, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)
