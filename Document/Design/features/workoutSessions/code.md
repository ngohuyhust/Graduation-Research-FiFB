# Tập trực tiếp, lưu set, phục hồi và thống kê: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /workout-sessions`
- `POST /workout-sessions`
- `GET /workout-sessions/stats`
- `GET /workout-sessions/progression/:exerciseId`
- `GET /workout-sessions/:id`
- `PATCH /workout-sessions/:id`
- `POST /workout-sessions/:id/logs`
- `PUT /workout-sessions/:id/logs/:logId`
- `DELETE /workout-sessions/:id/logs/:logId`
- `GET /workout-sessions/:id/previous`

[live_workout_page.dart](../../../../mobile/lib/workouts/live_workout_page.dart) · [session_repository.dart](../../../../mobile/lib/workouts/session_repository.dart) · [live_workout_test.dart](../../../../mobile/test/live_workout_test.dart) · [WorkoutSessionPage.jsx](../../../../client/src/pages/user/WorkoutSessionPage.jsx) · [workoutSessions.routes.ts](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts) · [workoutSessions.service.ts](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../../server/src/routes.ts) và [route Express](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [workoutSessions.service.ts](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts)

- [Pagination](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L7) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [streaks(rows)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L8) — Chuẩn hóa ngày theo UTC, bỏ ngày trùng, xếp mới trước và đếm các đoạn ngày liên tiếp. Chuỗi hiện tại còn hiệu lực khi buổi gần nhất là hôm nay hoặc hôm qua. Được gọi từ [WorkoutSessionsService.stats](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L84).

- [invalidateStats(userId)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L38) — Xóa khóa thống kê riêng của người dùng nếu có Redis. Được gọi từ [WorkoutSessionsService.create](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L43), [WorkoutSessionsService.update](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L67), [WorkoutSessionsService.addLog](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L74), [WorkoutSessionsService.changeLog](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L103).


- [WorkoutSessionsService.create(userId, payload)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L43) — Với yêu cầu cũ thiếu mã thao tác, kiểm tra chủ plan trước. Tạo phiên rồi xóa cache thống kê. Gọi [WorkoutSessionsRepository.findOwnedPlan](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L11), [WorkoutSessionsRepository.create](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L19), [invalidateStats](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L38). Được gọi từ [POST /workout-sessions](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.list(userId, filters)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L56) — Đóng gói lịch sử thành trang kết quả. Gọi [WorkoutSessionsRepository.list](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L73). Được gọi từ [GET /workout-sessions](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.detail(userId, id)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L61) — Lấy session theo chủ sở hữu và trả 404 nếu thiếu. Gọi [WorkoutSessionsRepository.detail](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L91). Được gọi từ [GET /workout-sessions/:id](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.update(userId, id, payload)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L67) — Ghi trạng thái buổi rồi xóa cache thống kê. Gọi [WorkoutSessionsRepository.update](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L122), [invalidateStats](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L38). Được gọi từ [PATCH /workout-sessions/:id](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.addLog(userId, sessionId, payload)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L74) — Chuyển yêu cầu ghi set vào repository; kiểm tra sớm bài active cho client thiếu mã thao tác. Sau thành công xóa cache thống kê. Gọi [WorkoutSessionsRepository.ensureActiveExercise](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L147), [WorkoutSessionsRepository.addLog](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L155), [invalidateStats](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L38). Được gọi từ [POST /workout-sessions/:id/logs](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.stats(userId)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L84) — Đọc cache trước. Nếu trống, lấy số liệu DB, tính chuỗi ngày, đóng gói kết quả và cache 1.800 giây khi có Redis. Gọi [WorkoutSessionsRepository.stats](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L265), [streaks](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L8). Được gọi từ [GET /workout-sessions/stats](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.changeLog(userId, sessionId, logId, payload)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L103) — Sửa hoặc xóa set theo payload rồi làm mới thống kê. Gọi [WorkoutSessionsRepository.changeLog](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L214), [invalidateStats](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L38). Được gọi từ [PUT /workout-sessions/:id/logs/:logId](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts), [DELETE /workout-sessions/:id/logs/:logId](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.previous(userId, exerciseId, sessionId)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L110) — Kiểm tra quyền đọc buổi hiện tại trước khi tra kết quả buổi trước. Gọi [WorkoutSessionsRepository.detail](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L91), [WorkoutSessionsRepository.previous](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L249). Được gọi từ [GET /workout-sessions/:id/previous](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.progression(userId, exerciseId)](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L115) — Lấy diễn biến của bài, trả lỗi khi không có bài tương ứng. Gọi [WorkoutSessionsRepository.progression](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L313). Được gọi từ [GET /workout-sessions/progression/:exerciseId](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

### [workoutSessions.repository.ts](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts)

- [Pagination](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L5) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [offset({ page, limit })](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L7) — Tính offset của trang. Được gọi từ [WorkoutSessionsRepository.list](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L73).


- [WorkoutSessionsRepository.findOwnedPlan(userId, planId)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L11) — Xác nhận ID plan thuộc người tập. Được gọi từ [WorkoutSessionsService.create](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L43).

- [WorkoutSessionsRepository.create(userId, payload)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L19) — Khóa theo người và mã thao tác nếu có. Cùng mã và nội dung thì trả phiên cũ, nội dung khác thì báo xung đột. Với plan đang active, chụp danh sách bài theo ngày vào planned_snapshot trước khi ghi phiên. Được gọi từ [WorkoutSessionsService.create](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L43).

- [WorkoutSessionsRepository.list(userId, filters)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L73) — Đọc các buổi thuộc tài khoản, đếm set chưa xóa và sắp buổi mới trước. Gọi [offset](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L7). Được gọi từ [WorkoutSessionsService.list](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L56).

- [WorkoutSessionsRepository.detail(userId, id)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L91) — Tra phiên theo người sở hữu, ghép log chưa xóa với snapshot. Với dữ liệu cũ thiếu snapshot, đọc bài của plan nếu còn liên kết. Được gọi từ [WorkoutSessionsService.detail](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L61), [WorkoutSessionsService.previous](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L110).

- [WorkoutSessionsRepository.update(userId, id, payload)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L122) — Phân biệt trường bỏ qua với trường được xóa. Hoàn tất ghi thời điểm một lần, tắt pause và xóa mốc nghỉ. Được gọi từ [WorkoutSessionsService.update](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L67).

- [WorkoutSessionsRepository.ensureActiveExercise(exerciseId)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L147) — Tra trạng thái active của bài theo ID. Được gọi từ [WorkoutSessionsService.addLog](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L74).

- [WorkoutSessionsRepository.addLog(userId, sessionId, payload)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L155) — Khóa phiên, kiểm tra mã thao tác đã ghi và so nội dung trước khi tạo set. Chặn phiên đã xong hoặc bài đã bị thay. Ghi log và cập nhật mốc nghỉ nếu có. Được gọi từ [WorkoutSessionsService.addLog](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L74).

- [WorkoutSessionsRepository.changeLog(userId, sessionId, logId, payload)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L214) — Khóa buổi đang mở của đúng người. Khi xóa, đặt deleted_at để giữ dấu vết. Khi sửa, yêu cầu đúng set, phiên và bài, đồng thời set chưa bị xóa. Được gọi từ [WorkoutSessionsService.changeLog](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L103).

- [WorkoutSessionsRepository.previous(userId, exerciseId, sessionId)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L249) — Lấy set của buổi hoàn tất gần nhất có bài này trước thời điểm bắt đầu phiên hiện tại. Được gọi từ [WorkoutSessionsService.previous](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L110).

- [WorkoutSessionsRepository.stats(userId)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L265) — Tổng hợp các buổi đã xong, khối lượng theo tuần, bài nổi bật và các ngày tập để service tính streak. Được gọi từ [WorkoutSessionsService.stats](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L84).

- [WorkoutSessionsRepository.progression(userId, exerciseId)](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L313) — Lấy chuỗi dữ liệu theo bài và người dùng để so sánh kết quả giữa các buổi. Được gọi từ [WorkoutSessionsService.progression](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L115).

### [workoutSessions.validation.ts](../../../../server/src/modules/workoutSessions/workoutSessions.validation.ts)

- [createSessionSchema](../../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L5) — Ràng buộc của từng trường bên dưới.
  - `workoutPlanId` — `z.string().uuid().optional()`
  - `title` — `z.string().trim().min(1).max(200)`
  - `notes` — `z.string().trim().max(2000).optional()`
  - `clientOperationId` — `z.string().uuid().optional()`
  - `dayNumber` — `z.number().int().positive().max(MAX_INT).optional()`

- [updateSessionSchema](../../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L18) — Ràng buộc của từng trường bên dưới.
  - `title` — `z.string().trim().min(1).max(200).optional()`
  - `notes` — `z.string().trim().max(2000).nullable().optional()`
  - `completed` — `z.boolean().optional()`
  - `paused` — `z.boolean().optional()`
  - `restEndsAt` — `z.string().datetime().nullable().optional()`

- [exerciseLogSchema](../../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L28) — Ràng buộc của từng trường bên dưới.
  - `exerciseId` — `z.string().uuid()`
  - `setNumber` — `z.number().int().positive().max(MAX_INT).default(1)`
  - `actualReps` — `z.number().int().positive().max(MAX_INT).optional()`
  - `actualWeightKg` — `z.number().min(0).max(100000).optional()`
  - `durationSeconds` — `z.number().int().positive().max(MAX_INT).optional()`
  - `note` — `z.string().trim().max(1000).optional()`
  - `clientOperationId` — `z.string().uuid().optional()`
  - `restEndsAt` — `z.string().datetime().nullable().optional()`

- [CreateSession](../../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L44) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `createSessionSchema`.

- [UpdateSession](../../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L45) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `updateSessionSchema`.

- [ExerciseLog](../../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L46) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `exerciseLogSchema`.

- [exerciseParam](../../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L48) — Ràng buộc của từng trường bên dưới.
  - `exerciseId` — `z.string().uuid()`

- [logParam](../../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L50) — Ràng buộc của từng trường bên dưới.
  - `id` — `z.string().uuid()`
  - `logId` — `z.string().uuid()`
