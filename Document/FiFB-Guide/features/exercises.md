# Thư viện bài tập và duyệt bài

Lan tìm một bài để tập chân. Trainer cũng có thể đề xuất bài mới để Admin kiểm duyệt trước khi vào thư viện.

## Lần theo mã khi tìm bài từ Explore

[exercise_library.dart · load](../../../mobile/lib/exercises/exercise_library.dart#L56) → [exercise_repository.dart · list](../../../mobile/lib/exercises/exercise_repository.dart#L43) → [ExercisesController.list](../../../server/src/modules/exercises/exercises.controller.ts#L19) → [ExercisesService.listExercises](../../../server/src/modules/exercises/exercises.service.ts#L30) → [ExercisesRepository.list](../../../server/src/modules/exercises/exercises.repository.ts#L72)

load chuyển từ khóa, bộ lọc và số trang vào ExerciseRepository.list. Repository Dart ghép query và giải mã data.items thành đối tượng bài. Ở server, list nhận cờ admin mặc định false; từ khóa thành điều kiện ILIKE, mỗi bộ lọc phân loại thành EXISTS để kiểm tra quan hệ ngay trong SQL. Kết quả được đưa qua camelExercise rồi paginate. Khi người dùng đổi tìm kiếm liên tiếp, màn hình kiểm tra yêu cầu nào còn là lần tải hiện tại trước khi đưa kết quả lên màn.

```mermaid
sequenceDiagram
    autonumber
    participant UI as exercise_library
    participant P0 as ExercisesController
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

[exercise_library.dart](../../../mobile/lib/exercises/exercise_library.dart) · [exercise_detail_page.dart](../../../mobile/lib/exercises/exercise_detail_page.dart) · [AdminExercisesPage.jsx](../../../client/src/pages/admin/AdminExercisesPage.jsx) · [exercises.controller.ts](../../../server/src/modules/exercises/exercises.controller.ts) · [exercises.service.ts](../../../server/src/modules/exercises/exercises.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [exercises.module.ts](../../../server/src/modules/exercises/exercises.module.ts)

**ExercisesModule**. Dùng module `DatabaseModule`, `AuditModule`, `NotificationsModule`, `HttpModule`. Nhận request qua `ExercisesController`, `AdminExercisesController`. Nest khởi tạo `ExercisesService`, `ExercisesRepository`. Cho module khác dùng `ExercisesService`, `ExercisesRepository`.

### [exercises.controller.ts](../../../server/src/modules/exercises/exercises.controller.ts)

**ExercisesController** · `@Controller("exercises")`

- [ExercisesController.constructor(service)](../../../server/src/modules/exercises/exercises.controller.ts#L17) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [ExercisesController.list(query)](../../../server/src/modules/exercises/exercises.controller.ts#L19) — Nest ánh xạ `@Get()` tới phương thức này. Dữ liệu đi qua `exerciseQuerySchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [ExercisesService.listExercises](../../../server/src/modules/exercises/exercises.service.ts#L30).

- [ExercisesController.detail({ id })](../../../server/src/modules/exercises/exercises.controller.ts#L26) — Nest ánh xạ `@Get(":id")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [ExercisesService.getActiveExercise](../../../server/src/modules/exercises/exercises.service.ts#L35).

- [ExercisesController.create(req, body)](../../../server/src/modules/exercises/exercises.controller.ts#L31) — Nest ánh xạ `@Post()` tới phương thức này. Dữ liệu đi qua `exercisePayloadSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [ExercisesService.createExercise](../../../server/src/modules/exercises/exercises.service.ts#L41).

- [ExercisesController.update(req, { id }, body)](../../../server/src/modules/exercises/exercises.controller.ts#L46) — Nest ánh xạ `@Patch(":id")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`, `exerciseUpdateSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L51).

**AdminExercisesController** · `@Controller("admin/exercises")` `@UseGuards(AuthGuard)` `@Roles("admin")`

- [AdminExercisesController.constructor(service)](../../../server/src/modules/exercises/exercises.controller.ts#L62) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [AdminExercisesController.list(query)](../../../server/src/modules/exercises/exercises.controller.ts#L64) — Nest ánh xạ `@Get()` tới phương thức này. Dữ liệu đi qua `exerciseQuerySchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [ExercisesService.listExercises](../../../server/src/modules/exercises/exercises.service.ts#L30).

- [AdminExercisesController.review(req, { id }, body)](../../../server/src/modules/exercises/exercises.controller.ts#L69) — Nest ánh xạ `@Patch(":id/review")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`, `reviewDecisionSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [ExercisesService.reviewExercise](../../../server/src/modules/exercises/exercises.service.ts#L71).

- [AdminExercisesController.deactivate(req, { id })](../../../server/src/modules/exercises/exercises.controller.ts#L85) — Nest ánh xạ `@Patch(":id/deactivate")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [ExercisesService.deactivateExercise](../../../server/src/modules/exercises/exercises.service.ts#L112).

### [exercises.service.ts](../../../server/src/modules/exercises/exercises.service.ts)

- [hasMappingPayload(payload)](../../../server/src/modules/exercises/exercises.service.ts#L15) — Kiểm tra payload có khóa phân loại nào cần ghi lại. Được gọi từ [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L51).

- [ExercisesService.constructor(db, auditRepository, notificationRepository, repository)](../../../server/src/modules/exercises/exercises.service.ts#L23) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`, `auditRepository`, `notificationRepository`, `repository`.

- [ExercisesService.listExercises(filters, admin)](../../../server/src/modules/exercises/exercises.service.ts#L30) — Đọc trang dữ liệu theo bộ lọc và cờ quản trị rồi trả kết quả đã phân trang. Gọi [ExercisesRepository.list](../../../server/src/modules/exercises/exercises.repository.ts#L72). Được gọi từ [ExercisesController.list](../../../server/src/modules/exercises/exercises.controller.ts#L19), [AdminExercisesController.list](../../../server/src/modules/exercises/exercises.controller.ts#L64).

- [ExercisesService.getActiveExercise(id)](../../../server/src/modules/exercises/exercises.service.ts#L35) — Đọc bài active; báo 404 khi không có kết quả. Gọi [ExercisesRepository.findActiveById](../../../server/src/modules/exercises/exercises.repository.ts#L135). Được gọi từ [ExercisesController.detail](../../../server/src/modules/exercises/exercises.controller.ts#L26).

- [ExercisesService.createExercise(actor, payload, source)](../../../server/src/modules/exercises/exercises.service.ts#L41) — Tạo bài và ghi các liên kết phân loại trong giao dịch rồi làm mới cache. Gọi [ExercisesRepository.create](../../../server/src/modules/exercises/exercises.repository.ts#L155), [ExercisesRepository.replaceMappings](../../../server/src/modules/exercises/exercises.repository.ts#L212). Được gọi từ [ExercisesController.create](../../../server/src/modules/exercises/exercises.controller.ts#L31).

- [ExercisesService.updateExercise(actor, id, payload)](../../../server/src/modules/exercises/exercises.service.ts#L51) — Đọc bài cũ, ghi thay đổi và phân loại khi có, tạo audit trước/sau và làm mới cache. Gọi [ExercisesRepository.findById](../../../server/src/modules/exercises/exercises.repository.ts#L143), [ExercisesRepository.update](../../../server/src/modules/exercises/exercises.repository.ts#L175), [hasMappingPayload](../../../server/src/modules/exercises/exercises.service.ts#L15), [ExercisesRepository.replaceMappings](../../../server/src/modules/exercises/exercises.repository.ts#L212), [AuditRepository.createAudit](../../../server/src/modules/audit/audit.repository.ts#L20). Được gọi từ [ExercisesController.update](../../../server/src/modules/exercises/exercises.controller.ts#L46), [ExercisesService.deactivateExercise](../../../server/src/modules/exercises/exercises.service.ts#L112).

- [ExercisesService.reviewExercise(actor, id, decision, requestMeta)](../../../server/src/modules/exercises/exercises.service.ts#L71) — Chỉ nhận bài pending hoặc rejected. Chấp thuận chuyển active; từ chối lưu lý do. Ghi thông báo, audit và làm mới cache. Gọi [ExercisesRepository.findById](../../../server/src/modules/exercises/exercises.repository.ts#L143), [ExercisesRepository.setReviewStatus](../../../server/src/modules/exercises/exercises.repository.ts#L197), [NotificationsRepository.createNotification](../../../server/src/modules/notifications/notifications.repository.ts#L21), [AuditRepository.createAudit](../../../server/src/modules/audit/audit.repository.ts#L20). Được gọi từ [AdminExercisesController.review](../../../server/src/modules/exercises/exercises.controller.ts#L69).

- [ExercisesService.deactivateExercise(actor, id)](../../../server/src/modules/exercises/exercises.service.ts#L112) — Tái sử dụng đường cập nhật để chuyển bài sang inactive. Gọi [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L51). Được gọi từ [AdminExercisesController.deactivate](../../../server/src/modules/exercises/exercises.controller.ts#L85).

### [exercises.repository.ts](../../../server/src/modules/exercises/exercises.repository.ts)

- [pageOffset({ page, limit })](../../../server/src/modules/exercises/exercises.repository.ts#L8) — Tính vị trí đầu của trang từ page và limit. Được gọi từ [ExercisesRepository.list](../../../server/src/modules/exercises/exercises.repository.ts#L72).

- [exerciseLibrarySelect(alias)](../../../server/src/modules/exercises/exercises.repository.ts#L12) — Tạo phần SELECT dùng chung để gom dụng cụ, bộ phận và các cơ thành mảng JSON cho mỗi bài. Được gọi từ [ExercisesRepository.list](../../../server/src/modules/exercises/exercises.repository.ts#L72), [ExercisesRepository.findActiveById](../../../server/src/modules/exercises/exercises.repository.ts#L135), [FavoritesRepository.list](../../../server/src/modules/favorites/favorites.repository.ts#L39).

- [camelExercise(row)](../../../server/src/modules/exercises/exercises.repository.ts#L30) — Chuyển tên cột SQL sang tên field API, thay mảng thiếu bằng danh sách rỗng. Được gọi từ [ExercisesRepository.findActiveById](../../../server/src/modules/exercises/exercises.repository.ts#L135).

- [addTaxonomyFilter(values, clauses, filters, table, nameColumn, alias, role)](../../../server/src/modules/exercises/exercises.repository.ts#L53) — Thêm điều kiện EXISTS và giá trị tìm kiếm vào danh sách tham số, áp dụng vai trò cơ trong cùng truy vấn con. Được gọi từ [ExercisesRepository.list](../../../server/src/modules/exercises/exercises.repository.ts#L72).

- [ExercisesRepository.constructor(db)](../../../server/src/modules/exercises/exercises.repository.ts#L70) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`.

- [ExercisesRepository.list(filters, admin)](../../../server/src/modules/exercises/exercises.repository.ts#L72) — Ghép điều kiện tìm kiếm và lọc; luồng công khai giới hạn bài active. Đếm tổng và lấy một trang kèm phân loại. Gọi [addTaxonomyFilter](../../../server/src/modules/exercises/exercises.repository.ts#L53), [exerciseLibrarySelect](../../../server/src/modules/exercises/exercises.repository.ts#L12), [pageOffset](../../../server/src/modules/exercises/exercises.repository.ts#L8). Được gọi từ [ExercisesService.listExercises](../../../server/src/modules/exercises/exercises.service.ts#L30).

- [ExercisesRepository.findActiveById(id)](../../../server/src/modules/exercises/exercises.repository.ts#L135) — Tìm chi tiết bài active cho thư viện. Gọi [exerciseLibrarySelect](../../../server/src/modules/exercises/exercises.repository.ts#L12), [camelExercise](../../../server/src/modules/exercises/exercises.repository.ts#L30). Được gọi từ [ExercisesService.getActiveExercise](../../../server/src/modules/exercises/exercises.service.ts#L35).

- [ExercisesRepository.findById(client, id)](../../../server/src/modules/exercises/exercises.repository.ts#L143) — Đọc bài theo ID trong luồng quản trị, kể cả trạng thái chưa công khai. Được gọi từ [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L51), [ExercisesService.reviewExercise](../../../server/src/modules/exercises/exercises.service.ts#L71).

- [ExercisesRepository.ensureActive(client, id)](../../../server/src/modules/exercises/exercises.repository.ts#L148) — Kiểm tra bài có đang active trước khi nghiệp vụ khác tham chiếu. Được gọi từ [FavoritesService.addFavorite](../../../server/src/modules/favorites/favorites.service.ts#L17), [WorkoutPlansService.insertItems](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L38).

- [ExercisesRepository.create(client, actor, payload, source)](../../../server/src/modules/exercises/exercises.repository.ts#L155) — Ghi bài do Trainer gửi ở trạng thái pending, các nguồn khác theo trạng thái truyền vào hoặc active. Được gọi từ [ExercisesService.createExercise](../../../server/src/modules/exercises/exercises.service.ts#L41).

- [ExercisesRepository.update(client, id, payload)](../../../server/src/modules/exercises/exercises.repository.ts#L175) — Cập nhật trường được truyền, giữ giá trị hiện có cho các trường theo quy tắc của câu UPDATE. Được gọi từ [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L51).

- [ExercisesRepository.setReviewStatus(client, id, actor, status, rejectionReason)](../../../server/src/modules/exercises/exercises.repository.ts#L197) — Lưu quyết định duyệt, người duyệt, thời gian và lý do từ chối. Được gọi từ [ExercisesService.reviewExercise](../../../server/src/modules/exercises/exercises.service.ts#L71).

- [ExercisesRepository.replaceMappings(client, exerciseId, payload)](../../../server/src/modules/exercises/exercises.repository.ts#L212) — Xóa liên kết cũ ở cả ba bảng body parts, dụng cụ và cơ rồi chèn lại từ các mảng trong payload. Mảng thiếu được coi là rỗng ở bước chèn; điều này quan trọng khi cập nhật chỉ một nhóm phân loại. Được gọi từ [ExercisesService.createExercise](../../../server/src/modules/exercises/exercises.service.ts#L41), [ExercisesService.updateExercise](../../../server/src/modules/exercises/exercises.service.ts#L51).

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
