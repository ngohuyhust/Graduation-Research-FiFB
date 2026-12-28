# Danh mục dụng cụ, bộ phận và nhóm cơ: API

[Đặc tả](spec.md) · **API** · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Path viết sau tiền tố API. Cột "Bản": "cả hai" là `/api` và `/api/v1`, **v1** là chỉ `/api/v1`. Envelope, quyền và kiểu dữ liệu dùng chung nằm ở [API contract](../../03-api-contract.md).

## Route

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/exercise-taxonomy/bodyParts` | cả hai | public | 200 | `{ items: [{ id, name, … }] }` · cache 900s `taxonomy:` | OK |
| GET | `/exercise-taxonomy/equipments` | cả hai | public | 200 | `{ items: [{ id, name, … }] }` · cache 900s `taxonomy:` | OK |
| GET | `/exercise-taxonomy/muscles` | cả hai | public | 200 | `{ items: [{ id, name, … }] }` · cache 900s `taxonomy:` | OK |
| POST | `/exercise-taxonomy/bodyParts` | cả hai | admin | 201 | `{ item }` | Taxonomy item saved |
| POST | `/exercise-taxonomy/equipments` | cả hai | admin | 201 | `{ item }` | Taxonomy item saved |
| POST | `/exercise-taxonomy/muscles` | cả hai | admin | 201 | `{ item }` | Taxonomy item saved |
| PATCH | `/exercise-taxonomy/:kind/:id` | cả hai | admin | 200 | `{ item }` | Taxonomy item renamed |
| DELETE | `/exercise-taxonomy/:kind/:id` | cả hai | admin | 200 | `{ item }` | Taxonomy item removed |

## Đầu vào

Field không có chữ "bắt buộc" là tùy chọn.

body của POST `/exercise-taxonomy/bodyParts`, POST `/exercise-taxonomy/equipments`, POST `/exercise-taxonomy/muscles`, PATCH `/exercise-taxonomy/:kind/:id`:

- `name` **bắt buộc**: string (1–120 ký tự)

params của PATCH `/exercise-taxonomy/:kind/:id`, DELETE `/exercise-taxonomy/:kind/:id`:

- `kind` **bắt buộc**: "bodyParts" \| "equipments" \| "muscles"
- `id` **bắt buộc**: string (uuid)
