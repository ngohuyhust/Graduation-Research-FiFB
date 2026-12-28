# Soạn lịch tập và xem buổi hôm nay: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /workout-plans`
- `POST /workout-plans`
- `GET /workout-plans/today`
- `GET /workout-plans/:id`
- `PATCH /workout-plans/:id`
- `DELETE /workout-plans/:id`

[plan_editor.dart](../../../../mobile/lib/workouts/plan_editor.dart) · [workout_pages.dart](../../../../mobile/lib/workouts/workout_pages.dart) · [WorkoutPlanEditorPage.jsx](../../../../client/src/pages/user/WorkoutPlanEditorPage.jsx) · [workoutPlans.routes.ts](../../../../server/src/modules/workoutPlans/workoutPlans.routes.ts) · [workoutPlans.service.ts](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../../server/src/routes.ts) và [route Express](../../../../server/src/modules/workoutPlans/workoutPlans.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [workoutPlans.service.ts](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts)

- [Pagination](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L3) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [assertUniqueWorkoutOrder(items)](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L10) — Phát hiện hai vị trí có cùng thứ tự trong cùng ngày. Được gọi từ [WorkoutPlansService.createInTransaction](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41), [WorkoutPlansService.update](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).

- [assertScheduleDays(schedule, days)](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L23) — Mỗi ngày được đưa vào lịch phải có bài tương ứng. Được gọi từ [WorkoutPlansService.createInTransaction](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41), [WorkoutPlansService.update](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).


- [WorkoutPlansService.insertItems(client, planId, items)](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L28) — Kiểm tra từng bài active trước khi ghi dòng mục tiêu. Gọi [ExercisesRepository.ensureActive](../../../../server/src/modules/exercises/exercises.repository.ts#L142), [WorkoutPlansRepository.insertItem](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L18). Được gọi từ [WorkoutPlansService.createInTransaction](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41), [WorkoutPlansService.update](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).

- [WorkoutPlansService.create(userId, payload)](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L36) — Mở giao dịch rồi ủy quyền cho hàm tạo dùng chung. Gọi [WorkoutPlansService.createInTransaction](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41). Được gọi từ [POST /workout-plans](../../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

- [WorkoutPlansService.createInTransaction(client, userId, payload)](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41) — Kiểm tra thứ tự và ngày lên lịch, ghi đầu plan rồi từng bài, cuối cùng đọc lại plan. Module gợi ý cũng dùng hàm này khi chấp nhận lịch. Gọi [assertUniqueWorkoutOrder](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L10), [assertScheduleDays](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L23), [WorkoutPlansRepository.createPlan](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L10), [WorkoutPlansService.insertItems](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L28), [WorkoutPlansRepository.getPlan](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L36). Được gọi từ [RecommendationsService.accept](../../../../server/src/modules/recommendations/recommendations.service.ts#L133), [WorkoutPlansService.create](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L36).

- [WorkoutPlansService.detail(userId, id)](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L52) — Kiểm tra kết quả theo chủ plan, trả 404 khi thiếu. Gọi [WorkoutPlansRepository.getPlan](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L36). Được gọi từ [GET /workout-plans/:id](../../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

- [WorkoutPlansService.list(userId, filters)](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L58) — Đóng gói trang danh sách plan. Gọi [WorkoutPlansRepository.list](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L48). Được gọi từ [GET /workout-plans](../../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

- [WorkoutPlansService.today(userId, weekday)](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L63) — Chuyển ngày trong tuần và người dùng xuống truy vấn lịch. Gọi [WorkoutPlansRepository.today](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L83). Được gọi từ [GET /workout-plans/today](../../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

- [WorkoutPlansService.update(userId, id, payload)](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67) — Cập nhật đầu plan. Nếu có items mới, kiểm tra, xóa bộ cũ và ghi bộ mới. Đọc lại toàn bộ rồi kiểm tra ngày lịch trước khi kết thúc giao dịch. Gọi [WorkoutPlansRepository.updatePlan](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L60), [assertUniqueWorkoutOrder](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L10), [WorkoutPlansRepository.deleteItems](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L76), [WorkoutPlansService.insertItems](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L28), [WorkoutPlansRepository.getPlan](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L36), [assertScheduleDays](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L23). Được gọi từ [PATCH /workout-plans/:id](../../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

- [WorkoutPlansService.archive(userId, id)](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L86) — Lưu trữ theo chủ sở hữu, trả 404 khi sai mã hoặc sai chủ. Gọi [WorkoutPlansRepository.archive](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L97). Được gọi từ [DELETE /workout-plans/:id](../../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

### [workoutPlans.repository.ts](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts)

- [Pagination](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L3) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [PlanRow](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L4) — Khai báo trong file: `type PlanRow = Record<string, unknown> & { id: string; schedule: { weekday: number; dayNumber: number }[] }`.

- [pageOffset({ page, limit })](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L6) — Tính vị trí đầu trang. Được gọi từ [WorkoutPlansRepository.list](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L48).


- [WorkoutPlansRepository.createPlan(client, userId, payload)](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L10) — Tạo dòng kế hoạch với owner_id và các thuộc tính của plan. Được gọi từ [WorkoutPlansService.createInTransaction](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41).

- [WorkoutPlansRepository.insertItem(client, planId, item)](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L18) — Ghi một vị trí bài tập gồm ngày, thứ tự và mục tiêu vào plan. Được gọi từ [WorkoutPlansService.insertItems](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L28).

- [WorkoutPlansRepository.getPlan(client, userId, id)](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L36) — Đọc plan thuộc người yêu cầu cùng danh sách bài bên trong. Được gọi từ [WorkoutPlansService.createInTransaction](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41), [WorkoutPlansService.detail](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L52), [WorkoutPlansService.update](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).

- [WorkoutPlansRepository.list(userId, filters)](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L48) — Đếm và trả một trang plan của chủ sở hữu. Gọi [pageOffset](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L6). Được gọi từ [WorkoutPlansService.list](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L58).

- [WorkoutPlansRepository.updatePlan(client, userId, id, payload)](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L60) — Cập nhật plan theo chủ sở hữu và các trường có trong payload. Được gọi từ [WorkoutPlansService.update](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).

- [WorkoutPlansRepository.deleteItems(client, planId)](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L76) — Xóa danh sách bài cũ trước khi ghi bộ bài thay thế. Được gọi từ [WorkoutPlansService.update](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).

- [WorkoutPlansRepository.today(userId, weekday)](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L83) — Đọc lịch của người dùng khớp ngày trong tuần để dựng Today Workout. Được gọi từ [WorkoutPlansService.today](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L63).

- [WorkoutPlansRepository.archive(userId, id)](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L97) — Giữ bản ghi plan và đổi trạng thái sang lưu trữ. Được gọi từ [WorkoutPlansService.archive](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L86).

### [workoutPlans.validation.ts](../../../../server/src/modules/workoutPlans/workoutPlans.validation.ts)

- [workoutItemSchema](../../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L5) — Ràng buộc của từng trường bên dưới.
  - `exerciseId` — `z.string().uuid()`
  - `dayNumber` — `z.number().int().positive().max(MAX_INT).default(1)`
  - `sortOrder` — `z.number().int().positive().max(MAX_INT).default(1)`
  - `sets` — `z.number().int().positive().max(MAX_INT).optional()`
  - `reps` — `z.number().int().positive().max(MAX_INT).optional()`
  - `durationSeconds` — `z.number().int().positive().max(MAX_INT).optional()`
  - `restSeconds` — `z.number().int().min(0).max(MAX_INT).optional()`
  - `note` — `z.string().trim().min(1).max(1000).optional()`

- [scheduleSchema](../../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L16) — Ràng buộc của từng trường bên dưới.
  - `weekday` — `z.number().int().min(1).max(7)`
  - `dayNumber` — `z.number().int().positive().max(MAX_INT)`

- [todayQuerySchema](../../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L29) — Ràng buộc của từng trường bên dưới.
  - `weekday` — `z.coerce.number().int().min(1).max(7)`

- [workoutPlanSchema](../../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L31) — Ràng buộc của từng trường bên dưới.
  - `title` — `z.string().trim().min(1).max(200)`
  - `description` — `z.string().trim().max(2000).optional()`
  - `visibility` — `z.enum(["private", "trainer_visible", "public"]).default("private")`
  - `items` — `z.array(workoutItemSchema).default([])`
  - `schedule` — `scheduleSchema.default([])`

- [workoutPlanUpdateSchema](../../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L39) — Khai báo trong file: `workoutPlanUpdateSchema = workoutPlanSchema.partial().extend({ status: z.enum(["active", "archived"]).optional(), items: z.array(workoutItemSchema).optional(), })`.

- [WorkoutItem](../../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L44) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `workoutItemSchema`.

- [WorkoutPlanPayload](../../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L45) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `workoutPlanSchema`.

- [WorkoutPlanUpdate](../../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L46) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `workoutPlanUpdateSchema`.
