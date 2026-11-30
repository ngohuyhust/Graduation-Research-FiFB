# Danh mục dụng cụ, bộ phận và nhóm cơ

Để tìm bài dùng tạ đơn, ứng dụng cần một mục tạ đơn có mã ổn định, dùng chung cho mọi bài.

## Lần theo mã khi tải danh sách dụng cụ để hiện bộ lọc

[exercise_library.dart · loadTaxonomy](../../../mobile/lib/exercises/exercise_library.dart#L36) → [exercise_repository.dart · taxonomy](../../../mobile/lib/exercises/exercise_repository.dart#L85) → [ExerciseTaxonomyController.listEquipments](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L20) → [ExerciseTaxonomyController.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L53) → [ExerciseTaxonomyService.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L10) → [ExerciseTaxonomyRepository.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L19)

loadTaxonomy bắt đầu ba yêu cầu cho bodyParts, equipments và muscles. Với equipments, taxonomy chuyển items nhận được thành tên cho giao diện. Controller chọn loại cố định từ route, resolveTable ánh xạ sang bảng cho phép. Đây là đường đi khi cache chưa có kết quả; interceptor có thể trả bản đã cache. Khi thêm mục, service xóa cache taxonomy để GET tiếp theo có thể đọc danh sách mới.

```mermaid
sequenceDiagram
    autonumber
    participant UI as exercise_library
    participant P0 as ExerciseTaxonomyController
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

[exercise_repository.dart](../../../mobile/lib/exercises/exercise_repository.dart) · [training_profile_page.dart](../../../mobile/lib/training/training_profile_page.dart) · [ExerciseLibraryPage.jsx](../../../client/src/pages/user/ExerciseLibraryPage.jsx) · [exerciseTaxonomy.controller.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts) · [exerciseTaxonomy.service.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [exerciseTaxonomy.module.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.module.ts)

**ExerciseTaxonomyModule**. Dùng module `HttpModule`, `DatabaseModule`. Nhận request qua `ExerciseTaxonomyController`. Nest khởi tạo `ExerciseTaxonomyService`, `ExerciseTaxonomyRepository`. Cho module khác dùng `ExerciseTaxonomyService`.

### [exerciseTaxonomy.controller.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts)

**ExerciseTaxonomyController** · `@Controller("exercise-taxonomy")` `@UseInterceptors(ResponseCacheInterceptor)`

- [ExerciseTaxonomyController.constructor(service)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L12) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [ExerciseTaxonomyController.listBodyParts()](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L14) — Nest ánh xạ `@Get("bodyParts")` tới phương thức này. Gọi [ExerciseTaxonomyController.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L53).

- [ExerciseTaxonomyController.listEquipments()](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L20) — Nest ánh xạ `@Get("equipments")` tới phương thức này. Gọi [ExerciseTaxonomyController.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L53).

- [ExerciseTaxonomyController.listMuscles()](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L26) — Nest ánh xạ `@Get("muscles")` tới phương thức này. Gọi [ExerciseTaxonomyController.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L53).

- [ExerciseTaxonomyController.createBodyPart(body)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L32) — Nest ánh xạ `@Post("bodyParts")` tới phương thức này. Dữ liệu đi qua `taxonomySchema`. Gọi [ExerciseTaxonomyController.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L57).

- [ExerciseTaxonomyController.createEquipment(body)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L39) — Nest ánh xạ `@Post("equipments")` tới phương thức này. Dữ liệu đi qua `taxonomySchema`. Gọi [ExerciseTaxonomyController.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L57).

- [ExerciseTaxonomyController.createMuscle(body)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L46) — Nest ánh xạ `@Post("muscles")` tới phương thức này. Dữ liệu đi qua `taxonomySchema`. Gọi [ExerciseTaxonomyController.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L57).

- [ExerciseTaxonomyController.list(kind)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L53) — Đặt kết quả trong phản hồi thành công của API. Gọi [ExerciseTaxonomyService.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L10). Được gọi từ [ExerciseTaxonomyController.listBodyParts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L14), [ExerciseTaxonomyController.listEquipments](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L20), [ExerciseTaxonomyController.listMuscles](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L26).

- [ExerciseTaxonomyController.create(kind, name)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L57) — Đặt kết quả trong phản hồi thành công của API. Gọi [ExerciseTaxonomyService.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L14). Được gọi từ [ExerciseTaxonomyController.createBodyPart](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L32), [ExerciseTaxonomyController.createEquipment](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L39), [ExerciseTaxonomyController.createMuscle](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L46).

### [exerciseTaxonomy.service.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts)

- [ExerciseTaxonomyService.constructor(repository)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L8) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `repository`.

- [ExerciseTaxonomyService.list(kind)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L10) — Trả danh sách dưới thuộc tính items để form bộ lọc hiển thị. Gọi [ExerciseTaxonomyRepository.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L19). Được gọi từ [ExerciseTaxonomyController.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L53).

- [ExerciseTaxonomyService.create(kind, name)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L14) — Ghi mục rồi xóa cache có tiền tố taxonomy: để lần đọc sau thấy thay đổi. Gọi [ExerciseTaxonomyRepository.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L25). Được gọi từ [ExerciseTaxonomyController.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.controller.ts#L57).

### [exerciseTaxonomy.repository.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts)

- [tables](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L5) — Khai báo trong file: `tables = { bodyParts: "body_parts", equipments: "equipments", muscles: "muscles", }`.

- [resolveTable(kind)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L11) — Ánh xạ ba loại công khai sang tên bảng SQL cố định. Được gọi từ [ExerciseTaxonomyRepository.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L19), [ExerciseTaxonomyRepository.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L25).

- [ExerciseTaxonomyRepository.constructor(db)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L17) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`.

- [ExerciseTaxonomyRepository.list(kind)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L19) — Đọc bảng theo loại đã chọn và sắp tên tăng dần. Gọi [resolveTable](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L11). Được gọi từ [ExerciseTaxonomyService.list](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L10).

- [ExerciseTaxonomyRepository.create(kind, name)](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L25) — Chèn tên vào bảng tương ứng; nếu tên trùng, ON CONFLICT trả lại mục cùng tên. Gọi [resolveTable](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L11). Được gọi từ [ExerciseTaxonomyService.create](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L14).

### [exerciseTaxonomy.validation.ts](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts)

- [taxonomySchema](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `name` — `z.string().trim().min(1).max(120)`

- [TaxonomyPayload](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts#L6) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `taxonomySchema`.

- [TaxonomyKind](../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.validation.ts#L7) — Khai báo trong file: `export type TaxonomyKind = "bodyParts" | "equipments" | "muscles"`.

[Về mục lục dự án](../README.md)
