# Soạn lịch tập và xem buổi hôm nay

Plan là bản dự định. Ví dụ Lan xếp squat trước, row sau vào buổi thứ hai để biết hôm đó cần làm gì.

## Lần theo mã khi lưu một plan mới trên Flutter

[plan_editor.dart · save](../../../mobile/lib/workouts/plan_editor.dart#L88) → [workout_repository.dart · save](../../../mobile/lib/workouts/workout_repository.dart#L67) → [POST /workout-plans](../../../server/src/modules/workoutPlans/workoutPlans.routes.ts) → [WorkoutPlansService.create](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L36) → [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41) → [WorkoutPlansRepository.createPlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L10)

save của màn hình lấy thứ tự hiện tại của items và lịch tuần. save của repository chọn POST khi tạo, PATCH khi đã có ID. Trước khi giao dịch kết thúc, service kiểm tra mỗi ngày có thứ tự duy nhất, ngày lên lịch có bài và từng mã bài còn active. getPlan đọc đầu plan cùng các dòng bài để trả về. Nếu chèn một bài thất bại, phần đầu plan cũng được hoàn tác.

```mermaid
sequenceDiagram
    autonumber
    participant UI as plan_editor
    participant P0 as WorkoutPlansRoutes
    participant P1 as WorkoutPlansService
    participant P2 as WorkoutPlansRepository
    participant Store as PostgreSQL
    UI->>P0: POST /api/v1/workout-plans → create()
    P0->>P1: create()
    P1->>P1: createInTransaction()
    P1->>P2: createPlan()
    P2->>Store: Ghi đầu kế hoạch, sau đó service ghi từng vị trí bài tập
    Store-->>P2: Kết quả
    P2->>P2: insertItems rồi getPlan
    P2-->>P1: Plan gồm các dòng bài
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Flutter có trình sửa, danh sách và Home hiển thị lịch hôm nay. React có trang danh sách và trình sửa. API lấy chủ sở hữu từ phiên, kể cả khi người gọi có vai trò Trainer.

## Từ thao tác đến kết quả

1. Từ màn Workout, người dùng tạo plan, chọn bài đang hoạt động, thêm mục tiêu, xếp thứ tự và có thể gán lịch theo ngày trong tuần.

2. Server kiểm tra thứ tự không trùng trong cùng ngày, mỗi ngày đã lên lịch phải có bài. Plan và các dòng bài tập được ghi cùng nhau để tránh lưu nửa chừng.

3. Home hỏi lịch hôm nay theo ngày trong tuần. Plan đang dùng và khớp lịch sẽ có thể xuất hiện trong Today Workout. Bấm bắt đầu chuyển sang module buổi tập thực tế.

4. Người dùng có thể sửa, lưu trữ hoặc khôi phục plan. Thao tác DELETE ở API plan mang nghĩa lưu trữ.

## Ví dụ để tự đối chiếu

Plan chưa gắn lịch vẫn có thể lưu. Để thấy trên Home, hãy gán đúng ngày hiện tại và có ít nhất một bài cho ngày đó.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /workout-plans`
- `POST /workout-plans`
- `GET /workout-plans/today`
- `GET /workout-plans/:id`
- `PATCH /workout-plans/:id`
- `DELETE /workout-plans/:id`

[plan_editor.dart](../../../mobile/lib/workouts/plan_editor.dart) · [workout_pages.dart](../../../mobile/lib/workouts/workout_pages.dart) · [WorkoutPlanEditorPage.jsx](../../../client/src/pages/user/WorkoutPlanEditorPage.jsx) · [workoutPlans.routes.ts](../../../server/src/modules/workoutPlans/workoutPlans.routes.ts) · [workoutPlans.service.ts](../../../server/src/modules/workoutPlans/workoutPlans.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../server/src/routes.ts) và [route Express](../../../server/src/modules/workoutPlans/workoutPlans.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [workoutPlans.service.ts](../../../server/src/modules/workoutPlans/workoutPlans.service.ts)

- [Pagination](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L3) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [assertUniqueWorkoutOrder(items)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L10) — Phát hiện hai vị trí có cùng thứ tự trong cùng ngày. Được gọi từ [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41), [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).

- [assertScheduleDays(schedule, days)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L23) — Mỗi ngày được đưa vào lịch phải có bài tương ứng. Được gọi từ [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41), [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).


- [WorkoutPlansService.insertItems(client, planId, items)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L28) — Kiểm tra từng bài active trước khi ghi dòng mục tiêu. Gọi [ExercisesRepository.ensureActive](../../../server/src/modules/exercises/exercises.repository.ts#L142), [WorkoutPlansRepository.insertItem](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L18). Được gọi từ [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41), [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).

- [WorkoutPlansService.create(userId, payload)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L36) — Mở giao dịch rồi ủy quyền cho hàm tạo dùng chung. Gọi [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41). Được gọi từ [POST /workout-plans](../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

- [WorkoutPlansService.createInTransaction(client, userId, payload)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41) — Kiểm tra thứ tự và ngày lên lịch, ghi đầu plan rồi từng bài, cuối cùng đọc lại plan. Module gợi ý cũng dùng hàm này khi chấp nhận lịch. Gọi [assertUniqueWorkoutOrder](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L10), [assertScheduleDays](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L23), [WorkoutPlansRepository.createPlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L10), [WorkoutPlansService.insertItems](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L28), [WorkoutPlansRepository.getPlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L36). Được gọi từ [RecommendationsService.accept](../../../server/src/modules/recommendations/recommendations.service.ts#L133), [WorkoutPlansService.create](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L36).

- [WorkoutPlansService.detail(userId, id)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L52) — Kiểm tra kết quả theo chủ plan, trả 404 khi thiếu. Gọi [WorkoutPlansRepository.getPlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L36). Được gọi từ [GET /workout-plans/:id](../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

- [WorkoutPlansService.list(userId, filters)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L58) — Đóng gói trang danh sách plan. Gọi [WorkoutPlansRepository.list](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L48). Được gọi từ [GET /workout-plans](../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

- [WorkoutPlansService.today(userId, weekday)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L63) — Chuyển ngày trong tuần và người dùng xuống truy vấn lịch. Gọi [WorkoutPlansRepository.today](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L83). Được gọi từ [GET /workout-plans/today](../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

- [WorkoutPlansService.update(userId, id, payload)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67) — Cập nhật đầu plan. Nếu có items mới, kiểm tra, xóa bộ cũ và ghi bộ mới. Đọc lại toàn bộ rồi kiểm tra ngày lịch trước khi kết thúc giao dịch. Gọi [WorkoutPlansRepository.updatePlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L60), [assertUniqueWorkoutOrder](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L10), [WorkoutPlansRepository.deleteItems](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L76), [WorkoutPlansService.insertItems](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L28), [WorkoutPlansRepository.getPlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L36), [assertScheduleDays](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L23). Được gọi từ [PATCH /workout-plans/:id](../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

- [WorkoutPlansService.archive(userId, id)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L86) — Lưu trữ theo chủ sở hữu, trả 404 khi sai mã hoặc sai chủ. Gọi [WorkoutPlansRepository.archive](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L97). Được gọi từ [DELETE /workout-plans/:id](../../../server/src/modules/workoutPlans/workoutPlans.routes.ts).

### [workoutPlans.repository.ts](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts)

- [Pagination](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L3) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [PlanRow](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L4) — Khai báo trong file: `type PlanRow = Record<string, unknown> & { id: string; schedule: { weekday: number; dayNumber: number }[] }`.

- [pageOffset({ page, limit })](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L6) — Tính vị trí đầu trang. Được gọi từ [WorkoutPlansRepository.list](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L48).


- [WorkoutPlansRepository.createPlan(client, userId, payload)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L10) — Tạo dòng kế hoạch với owner_id và các thuộc tính của plan. Được gọi từ [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41).

- [WorkoutPlansRepository.insertItem(client, planId, item)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L18) — Ghi một vị trí bài tập gồm ngày, thứ tự và mục tiêu vào plan. Được gọi từ [WorkoutPlansService.insertItems](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L28).

- [WorkoutPlansRepository.getPlan(client, userId, id)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L36) — Đọc plan thuộc người yêu cầu cùng danh sách bài bên trong. Được gọi từ [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41), [WorkoutPlansService.detail](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L52), [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).

- [WorkoutPlansRepository.list(userId, filters)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L48) — Đếm và trả một trang plan của chủ sở hữu. Gọi [pageOffset](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L6). Được gọi từ [WorkoutPlansService.list](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L58).

- [WorkoutPlansRepository.updatePlan(client, userId, id, payload)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L60) — Cập nhật plan theo chủ sở hữu và các trường có trong payload. Được gọi từ [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).

- [WorkoutPlansRepository.deleteItems(client, planId)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L76) — Xóa danh sách bài cũ trước khi ghi bộ bài thay thế. Được gọi từ [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L67).

- [WorkoutPlansRepository.today(userId, weekday)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L83) — Đọc lịch của người dùng khớp ngày trong tuần để dựng Today Workout. Được gọi từ [WorkoutPlansService.today](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L63).

- [WorkoutPlansRepository.archive(userId, id)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L97) — Giữ bản ghi plan và đổi trạng thái sang lưu trữ. Được gọi từ [WorkoutPlansService.archive](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L86).

### [workoutPlans.validation.ts](../../../server/src/modules/workoutPlans/workoutPlans.validation.ts)

- [workoutItemSchema](../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `exerciseId` — `z.string().uuid()`
  - `dayNumber` — `z.number().int().positive().default(1)`
  - `sortOrder` — `z.number().int().positive().default(1)`
  - `sets` — `z.number().int().positive().optional()`
  - `reps` — `z.number().int().positive().optional()`
  - `durationSeconds` — `z.number().int().positive().optional()`
  - `restSeconds` — `z.number().int().min(0).optional()`
  - `note` — `z.string().trim().min(1).max(1000).optional()`

- [scheduleSchema](../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L15) — Ràng buộc của từng trường bên dưới.
  - `weekday` — `z.number().int().min(1).max(7)`
  - `dayNumber` — `z.number().int().positive()`

- [todayQuerySchema](../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L28) — Ràng buộc của từng trường bên dưới.
  - `weekday` — `z.coerce.number().int().min(1).max(7)`

- [workoutPlanSchema](../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L30) — Ràng buộc của từng trường bên dưới.
  - `title` — `z.string().trim().min(1).max(200)`
  - `description` — `z.string().trim().max(2000).optional()`
  - `visibility` — `z.enum(["private", "trainer_visible", "public"]).default("private")`
  - `items` — `z.array(workoutItemSchema).default([])`
  - `schedule` — `scheduleSchema.default([])`

- [workoutPlanUpdateSchema](../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L38) — Khai báo trong file: `workoutPlanUpdateSchema = workoutPlanSchema.partial().extend({ status: z.enum(["active", "archived"]).optional(), items: z.array(workoutItemSchema).optional(), })`.

- [WorkoutItem](../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L43) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `workoutItemSchema`.

- [WorkoutPlanPayload](../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L44) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `workoutPlanSchema`.

- [WorkoutPlanUpdate](../../../server/src/modules/workoutPlans/workoutPlans.validation.ts#L45) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `workoutPlanUpdateSchema`.

[Về mục lục dự án](../README.md)
