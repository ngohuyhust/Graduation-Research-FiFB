# Thư viện bài tập và duyệt bài: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/exercises` | cả hai | public | 200 | `{ items, page, limit, total, totalPages }` của Exercise · cache 300s `exercises:` | OK |
| GET | `/exercises/:id` | cả hai | public | 200 | `{ exercise: Exercise }` | OK |
| POST | `/exercises` | cả hai | admin, trainer | 201 | `{ exercise }` dạng hàng DB | Exercise created |
| PATCH | `/exercises/:id` | cả hai | admin | 200 | `{ exercise }` dạng hàng DB | Exercise updated |
| GET | `/admin/exercises` | cả hai | admin | 200 | `{ items, page, limit, total, totalPages }` của Exercise | OK |
| PATCH | `/admin/exercises/:id/review` | cả hai | admin | 200 | `{ exercise }` dạng hàng DB | Exercise reviewed |
| PATCH | `/admin/exercises/:id/deactivate` | cả hai | admin | 200 | `{ exercise }` dạng hàng DB | Exercise deactivated |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

query của GET `/exercises`, GET `/admin/exercises`:

- `page`: integer (> 0, ≤ 2147483647, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)
- `keyword`: string (0–120 ký tự)
- `bodyPart`: string (0–120 ký tự)
- `equipment`: string (0–120 ký tự)
- `targetMuscle`: string (0–120 ký tự)
- `secondaryMuscle`: string (0–120 ký tự)
- `status`: "pending" \| "active" \| "inactive" \| "rejected"

body của POST `/exercises`:

- `name` **bắt buộc**: string (1–200 ký tự)
- `gifUrl`: string (uri)
- `instructions`: array<string (1–∞ ký tự)> (mặc định [])
- `status`: "pending" \| "active" \| "inactive" \| "rejected"
- `rawData`: object
- `bodyPartIds`: array<string (uuid)> (mặc định [])
- `equipmentIds`: array<string (uuid)> (mặc định [])
- `targetMuscleIds`: array<string (uuid)> (mặc định [])
- `secondaryMuscleIds`: array<string (uuid)> (mặc định [])

body của PATCH `/exercises/:id`:

- `name`: string (1–200 ký tự)
- `gifUrl`: string (uri)
- `instructions`: array<string (1–∞ ký tự)>
- `status`: "pending" \| "active" \| "inactive" \| "rejected"
- `rawData`: object
- `bodyPartIds`: array<string (uuid)>
- `equipmentIds`: array<string (uuid)>
- `targetMuscleIds`: array<string (uuid)>
- `secondaryMuscleIds`: array<string (uuid)>

body của PATCH `/admin/exercises/:id/review`:

- `status` **bắt buộc**: "approved" \| "rejected"
- `rejectionReason`: string (1–1000 ký tự)

## Ràng buộc và lưu ý

- `rejected` bắt buộc có `rejectionReason`.
- **PATCH:** field bỏ qua thì giữ nguyên. Mỗi mảng `bodyPartIds`, `equipmentIds`, `targetMuscleIds`, `secondaryMuscleIds` gửi lên thay toàn bộ nhóm đó và không ảnh hưởng nhóm khác; `[]` xóa hết nhóm.
- `id` do server sinh. `externalId` là mã nguồn do script import và migration ghi; API chỉ trả về, gửi lên thì bị bỏ qua.
