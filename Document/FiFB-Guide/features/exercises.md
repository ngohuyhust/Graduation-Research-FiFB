# Thư viện bài tập và duyệt bài

Lan tìm một bài để tập chân. Trainer cũng có thể đề xuất bài mới để Admin kiểm duyệt trước khi vào thư viện.

## Lần theo mã khi tìm bài từ Explore

[exercise_library.dart · load](../../../mobile/lib/exercises/exercise_library.dart#L56) → [exercise_repository.dart · list](../../../mobile/lib/exercises/exercise_repository.dart#L43) → [GET /exercises](../../../server/src/modules/exercises/exercises.routes.ts) → [ExercisesService.listExercises](../../../server/src/modules/exercises/exercises.service.ts#L20) → [ExercisesRepository.list](../../../server/src/modules/exercises/exercises.repository.ts#L66)

load chuyển từ khóa, bộ lọc và số trang vào ExerciseRepository.list. Repository Dart ghép query và giải mã data.items thành đối tượng bài. Ở server, list nhận cờ admin mặc định false; từ khóa thành điều kiện ILIKE, mỗi bộ lọc phân loại thành EXISTS để kiểm tra quan hệ ngay trong SQL. Kết quả được đưa qua camelExercise rồi paginate. Khi người dùng đổi tìm kiếm liên tiếp, màn hình kiểm tra yêu cầu nào còn là lần tải hiện tại trước khi đưa kết quả lên màn.

```mermaid
sequenceDiagram
    autonumber
    participant UI as exercise_library
    participant P0 as ExercisesRoutes
    participant P1 as ExercisesService
    participant P2 as ExercisesRepository
    participant Store as PostgreSQL
    UI->>P0: GET /api/v1/exercises → list()
    P0->>P1: listExercises()
    P1->>P2: list()
    P2->>Store: Đếm và lấy trang bài active cùng phân loại
    Store-->>P2: Kết quả
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

User dùng Explore trên Flutter, người xem web dùng thư viện React. Màn gửi bài của Trainer và màn duyệt của Admin nằm trên web.

## Từ thao tác đến kết quả

1. Người xem nhập từ khóa hoặc chọn bộ lọc. Server tìm trong danh sách bài hoạt động, lấy tên, hướng dẫn, media và các liên kết phân loại, rồi chia kết quả thành từng trang.

2. Mở một kết quả sẽ lấy chi tiết theo mã bài. Flutter hiển thị hướng dẫn và có trạng thái thay thế khi media thiếu hoặc tải lỗi.

3. Trên web, Trainer gửi bài ở trạng thái pending. Admin duyệt thành active hoặc từ chối thành rejected. Backend ghi nhận quyết định và thông báo cho người nộp khi phù hợp. Admin còn có thể chỉnh sửa hoặc ngừng hiển thị bài.

## Ví dụ để tự đối chiếu

Một bài vừa gửi có thể nằm trong hàng duyệt nhưng chưa xuất hiện trong kết quả Explore. Thử cùng một tên bài trước và sau khi duyệt.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /exercises`
- `GET /exercises/:id`
- `POST /exercises`
- `PATCH /exercises/:id`
- `GET /admin/exercises`
- `PATCH /admin/exercises/:id/review`
- `PATCH /admin/exercises/:id/deactivate`

[exercise_library.dart](../../../mobile/lib/exercises/exercise_library.dart) · [exercise_detail_page.dart](../../../mobile/lib/exercises/exercise_detail_page.dart) · [AdminExercisesPage.jsx](../../../client/src/pages/admin/AdminExercisesPage.jsx) · [exercises.routes.ts](../../../server/src/modules/exercises/exercises.routes.ts) · [exercises.service.ts](../../../server/src/modules/exercises/exercises.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../server/src/routes.ts) và [route Express](../../../server/src/modules/exercises/exercises.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [exercises.service.ts](../../../server/src/modules/exercises/exercises.service.ts)

- [hasMappingPayload(payload)](../../../server/src/modules/exercises/exercises.service.ts#L14) — Kiểm tra payload có khóa phân loại nào cần ghi lại. Được gọi từ [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L41).


- [ExercisesService.listExercises(filters, admin)](../../../server/src/modules/exercises/exercises.service.ts#L20) — Đọc trang dữ liệu theo bộ lọc và cờ quản trị rồi trả kết quả đã phân trang. Gọi [ExercisesRepository.list](../../../server/src/modules/exercises/exercises.repository.ts#L66). Được gọi từ [GET /exercises](../../../server/src/modules/exercises/exercises.routes.ts), [GET /admin/exercises](../../../server/src/modules/exercises/exercises.routes.ts).

- [ExercisesService.getActiveExercise(id)](../../../server/src/modules/exercises/exercises.service.ts#L25) — Đọc bài active; báo 404 khi không có kết quả. Gọi [ExercisesRepository.findActiveById](../../../server/src/modules/exercises/exercises.repository.ts#L129). Được gọi từ [GET /exercises/:id](../../../server/src/modules/exercises/exercises.routes.ts).

- [ExercisesService.createExercise(actor, payload, source)](../../../server/src/modules/exercises/exercises.service.ts#L31) — Tạo bài và ghi các liên kết phân loại trong giao dịch rồi làm mới cache. Gọi [ExercisesRepository.create](../../../server/src/modules/exercises/exercises.repository.ts#L149), [ExercisesRepository.replaceMappings](../../../server/src/modules/exercises/exercises.repository.ts#L212). Được gọi từ [POST /exercises](../../../server/src/modules/exercises/exercises.routes.ts).

- [ExercisesService.updateExercise(actor, id, payload)](../../../server/src/modules/exercises/exercises.service.ts#L41) — Đọc bài cũ, ghi thay đổi và phân loại khi có, tạo audit trước/sau và làm mới cache. Gọi [ExercisesRepository.findById](../../../server/src/modules/exercises/exercises.repository.ts#L137), [ExercisesRepository.update](../../../server/src/modules/exercises/exercises.repository.ts#L169), [hasMappingPayload](../../../server/src/modules/exercises/exercises.service.ts#L14), [ExercisesRepository.replaceMappings](../../../server/src/modules/exercises/exercises.repository.ts#L212), [AuditRepository.createAudit](../../../server/src/modules/audit/audit.repository.ts#L14). Được gọi từ [PATCH /exercises/:id](../../../server/src/modules/exercises/exercises.routes.ts), [ExercisesService.deactivateExercise](../../../server/src/modules/exercises/exercises.service.ts#L102).

- [ExercisesService.reviewExercise(actor, id, decision, requestMeta)](../../../server/src/modules/exercises/exercises.service.ts#L61) — Chỉ nhận bài pending hoặc rejected. Chấp thuận chuyển active; từ chối lưu lý do. Ghi thông báo, audit và làm mới cache. Gọi [ExercisesRepository.findById](../../../server/src/modules/exercises/exercises.repository.ts#L137), [ExercisesRepository.setReviewStatus](../../../server/src/modules/exercises/exercises.repository.ts#L191), [NotificationsRepository.createNotification](../../../server/src/modules/notifications/notifications.repository.ts#L15), [AuditRepository.createAudit](../../../server/src/modules/audit/audit.repository.ts#L14). Được gọi từ [PATCH /admin/exercises/:id/review](../../../server/src/modules/exercises/exercises.routes.ts).

- [ExercisesService.deactivateExercise(actor, id)](../../../server/src/modules/exercises/exercises.service.ts#L102) — Tái sử dụng đường cập nhật để chuyển bài sang inactive. Gọi [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L41). Được gọi từ [PATCH /admin/exercises/:id/deactivate](../../../server/src/modules/exercises/exercises.routes.ts).

### [exercises.repository.ts](../../../server/src/modules/exercises/exercises.repository.ts)

- [pageOffset({ page, limit })](../../../server/src/modules/exercises/exercises.repository.ts#L6) — Tính vị trí đầu của trang từ page và limit. Được gọi từ [ExercisesRepository.list](../../../server/src/modules/exercises/exercises.repository.ts#L66).

- [exerciseLibrarySelect(alias)](../../../server/src/modules/exercises/exercises.repository.ts#L10) — Tạo phần SELECT dùng chung để gom dụng cụ, bộ phận và các cơ thành mảng JSON cho mỗi bài. Được gọi từ [ExercisesRepository.list](../../../server/src/modules/exercises/exercises.repository.ts#L66), [ExercisesRepository.findActiveById](../../../server/src/modules/exercises/exercises.repository.ts#L129), [FavoritesRepository.list](../../../server/src/modules/favorites/favorites.repository.ts#L34).

- [camelExercise(row)](../../../server/src/modules/exercises/exercises.repository.ts#L28) — Chuyển tên cột SQL sang tên field API, thay mảng thiếu bằng danh sách rỗng. Được gọi từ [ExercisesRepository.findActiveById](../../../server/src/modules/exercises/exercises.repository.ts#L129).

- [addTaxonomyFilter(values, clauses, filters, table, nameColumn, alias, role)](../../../server/src/modules/exercises/exercises.repository.ts#L51) — Thêm điều kiện EXISTS và giá trị tìm kiếm vào danh sách tham số, áp dụng vai trò cơ trong cùng truy vấn con. Được gọi từ [ExercisesRepository.list](../../../server/src/modules/exercises/exercises.repository.ts#L66).


- [ExercisesRepository.list(filters, admin)](../../../server/src/modules/exercises/exercises.repository.ts#L66) — Ghép điều kiện tìm kiếm và lọc; luồng công khai giới hạn bài active. Đếm tổng và lấy một trang kèm phân loại. Gọi [addTaxonomyFilter](../../../server/src/modules/exercises/exercises.repository.ts#L51), [exerciseLibrarySelect](../../../server/src/modules/exercises/exercises.repository.ts#L10), [pageOffset](../../../server/src/modules/exercises/exercises.repository.ts#L6). Được gọi từ [ExercisesService.listExercises](../../../server/src/modules/exercises/exercises.service.ts#L20).

- [ExercisesRepository.findActiveById(id)](../../../server/src/modules/exercises/exercises.repository.ts#L129) — Tìm chi tiết bài active cho thư viện. Gọi [exerciseLibrarySelect](../../../server/src/modules/exercises/exercises.repository.ts#L10), [camelExercise](../../../server/src/modules/exercises/exercises.repository.ts#L28). Được gọi từ [ExercisesService.getActiveExercise](../../../server/src/modules/exercises/exercises.service.ts#L25).

- [ExercisesRepository.findById(client, id)](../../../server/src/modules/exercises/exercises.repository.ts#L137) — Đọc bài theo ID trong luồng quản trị, kể cả trạng thái chưa công khai. Được gọi từ [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L41), [ExercisesService.reviewExercise](../../../server/src/modules/exercises/exercises.service.ts#L61).

- [ExercisesRepository.ensureActive(client, id)](../../../server/src/modules/exercises/exercises.repository.ts#L142) — Kiểm tra bài có đang active trước khi nghiệp vụ khác tham chiếu. Được gọi từ [FavoritesService.addFavorite](../../../server/src/modules/favorites/favorites.service.ts#L8), [WorkoutPlansService.insertItems](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L28).

- [ExercisesRepository.create(client, actor, payload, source)](../../../server/src/modules/exercises/exercises.repository.ts#L149) — Ghi bài do Trainer gửi ở trạng thái pending, các nguồn khác theo trạng thái truyền vào hoặc active. Được gọi từ [ExercisesService.createExercise](../../../server/src/modules/exercises/exercises.service.ts#L31).

- [ExercisesRepository.update(client, id, payload)](../../../server/src/modules/exercises/exercises.repository.ts#L169) — Cập nhật trường được truyền, giữ giá trị hiện có cho các trường theo quy tắc của câu UPDATE. Được gọi từ [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L41).

- [ExercisesRepository.setReviewStatus(client, id, actor, status, rejectionReason)](../../../server/src/modules/exercises/exercises.repository.ts#L191) — Lưu quyết định duyệt, người duyệt, thời gian và lý do từ chối. Được gọi từ [ExercisesService.reviewExercise](../../../server/src/modules/exercises/exercises.service.ts#L61).

- [ExercisesRepository.replaceMappings(client, exerciseId, payload)](../../../server/src/modules/exercises/exercises.repository.ts#L212) — Xóa liên kết cũ ở cả ba bảng body parts, dụng cụ và cơ rồi chèn lại từ các mảng trong payload. Mảng thiếu được coi là rỗng ở bước chèn; điều này quan trọng khi cập nhật chỉ một nhóm phân loại. Được gọi từ [ExercisesService.createExercise](../../../server/src/modules/exercises/exercises.service.ts#L31), [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L41).

### [exercises.validation.ts](../../../server/src/modules/exercises/exercises.validation.ts)

- [exercisePayloadSchema](../../../server/src/modules/exercises/exercises.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `externalId` — `z.string().trim().max(120).optional()`
  - `name` — `z.string().trim().min(1).max(200)`
  - `gifUrl` — `z.string().url().optional()`
  - `instructions` — `z.array(z.string().trim().min(1)).default([])`
  - `status` — `z.enum(["pending", "active", "inactive", "rejected"]).optional()`
  - `rawData` — `z.record(z.unknown()).optional()`
  - `bodyPartIds` — `z.array(z.string().uuid()).default([])`
  - `equipmentIds` — `z.array(z.string().uuid()).default([])`
  - `targetMuscleIds` — `z.array(z.string().uuid()).default([])`
  - `secondaryMuscleIds` — `z.array(z.string().uuid()).default([])`

- [exerciseUpdateSchema](../../../server/src/modules/exercises/exercises.validation.ts#L17) — Khai báo trong file: `exerciseUpdateSchema = exercisePayloadSchema.partial()`.

- [exerciseQuerySchema](../../../server/src/modules/exercises/exercises.validation.ts#L19) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`
  - `keyword` — `z.string().trim().max(120).optional()`
  - `bodyPart` — `z.string().trim().max(120).optional()`
  - `equipment` — `z.string().trim().max(120).optional()`
  - `targetMuscle` — `z.string().trim().max(120).optional()`
  - `secondaryMuscle` — `z.string().trim().max(120).optional()`
  - `status` — `z.enum(["pending", "active", "inactive", "rejected"]).optional()`

- [reviewDecisionSchema](../../../server/src/modules/exercises/exercises.validation.ts#L30) — Ràng buộc của từng trường bên dưới.
  - `status` — `z.enum(["approved", "rejected"])`
  - `rejectionReason` — `z.string().trim().min(1).max(1000).optional()`

- [ExercisePayload](../../../server/src/modules/exercises/exercises.validation.ts#L41) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `exercisePayloadSchema`.

- [ExerciseUpdate](../../../server/src/modules/exercises/exercises.validation.ts#L42) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `exerciseUpdateSchema`.

- [ExerciseQuery](../../../server/src/modules/exercises/exercises.validation.ts#L43) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `exerciseQuerySchema`.

- [ReviewDecision](../../../server/src/modules/exercises/exercises.validation.ts#L44) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `reviewDecisionSchema`.

### [exercises.types.ts](../../../server/src/modules/exercises/exercises.types.ts)

- [ExerciseRow](../../../server/src/modules/exercises/exercises.types.ts#L1) — Các trường của cấu trúc gồm `id`, `name`, `status`, `created_by`, `external_id`, `source`, `gif_url`, `instructions`, `reviewed_by`, `reviewed_at`, `rejection_reason`, `body_parts`, `equipments`, `target_muscles`, `secondary_muscles`, `created_at`, `updated_at`.

[Về mục lục dự án](../README.md)
