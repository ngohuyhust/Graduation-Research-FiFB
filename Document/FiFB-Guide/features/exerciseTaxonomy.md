# Danh mục dụng cụ, bộ phận và nhóm cơ

Để tìm bài dùng tạ đơn, ứng dụng cần một mục tạ đơn có mã ổn định, dùng chung cho mọi bài.

## Lần theo mã khi tải danh sách dụng cụ để hiện bộ lọc

[exercise_library.dart · loadTaxonomy](../../../mobile/lib/exercises/exercise_library.dart#L36) → [exercise_repository.dart · taxonomy](../../../mobile/lib/exercises/exercise_repository.dart#L85) → [GET /exercise-taxonomy/equipments](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts) → [GET /exercise-taxonomy/:kind](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts) → [ExerciseTaxonomyService.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L6) → [ExerciseTaxonomyRepository.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L14)

loadTaxonomy bắt đầu ba yêu cầu cho bodyParts, equipments và muscles. Với equipments, taxonomy chuyển items nhận được thành tên cho giao diện. Route chọn loại cố định từ route, resolveTable ánh xạ sang bảng cho phép. Đây là đường đi khi cache chưa có kết quả; interceptor có thể trả bản đã cache. Khi thêm mục, service xóa cache taxonomy để GET tiếp theo có thể đọc danh sách mới.

```mermaid
sequenceDiagram
    autonumber
    participant UI as exercise_library
    participant P0 as ExerciseTaxonomyRoutes
    participant P1 as ExerciseTaxonomyService
    participant P2 as ExerciseTaxonomyRepository
    participant Store as PostgreSQL
    UI->>P0: GET /api/v1/exercise-taxonomy/equipments → listEquipments()
    P0->>P0: list()
    P0->>P1: list()
    P1->>P2: list()
    P2->>Store: Đọc bảng equipments theo tên tăng dần
    Store-->>P2: Kết quả
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Flutter dùng danh mục ở Explore và onboarding. React dùng danh mục cho thư viện và form bài tập. Quyền tạo mục thuộc Admin ở API.

## Từ thao tác đến kết quả

1. Server quản lý ba danh sách bodyParts, equipments và muscles. Mỗi mục có mã để các bài tập và hồ sơ người dùng tham chiếu.

2. Khi mở bộ lọc hoặc form hồ sơ, app đọc các danh sách. Người dùng thấy tên dễ đọc, còn yêu cầu tìm kiếm hoặc lưu hồ sơ mang mã đã chọn.

3. API cho phép Admin thêm mục. Sau khi ghi, service xóa cache danh mục để lần đọc sau lấy dữ liệu mới.

## Ví dụ để tự đối chiếu

Cơ mục tiêu và cơ phụ cùng dùng danh sách muscles. Quan hệ của từng cơ với một bài nằm ở dữ liệu bài tập.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /exercise-taxonomy/bodyParts`
- `GET /exercise-taxonomy/equipments`
- `GET /exercise-taxonomy/muscles`
- `POST /exercise-taxonomy/bodyParts`
- `POST /exercise-taxonomy/equipments`
- `POST /exercise-taxonomy/muscles`

[exercise_repository.dart](../../../mobile/lib/exercises/exercise_repository.dart) · [training_profile_page.dart](../../../mobile/lib/training/training_profile_page.dart) · [ExerciseLibraryPage.jsx](../../../client/src/pages/user/ExerciseLibraryPage.jsx) · [exerciseTaxonomy.routes.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts) · [exerciseTaxonomy.service.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../server/src/routes.ts) và [route Express](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [exerciseTaxonomy.service.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts)


- [ExerciseTaxonomyService.list(kind)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L6) — Trả danh sách dưới thuộc tính items để form bộ lọc hiển thị. Gọi [ExerciseTaxonomyRepository.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L14). Được gọi từ [GET /exercise-taxonomy/:kind](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts).

- [ExerciseTaxonomyService.create(kind, name)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L26) — Ghi mục rồi xóa cache có tiền tố taxonomy: để lần đọc sau thấy thay đổi. Gọi [ExerciseTaxonomyRepository.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L29). Được gọi từ [POST /exercise-taxonomy/:kind](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts).

### [exerciseTaxonomy.repository.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts)

- [tables](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L4) — Khai báo trong file: `tables = { bodyParts: "body_parts", equipments: "equipments", muscles: "muscles", }`.

- [resolveTable(kind)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L10) — Ánh xạ ba loại công khai sang tên bảng SQL cố định. Được gọi từ [ExerciseTaxonomyRepository.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L14), [ExerciseTaxonomyRepository.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L29).


- [ExerciseTaxonomyRepository.list(kind)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L14) — Đọc bảng theo loại đã chọn và sắp tên tăng dần. Gọi [resolveTable](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L10). Được gọi từ [ExerciseTaxonomyService.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L6).

- [ExerciseTaxonomyRepository.create(kind, name)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L29) — Chèn tên vào bảng tương ứng; nếu tên trùng, ON CONFLICT trả lại mục cùng tên. Gọi [resolveTable](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L10). Được gọi từ [ExerciseTaxonomyService.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L26).

### [exerciseTaxonomy.validation.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts)

- [taxonomySchema](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `name` — `z.string().trim().min(1).max(120)`

- [TaxonomyPayload](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `taxonomySchema`.

- [TaxonomyKind](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts#L8) — Khai báo trong file: `export type TaxonomyKind = "bodyParts" | "equipments" | "muscles"`.

[Về mục lục dự án](../README.md)
