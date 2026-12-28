# Danh mục dụng cụ, bộ phận và nhóm cơ: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /exercise-taxonomy/bodyParts`
- `GET /exercise-taxonomy/equipments`
- `GET /exercise-taxonomy/muscles`
- `POST /exercise-taxonomy/bodyParts`
- `POST /exercise-taxonomy/equipments`
- `POST /exercise-taxonomy/muscles`
- `PATCH /exercise-taxonomy/:kind/:id`
- `DELETE /exercise-taxonomy/:kind/:id`

[exercise_repository.dart](../../../../mobile/lib/exercises/exercise_repository.dart) · [training_profile_page.dart](../../../../mobile/lib/training/training_profile_page.dart) · [taxonomy_editor.dart](../../../../mobile/lib/admin/taxonomy_editor.dart) · [ExerciseLibraryPage.jsx](../../../../client/src/pages/user/ExerciseLibraryPage.jsx) · [exerciseTaxonomy.routes.ts](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts) · [exerciseTaxonomy.service.ts](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../../server/src/routes.ts) và [route Express](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [exerciseTaxonomy.service.ts](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts)


- [ExerciseTaxonomyService.list(kind)](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L6) — Trả danh sách dưới thuộc tính items để form bộ lọc hiển thị. Gọi [ExerciseTaxonomyRepository.list](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L14). Được gọi từ [GET /exercise-taxonomy/:kind](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts).

- [ExerciseTaxonomyService.create(kind, name)](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L26) — Ghi mục rồi xóa cache có tiền tố taxonomy: để lần đọc sau thấy thay đổi. Gọi [ExerciseTaxonomyRepository.create](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L29). Được gọi từ [POST /exercise-taxonomy/:kind](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts).

- [ExerciseTaxonomyService.change({ kind, id }, name)](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L10) — Có `name` thì đổi tên, không có thì xóa. Trùng tên hoặc mục đang được dùng trả 409, không thấy mục trả 404. Thành công thì xóa cache taxonomy: và exercises:. Gọi [ExerciseTaxonomyRepository.change](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L20). Được gọi từ [PATCH /exercise-taxonomy/:kind/:id](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts), [DELETE /exercise-taxonomy/:kind/:id](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts).

### [exerciseTaxonomy.repository.ts](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts)

- [tables](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L4) — Khai báo trong file: `tables = { bodyParts: "body_parts", equipments: "equipments", muscles: "muscles", }`.

- [resolveTable(kind)](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L10) — Ánh xạ ba loại công khai sang tên bảng SQL cố định. Được gọi từ [ExerciseTaxonomyRepository.list](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L14), [ExerciseTaxonomyRepository.create](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L29), [ExerciseTaxonomyRepository.change](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L20).


- [ExerciseTaxonomyRepository.list(kind)](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L14) — Đọc bảng theo loại đã chọn và sắp tên tăng dần. Gọi [resolveTable](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L10). Được gọi từ [ExerciseTaxonomyService.list](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L6).

- [ExerciseTaxonomyRepository.create(kind, name)](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L29) — Chèn tên vào bảng tương ứng; nếu tên trùng, ON CONFLICT trả lại mục cùng tên. Gọi [resolveTable](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L10). Được gọi từ [ExerciseTaxonomyService.create](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L26).

- [ExerciseTaxonomyRepository.change(kind, id, name)](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L20) — UPDATE tên khi có `name`, ngược lại DELETE; trả dòng bị tác động. Gọi [resolveTable](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L10). Được gọi từ [ExerciseTaxonomyService.change](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L10).

### [exerciseTaxonomy.validation.ts](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts)

- [taxonomySchema](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `name` — `z.string().trim().min(1).max(120)`

- [taxonomyParams](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts#L6) — Ràng buộc của từng trường bên dưới.
  - `kind` — `z.enum(["bodyParts", "equipments", "muscles"])`
  - `id` — `z.string().uuid()`

- [TaxonomyParams](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts#L7) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `taxonomyParams`.

- [TaxonomyKind](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts#L8) — Khai báo trong file: `export type TaxonomyKind = TaxonomyParams["kind"]`.
