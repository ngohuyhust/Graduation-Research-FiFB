# Tập trực tiếp, lưu set, phục hồi và thống kê

Plan ghi mục tiêu 10 lần. Khi Lan thực sự làm được 8 lần với tạ 10 kg, kết quả thuộc một set trong buổi tập (session).

## Lần theo mã khi gửi lại một set sau khi mất kết nối

[live_workout_page.dart · sync](../../../mobile/lib/workouts/live_workout_page.dart#L147) → [session_repository.dart · _flush](../../../mobile/lib/workouts/session_repository.dart#L179) → [POST /workout-sessions/:id/logs](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts) → [WorkoutSessionsService.addLog](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L74) → [WorkoutSessionsRepository.addLog](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L155)

record chuẩn bị dữ liệu set, mutate chuyển việc cho queue. Bản ghi chờ được lưu trên thiết bị trước khi gửi. Khi người dùng bấm Retry, sync gọi flush; _serial xếp các thao tác cùng instance lần lượt, _flush đọc lại yêu cầu với clientOperationId ban đầu. Nếu server đã ghi mà app mất phản hồi, repository nhận ra mã cũ và so payload. Sau khi nhận kết quả, app cập nhật cache và tiến tới yêu cầu kế; mở lại buổi đọc cả snapshot và log đã xác nhận.

```mermaid
sequenceDiagram
    autonumber
    participant UI as live_workout_page
    participant P0 as WorkoutSessionsRoutes
    participant P1 as WorkoutSessionsService
    participant P2 as WorkoutSessionsRepository
    participant Store as PostgreSQL
    UI->>P0: POST /api/v1/workout-sessions/:id/logs → addLog()
    P0->>P1: addLog()
    P1->>P2: addLog()
    P2->>Store: Khóa session rồi tìm log theo mã thao tác trước khi ghi
    Store-->>P2: Kết quả
    P2-->>P1: Log đã ghi hoặc log của lần gửi trước
    P1->>P1: invalidateStats theo userId
    P0-->>UI: Phản hồi HTTP
```

## Thiết kế hàng đợi khi kết quả lưu chưa rõ

| Điểm dừng | Trạng thái trước và sau khi chạy |
| --- | --- |
| [SessionRepository.queue](../../../mobile/lib/workouts/session_repository.dart#L142) | Tạo đối tượng gồm method, suffix, body và tên nháp nếu có. Kiểm tra có thể thêm vào hàng đợi hiện tại, ghi hàng đợi bền vững, sau đó mới xóa nháp. Nếu app dừng giữa hai bước thì lần mở sau còn thông tin để hoàn tất bàn giao. |
| [SessionRepository._flush](../../../mobile/lib/workouts/session_repository.dart#L180) | Chỉ xử lý yêu cầu đầu hàng. Hàm gọi authorized với method và body đã lưu. Khi server xác nhận, cache loại các dòng cùng ID hoặc mã thao tác rồi thêm log còn hiệu lực. Sau đó mới xóa yêu cầu đầu và lưu hàng đợi còn lại. |
| [WorkoutSessionsRepository.addLog](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L155) | FOR UPDATE khóa dòng buổi tập của đúng người. Nếu tìm thấy clientOperationId cũ, PostgreSQL so creation_request với JSONB nhận được. Cùng nội dung thì trả log cũ ngay, khác nội dung thì báo 409. Nhánh tìm log cũ nằm trước phép kiểm tra completed_at, vì vậy có thể xác nhận lại lần ghi trước đó kể cả khi buổi đã kết thúc. |
| [Nhánh lỗi và dismissRejected](../../../mobile/lib/workouts/session_repository.dart) | Với 400, 404 hoặc 409, app ghi rejected cùng lý do rồi dừng. Lỗi mạng để yêu cầu ở trạng thái chưa biết kết quả. dismissRejected chỉ cho bỏ yêu cầu đầu đã xác định bị từ chối; những yêu cầu phía sau vẫn còn. |

## Người dùng gặp tính năng ở đâu?

Flutter có bộ đếm nghỉ, nháp, hàng đợi và mở lại buổi. React có trang lịch sử và trang chi tiết session. Các cơ chế lưu nháp và thử lại vừa mô tả thuộc Flutter.

## Từ thao tác đến kết quả

1. Trên Flutter, Lan chọn ngày trong plan rồi bắt đầu khi có mạng. Server tạo session cho tài khoản và lưu bản chụp nội dung kế hoạch. Lịch sử dùng mã session để mở lại buổi đó.

2. Trong màn tập, Lan nhập reps (số lần), mức tạ hoặc thông tin phù hợp với bài. Bản nháp trên máy có thể mở lại. Khi bấm lưu, app ghi yêu cầu xuống thiết bị trước khi gửi và giữ mã thử lại ổn định.

3. Với session đã có cache, Lan có thể thêm nhiều set mới khi offline. Khi có mạng lại, app gửi tuần tự. Server nhận ra lần gửi lặp bằng khóa thử lại. Set bị từ chối sẽ chặn hàng đợi để người dùng xem lý do. Sửa, xóa và hoàn tất chờ hàng đợi rỗng.

4. Khi mở lại, app lấy log của chính chủ và khôi phục trạng thái nghỉ từ mốc thời gian. Hoàn tất buổi ghi thời điểm kết thúc. Server tổng hợp các buổi đã xong để tính khối lượng và chuỗi ngày tập.

## Đọc một lần lưu bị gián đoạn

Ví dụ Lan nhấn lưu set thứ hai. Điện thoại đã gửi, server đã ghi, nhưng mạng mất trước khi app nhận phản hồi. App vẫn còn yêu cầu đang chờ cùng mã thao tác ban đầu. Khi thử lại, mã đó giúp backend trả kết quả của lần ghi trước. Nếu tự tạo mã mới cho mỗi lần thử, server có thể hiểu đây là một set khác. Khi so kết quả trên màn hình, cần đợi hàng đợi đồng bộ xong rồi mở lại từ lịch sử.

Đồng hồ nghỉ dùng thời điểm kết thúc nghỉ. Chẳng hạn đặt nghỉ đến 10 giờ 02, đưa app xuống nền lúc 10 giờ 01 rồi mở lại lúc 10 giờ 03 thì thời gian nghỉ đã hết. Chuỗi ngày tập được tính từ các ngày hoàn tất buổi; nhiều buổi cùng ngày chỉ đóng góp một ngày vào chuỗi.

## Ví dụ để tự đối chiếu

Nếu có hai set, mỗi set 8 lần × 10 kg, hai set đóng góp 160 kg vào tổng khối lượng khi buổi đã hoàn tất. Thử ngắt mạng, thêm hai set, nối lại và mở lịch sử để kiểm tra mỗi set xuất hiện đúng một lần.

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

[live_workout_page.dart](../../../mobile/lib/workouts/live_workout_page.dart) · [session_repository.dart](../../../mobile/lib/workouts/session_repository.dart) · [live_workout_test.dart](../../../mobile/test/live_workout_test.dart) · [WorkoutSessionPage.jsx](../../../client/src/pages/user/WorkoutSessionPage.jsx) · [workoutSessions.routes.ts](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts) · [workoutSessions.service.ts](../../../server/src/modules/workoutSessions/workoutSessions.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../server/src/routes.ts) và [route Express](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [workoutSessions.service.ts](../../../server/src/modules/workoutSessions/workoutSessions.service.ts)

- [Pagination](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L7) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [streaks(rows)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L8) — Chuẩn hóa ngày theo UTC, bỏ ngày trùng, xếp mới trước và đếm các đoạn ngày liên tiếp. Chuỗi hiện tại còn hiệu lực khi buổi gần nhất là hôm nay hoặc hôm qua. Được gọi từ [WorkoutSessionsService.stats](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L84).

- [invalidateStats(userId)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L38) — Xóa khóa thống kê riêng của người dùng nếu có Redis. Được gọi từ [WorkoutSessionsService.create](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L43), [WorkoutSessionsService.update](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L67), [WorkoutSessionsService.addLog](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L74), [WorkoutSessionsService.changeLog](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L103).


- [WorkoutSessionsService.create(userId, payload)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L43) — Với yêu cầu cũ thiếu mã thao tác, kiểm tra chủ plan trước. Tạo phiên rồi xóa cache thống kê. Gọi [WorkoutSessionsRepository.findOwnedPlan](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L11), [WorkoutSessionsRepository.create](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L19), [invalidateStats](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L38). Được gọi từ [POST /workout-sessions](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.list(userId, filters)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L56) — Đóng gói lịch sử thành trang kết quả. Gọi [WorkoutSessionsRepository.list](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L73). Được gọi từ [GET /workout-sessions](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.detail(userId, id)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L61) — Lấy session theo chủ sở hữu và trả 404 nếu thiếu. Gọi [WorkoutSessionsRepository.detail](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L91). Được gọi từ [GET /workout-sessions/:id](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.update(userId, id, payload)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L67) — Ghi trạng thái buổi rồi xóa cache thống kê. Gọi [WorkoutSessionsRepository.update](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L122), [invalidateStats](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L38). Được gọi từ [PATCH /workout-sessions/:id](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.addLog(userId, sessionId, payload)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L74) — Chuyển yêu cầu ghi set vào repository; kiểm tra sớm bài active cho client thiếu mã thao tác. Sau thành công xóa cache thống kê. Gọi [WorkoutSessionsRepository.ensureActiveExercise](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L147), [WorkoutSessionsRepository.addLog](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L155), [invalidateStats](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L38). Được gọi từ [POST /workout-sessions/:id/logs](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.stats(userId)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L84) — Đọc cache trước. Nếu trống, lấy số liệu DB, tính chuỗi ngày, đóng gói kết quả và cache 1.800 giây khi có Redis. Gọi [WorkoutSessionsRepository.stats](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L265), [streaks](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L8). Được gọi từ [GET /workout-sessions/stats](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.changeLog(userId, sessionId, logId, payload)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L103) — Sửa hoặc xóa set theo payload rồi làm mới thống kê. Gọi [WorkoutSessionsRepository.changeLog](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L214), [invalidateStats](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L38). Được gọi từ [PUT /workout-sessions/:id/logs/:logId](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts), [DELETE /workout-sessions/:id/logs/:logId](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.previous(userId, exerciseId, sessionId)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L110) — Kiểm tra quyền đọc buổi hiện tại trước khi tra kết quả buổi trước. Gọi [WorkoutSessionsRepository.detail](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L91), [WorkoutSessionsRepository.previous](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L249). Được gọi từ [GET /workout-sessions/:id/previous](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

- [WorkoutSessionsService.progression(userId, exerciseId)](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L115) — Lấy diễn biến của bài, trả lỗi khi không có bài tương ứng. Gọi [WorkoutSessionsRepository.progression](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L313). Được gọi từ [GET /workout-sessions/progression/:exerciseId](../../../server/src/modules/workoutSessions/workoutSessions.routes.ts).

### [workoutSessions.repository.ts](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts)

- [Pagination](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L5) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [offset({ page, limit })](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L7) — Tính offset của trang. Được gọi từ [WorkoutSessionsRepository.list](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L73).


- [WorkoutSessionsRepository.findOwnedPlan(userId, planId)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L11) — Xác nhận ID plan thuộc người tập. Được gọi từ [WorkoutSessionsService.create](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L43).

- [WorkoutSessionsRepository.create(userId, payload)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L19) — Khóa theo người và mã thao tác nếu có. Cùng mã và nội dung thì trả phiên cũ, nội dung khác thì báo xung đột. Với plan đang active, chụp danh sách bài theo ngày vào planned_snapshot trước khi ghi phiên. Được gọi từ [WorkoutSessionsService.create](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L43).

- [WorkoutSessionsRepository.list(userId, filters)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L73) — Đọc các buổi thuộc tài khoản, đếm set chưa xóa và sắp buổi mới trước. Gọi [offset](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L7). Được gọi từ [WorkoutSessionsService.list](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L56).

- [WorkoutSessionsRepository.detail(userId, id)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L91) — Tra phiên theo người sở hữu, ghép log chưa xóa với snapshot. Với dữ liệu cũ thiếu snapshot, đọc bài của plan nếu còn liên kết. Được gọi từ [WorkoutSessionsService.detail](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L61), [WorkoutSessionsService.previous](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L110).

- [WorkoutSessionsRepository.update(userId, id, payload)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L122) — Phân biệt trường bỏ qua với trường được xóa. Hoàn tất ghi thời điểm một lần, tắt pause và xóa mốc nghỉ. Được gọi từ [WorkoutSessionsService.update](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L67).

- [WorkoutSessionsRepository.ensureActiveExercise(exerciseId)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L147) — Tra trạng thái active của bài theo ID. Được gọi từ [WorkoutSessionsService.addLog](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L74).

- [WorkoutSessionsRepository.addLog(userId, sessionId, payload)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L155) — Khóa phiên, kiểm tra mã thao tác đã ghi và so nội dung trước khi tạo set. Chặn phiên đã xong hoặc bài đã bị thay. Ghi log và cập nhật mốc nghỉ nếu có. Được gọi từ [WorkoutSessionsService.addLog](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L74).

- [WorkoutSessionsRepository.changeLog(userId, sessionId, logId, payload)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L214) — Khóa buổi đang mở của đúng người. Khi xóa, đặt deleted_at để giữ dấu vết. Khi sửa, yêu cầu đúng set, phiên và bài, đồng thời set chưa bị xóa. Được gọi từ [WorkoutSessionsService.changeLog](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L103).

- [WorkoutSessionsRepository.previous(userId, exerciseId, sessionId)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L249) — Lấy set của buổi hoàn tất gần nhất có bài này trước thời điểm bắt đầu phiên hiện tại. Được gọi từ [WorkoutSessionsService.previous](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L110).

- [WorkoutSessionsRepository.stats(userId)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L265) — Tổng hợp các buổi đã xong, khối lượng theo tuần, bài nổi bật và các ngày tập để service tính streak. Được gọi từ [WorkoutSessionsService.stats](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L84).

- [WorkoutSessionsRepository.progression(userId, exerciseId)](../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L313) — Lấy chuỗi dữ liệu theo bài và người dùng để so sánh kết quả giữa các buổi. Được gọi từ [WorkoutSessionsService.progression](../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L115).

### [workoutSessions.validation.ts](../../../server/src/modules/workoutSessions/workoutSessions.validation.ts)

- [createSessionSchema](../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `workoutPlanId` — `z.string().uuid().optional()`
  - `title` — `z.string().trim().min(1).max(200)`
  - `notes` — `z.string().trim().max(2000).optional()`
  - `clientOperationId` — `z.string().uuid().optional()`
  - `dayNumber` — `z.number().int().positive().max(2147483647).optional()`

- [updateSessionSchema](../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L17) — Ràng buộc của từng trường bên dưới.
  - `title` — `z.string().trim().min(1).max(200).optional()`
  - `notes` — `z.string().trim().max(2000).nullable().optional()`
  - `completed` — `z.boolean().optional()`
  - `paused` — `z.boolean().optional()`
  - `restEndsAt` — `z.string().datetime().nullable().optional()`

- [exerciseLogSchema](../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L27) — Ràng buộc của từng trường bên dưới.
  - `exerciseId` — `z.string().uuid()`
  - `setNumber` — `z.number().int().positive().default(1)`
  - `actualReps` — `z.number().int().positive().optional()`
  - `actualWeightKg` — `z.number().min(0).max(100000).optional()`
  - `durationSeconds` — `z.number().int().positive().optional()`
  - `note` — `z.string().trim().max(1000).optional()`
  - `clientOperationId` — `z.string().uuid().optional()`
  - `restEndsAt` — `z.string().datetime().nullable().optional()`

- [CreateSession](../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L43) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `createSessionSchema`.

- [UpdateSession](../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L44) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `updateSessionSchema`.

- [ExerciseLog](../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L45) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `exerciseLogSchema`.

- [exerciseParam](../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L47) — Ràng buộc của từng trường bên dưới.
  - `exerciseId` — `z.string().uuid()`

- [ExerciseParam](../../../server/src/modules/workoutSessions/workoutSessions.validation.ts) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `exerciseParam`.

- [logParam](../../../server/src/modules/workoutSessions/workoutSessions.validation.ts#L49) — Ràng buộc của từng trường bên dưới.
  - `id` — `z.string().uuid()`
  - `logId` — `z.string().uuid()`

[Về mục lục dự án](../README.md)
