# Danh mục dụng cụ, bộ phận và nhóm cơ

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Để tìm bài dùng tạ đơn, ứng dụng cần một mục tạ đơn có mã ổn định, dùng chung cho mọi bài.

## Lần theo mã khi tải danh sách dụng cụ để hiện bộ lọc

[exercise_library.dart · loadTaxonomy](../../../../mobile/lib/exercises/exercise_library.dart#L36) → [exercise_repository.dart · taxonomy](../../../../mobile/lib/exercises/exercise_repository.dart#L85) → [GET /exercise-taxonomy/equipments](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts) → [GET /exercise-taxonomy/:kind](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.routes.ts) → [ExerciseTaxonomyService.list](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts#L6) → [ExerciseTaxonomyRepository.list](../../../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.repository.ts#L14)

loadTaxonomy bắt đầu ba yêu cầu cho bodyParts, equipments và muscles. Với equipments, taxonomy chuyển items nhận được thành tên cho giao diện. Route chọn loại cố định từ route, resolveTable ánh xạ sang bảng cho phép. Đây là đường đi khi cache chưa có kết quả; middleware `responseCache` có thể trả bản đã cache. Khi thêm, đổi tên hoặc xóa mục, service xóa cache taxonomy để GET tiếp theo có thể đọc danh sách mới.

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

Flutter dùng danh mục ở Explore và onboarding. React dùng danh mục cho thư viện và form bài tập. Admin thêm, đổi tên và xóa mục ở màn Exercise taxonomy trên Flutter.

## Từ thao tác đến kết quả

1. Server quản lý ba danh sách bodyParts, equipments và muscles. Mỗi mục có mã để các bài tập và hồ sơ người dùng tham chiếu.

2. Khi mở bộ lọc hoặc form hồ sơ, app đọc các danh sách. Người dùng thấy tên dễ đọc, còn yêu cầu gửi đi thì khác nhau: bộ lọc Explore gửi tên, hồ sơ tập gửi mã.

3. API cho phép Admin thêm, đổi tên và xóa mục. Mục đang được bài tập hoặc hồ sơ tham chiếu thì không xóa được. Sau khi ghi, service xóa cache danh mục; đổi tên và xóa còn làm mới cả cache bài tập.

## Ví dụ để tự đối chiếu

Cơ mục tiêu và cơ phụ cùng dùng danh sách muscles. Quan hệ của từng cơ với một bài nằm ở dữ liệu bài tập.
