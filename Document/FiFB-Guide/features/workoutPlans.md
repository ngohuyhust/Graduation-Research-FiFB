# Soạn lịch tập và xem buổi hôm nay

Plan là bản dự định. Ví dụ Lan xếp squat trước, row sau vào buổi thứ hai để biết hôm đó cần làm gì.

## Lần theo mã khi lưu một plan mới trên Flutter

[plan_editor.dart · save](../../../mobile/lib/workouts/plan_editor.dart#L88) → [workout_repository.dart · save](../../../mobile/lib/workouts/workout_repository.dart#L67) → [WorkoutPlansController.create](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L22) → [WorkoutPlansService.create](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L46) → [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L51) → [WorkoutPlansRepository.createPlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L16)

save của màn hình lấy thứ tự hiện tại của items và lịch tuần. save của repository chọn POST khi tạo, PATCH khi đã có ID. Trước khi giao dịch kết thúc, service kiểm tra mỗi ngày có thứ tự duy nhất, ngày lên lịch có bài và từng mã bài còn active. getPlan đọc đầu plan cùng các dòng bài để trả về. Nếu chèn một bài thất bại, phần đầu plan cũng được hoàn tác.

```mermaid
sequenceDiagram
    autonumber
    participant UI as plan_editor
    participant P0 as WorkoutPlansController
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

[plan_editor.dart](../../../mobile/lib/workouts/plan_editor.dart) · [workout_pages.dart](../../../mobile/lib/workouts/workout_pages.dart) · [WorkoutPlanEditorPage.jsx](../../../client/src/pages/user/WorkoutPlanEditorPage.jsx) · [workoutPlans.controller.ts](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts) · [workoutPlans.service.ts](../../../server/src/modules/workoutPlans/workoutPlans.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [workoutPlans.module.ts](../../../server/src/modules/workoutPlans/workoutPlans.module.ts)

**WorkoutPlansModule**. Dùng module `ExercisesModule`, `HttpModule`, `DatabaseModule`. Nhận request qua `WorkoutPlansController`. Nest khởi tạo `WorkoutPlansService`, `WorkoutPlansRepository`. Cho module khác dùng `WorkoutPlansService`, `WorkoutPlansRepository`.

### [workoutPlans.controller.ts](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts)

- [Pagination](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L6) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

**WorkoutPlansController** · `@Controller("workout-plans")` `@UseGuards(AuthGuard)` `@Roles("user", "trainer", "admin")`

- [WorkoutPlansController.constructor(service)](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L15) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [WorkoutPlansController.list(req, query)](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L17) — Nest ánh xạ `@Get("")` tới phương thức này. Dữ liệu đi qua `paginationQuery`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [WorkoutPlansService.list](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L68).

- [WorkoutPlansController.create(req, body)](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L22) — Nest ánh xạ `@Post("")` tới phương thức này. Dữ liệu đi qua `workoutPlanSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [WorkoutPlansService.create](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L46).

- [WorkoutPlansController.today(req, query)](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L30) — Nest ánh xạ `@Get("today")` tới phương thức này. Dữ liệu đi qua `todayQuerySchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [WorkoutPlansService.today](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L73).

- [WorkoutPlansController.detail(req, { id })](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L38) — Nest ánh xạ `@Get(":id")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [WorkoutPlansService.detail](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L62).

- [WorkoutPlansController.update(req, { id }, body)](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L46) — Nest ánh xạ `@Patch(":id")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`, `workoutPlanUpdateSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L77).

- [WorkoutPlansController.archive(req, { id })](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L59) — Nest ánh xạ `@Delete(":id")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [WorkoutPlansService.archive](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L96).

### [workoutPlans.service.ts](../../../server/src/modules/workoutPlans/workoutPlans.service.ts)

- [Pagination](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L5) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [assertUniqueWorkoutOrder(items)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L12) — Phát hiện hai vị trí có cùng thứ tự trong cùng ngày. Được gọi từ [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L51), [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L77).

- [assertScheduleDays(schedule, days)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L25) — Mỗi ngày được đưa vào lịch phải có bài tương ứng. Được gọi từ [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L51), [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L77).

- [WorkoutPlansService.constructor(exerciseRepository, repository, db)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L32) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `exerciseRepository`, `repository`, `db`.

- [WorkoutPlansService.insertItems(client, planId, items)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L38) — Kiểm tra từng bài active trước khi ghi dòng mục tiêu. Gọi [ExercisesRepository.ensureActive](../../../server/src/modules/exercises/exercises.repository.ts#L148), [WorkoutPlansRepository.insertItem](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L24). Được gọi từ [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L51), [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L77).

- [WorkoutPlansService.create(userId, payload)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L46) — Mở giao dịch rồi ủy quyền cho hàm tạo dùng chung. Gọi [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L51). Được gọi từ [WorkoutPlansController.create](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L22).

- [WorkoutPlansService.createInTransaction(client, userId, payload)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L51) — Kiểm tra thứ tự và ngày lên lịch, ghi đầu plan rồi từng bài, cuối cùng đọc lại plan. Module gợi ý cũng dùng hàm này khi chấp nhận lịch. Gọi [assertUniqueWorkoutOrder](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L12), [assertScheduleDays](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L25), [WorkoutPlansRepository.createPlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L16), [WorkoutPlansService.insertItems](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L38), [WorkoutPlansRepository.getPlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L42). Được gọi từ [RecommendationsService.accept](../../../server/src/modules/recommendations/recommendations.service.ts#L95), [WorkoutPlansService.create](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L46).

- [WorkoutPlansService.detail(userId, id)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L62) — Kiểm tra kết quả theo chủ plan, trả 404 khi thiếu. Gọi [WorkoutPlansRepository.getPlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L42). Được gọi từ [WorkoutPlansController.detail](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L38).

- [WorkoutPlansService.list(userId, filters)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L68) — Đóng gói trang danh sách plan. Gọi [WorkoutPlansRepository.list](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L57). Được gọi từ [WorkoutPlansController.list](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L17).

- [WorkoutPlansService.today(userId, weekday)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L73) — Chuyển ngày trong tuần và người dùng xuống truy vấn lịch. Gọi [WorkoutPlansRepository.today](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L92). Được gọi từ [WorkoutPlansController.today](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L30).

- [WorkoutPlansService.update(userId, id, payload)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L77) — Cập nhật đầu plan. Nếu có items mới, kiểm tra, xóa bộ cũ và ghi bộ mới. Đọc lại toàn bộ rồi kiểm tra ngày lịch trước khi kết thúc giao dịch. Gọi [WorkoutPlansRepository.updatePlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L69), [assertUniqueWorkoutOrder](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L12), [WorkoutPlansRepository.deleteItems](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L85), [WorkoutPlansService.insertItems](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L38), [WorkoutPlansRepository.getPlan](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L42), [assertScheduleDays](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L25). Được gọi từ [WorkoutPlansController.update](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L46).

- [WorkoutPlansService.archive(userId, id)](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L96) — Lưu trữ theo chủ sở hữu, trả 404 khi sai mã hoặc sai chủ. Gọi [WorkoutPlansRepository.archive](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L106). Được gọi từ [WorkoutPlansController.archive](../../../server/src/modules/workoutPlans/workoutPlans.controller.ts#L59).

### [workoutPlans.repository.ts](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts)

- [Pagination](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L5) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [PlanRow](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L6) — Khai báo trong file: `type PlanRow = Record<string, unknown> & { id: string; schedule: { weekday: number; dayNumber: number }[] }`.

- [pageOffset({ page, limit })](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L8) — Tính vị trí đầu trang. Được gọi từ [WorkoutPlansRepository.list](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L57).

- [WorkoutPlansRepository.constructor(db)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L14) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`.

- [WorkoutPlansRepository.createPlan(client, userId, payload)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L16) — Tạo dòng kế hoạch với owner_id và các thuộc tính của plan. Được gọi từ [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L51).

- [WorkoutPlansRepository.insertItem(client, planId, item)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L24) — Ghi một vị trí bài tập gồm ngày, thứ tự và mục tiêu vào plan. Được gọi từ [WorkoutPlansService.insertItems](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L38).

- [WorkoutPlansRepository.getPlan(client, userId, id)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L42) — Đọc plan thuộc người yêu cầu cùng danh sách bài bên trong. Được gọi từ [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L51), [WorkoutPlansService.detail](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L62), [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L77).

- [WorkoutPlansRepository.list(userId, filters)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L57) — Đếm và trả một trang plan của chủ sở hữu. Gọi [pageOffset](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L8). Được gọi từ [WorkoutPlansService.list](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L68).

- [WorkoutPlansRepository.updatePlan(client, userId, id, payload)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L69) — Cập nhật plan theo chủ sở hữu và các trường có trong payload. Được gọi từ [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L77).

- [WorkoutPlansRepository.deleteItems(client, planId)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L85) — Xóa danh sách bài cũ trước khi ghi bộ bài thay thế. Được gọi từ [WorkoutPlansService.update](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L77).

- [WorkoutPlansRepository.today(userId, weekday)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L92) — Đọc lịch của người dùng khớp ngày trong tuần để dựng Today Workout. Được gọi từ [WorkoutPlansService.today](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L73).

- [WorkoutPlansRepository.archive(userId, id)](../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L106) — Giữ bản ghi plan và đổi trạng thái sang lưu trữ. Được gọi từ [WorkoutPlansService.archive](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L96).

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
