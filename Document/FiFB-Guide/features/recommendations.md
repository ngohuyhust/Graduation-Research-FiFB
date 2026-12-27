# Gợi ý lịch, đổi bài và điều chỉnh mức tập

Lan có tạ đơn và chỉ rảnh 30 phút. FiFB dùng bộ luật có thể giải thích để tạo bản xem trước phù hợp với hồ sơ.

## Lần theo mã khi chấp nhận lịch sau khi xem trước

[recommendation_page.dart · decide](../../../mobile/lib/workouts/recommendation_page.dart#L108) → [auth_repository.dart · authorized](../../../mobile/lib/auth/auth_repository.dart#L83) → [POST /recommendations/:id/accept](../../../server/src/modules/recommendations/recommendations.routes.ts) → [RecommendationsService.accept](../../../server/src/modules/recommendations/recommendations.service.ts#L133) → [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41)

decide lấy runId từ preview chứ không gửi lại một plan tự sửa. API lấy userId từ phiên và tìm đúng lần chạy của người đó. accept khóa bản ghi, xử lý lần bấm lặp, kiểm tra phiên bản và dữ liệu tính lại. Nếu hợp lệ, nó truyền cùng kết nối DB sang createInTransaction, sau đó gắn saved_plan_id và đánh dấu accepted. Khi thành công, trang đóng và trả quyết định cho màn gọi; khi đầu vào cũ, cần lấy preview mới.

```mermaid
sequenceDiagram
    autonumber
    participant UI as recommendation_page
    participant P0 as RecommendationsRoutes
    participant P1 as RecommendationsService
    participant P2 as WorkoutPlansService
    participant Store as PostgreSQL
    UI->>P0: POST /api/v1/recommendations/:id/accept → accept()
    P0->>P1: accept()
    P1->>P2: createInTransaction()
    P2->>Store: Ghi plan và các mục trong giao dịch của lần chấp nhận
    Store-->>P2: Kết quả
    P2->>P2: insertItems và getPlan
    P2-->>P1: Plan đã tạo
    P1->>Store: Đánh dấu accepted cùng saved_plan_id
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Flutter có màn xem lý do, nhận/bỏ gợi ý và các thao tác trong logger. Web React hiện chưa có màn tương ứng cho bộ gợi ý này.

## Từ thao tác đến kết quả

1. Server đọc hồ sơ, bài hoạt động có phân loại và mẫu lịch đã duyệt theo số ngày. Các mẫu hiện nhắm tới 2, 3 hoặc 4 ngày. Thiếu hồ sơ hoặc mẫu phù hợp sẽ trả lý do.

2. Bộ luật loại bài thiếu dụng cụ, bài bị ghét hoặc vượt trình độ. Các bài còn lại được xếp theo mục tiêu, nhóm cơ ưu tiên, sở thích, độ khó đã phản hồi và lịch gần đây. Server chọn theo kiểu vận động của từng vị trí và ngân sách thời gian.

3. Bản xem trước được lưu thành một lần chạy kèm đầu vào, kết quả và phiên bản luật. Khi Lan chấp nhận, server kiểm tra lại dữ liệu rồi tạo plan. Chấp nhận lại lần chạy đã lưu sẽ trả về mã plan cũ.

4. Trong buổi đang tập, người dùng có thể xin phương án đổi bài hoặc gợi ý cho bài chưa ghi set. Sau buổi đã hoàn tất, có thể phản hồi bài thực sự đã ghi. Backend lưu phản hồi cho các lần gợi ý sau.

## Vì sao hai người có thể nhận hai lịch khác nhau?

Giả sử bài A và B cùng phù hợp với động tác cần tập và đều dùng dụng cụ Lan đang có. Bộ luật cộng 2 điểm khi hợp mục tiêu, 3 điểm khi trúng nhóm cơ ưu tiên và 4 điểm cho bài đã đánh dấu thích trong phản hồi gợi ý. Phản hồi quá khó trừ 3 điểm, tập gần đây trừ 1 điểm. Hai bài bằng điểm được xếp theo mã bài. Khi chọn cho một ngày, thuật toán còn chừa thời gian tối thiểu cho các vị trí sau. Vì thế bài điểm cao nhất vẫn có thể bị bỏ qua nếu khiến buổi vượt thời gian.

**Đổi bài giữa buổi.** Ví dụ máy tập đang bận, Lan chọn vị trí cần đổi và cho biết dụng cụ còn dùng được. Bài cũ phải xuất hiện đúng một lần và chưa có set đã ghi. Server trừ thời gian dành cho các bài còn lại, tìm một bài cùng nhóm thay thế hoặc cùng kiểu vận động, loại bài đã dùng trong buổi. Nếu lý do là quá khó thì bài thay phải có độ khó thấp hơn.

**Gợi ý buổi sau.** Server xem tối đa hai buổi đã hoàn thành trước đó của cùng người và cùng bài. Ví dụ, nếu mọi set buổi gần nhất đạt ít nhất 12 lần ở cùng mức 20 kg, người dùng đánh giá dễ, bộ luật có thể đề xuất 20,5 kg và mục tiêu 8 lần. Khi lịch sử chưa đủ để so sánh, app nhận lý do. Đây là quy tắc đang được lập trình trong FiFB.

## Ví dụ để tự đối chiếu

Hồ sơ lưu được 5 ngày/tuần nhưng có thể nhận yêu cầu chọn 2, 3 hoặc 4 khi xin gợi ý. Nếu đầu vào thay đổi giữa lúc xem và lúc lưu, cần lấy bản xem trước mới.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Route này dùng riêng tiền tố `/api/v1`. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `POST /recommendations`
- `POST /recommendations/:id/accept`
- `POST /recommendations/:id/dismiss`
- `POST /workout-sessions/:id/substitutions`
- `POST /workout-sessions/:id/substitutions/accept`
- `PUT /workout-sessions/:id/exercises/:exerciseId/feedback`
- `GET /workout-sessions/:id/exercises/:exerciseId/suggestion`
- `POST /workout-sessions/:id/exercises/:exerciseId/suggestion/accept`

[recommendation_page.dart](../../../mobile/lib/workouts/recommendation_page.dart) · [recommendation.rules.ts](../../../server/src/modules/recommendations/recommendation.rules.ts) · [adaptive-session.service.ts](../../../server/src/modules/recommendations/adaptive-session.service.ts) · [recommendations_test.dart](../../../mobile/test/recommendations_test.dart) · [recommendations.routes.ts](../../../server/src/modules/recommendations/recommendations.routes.ts) · [recommendations.service.ts](../../../server/src/modules/recommendations/recommendations.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../server/src/routes.ts) và [route Express](../../../server/src/modules/recommendations/recommendations.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [adaptive-session.service.ts](../../../server/src/modules/recommendations/adaptive-session.service.ts)

- [changeSchema](../../../server/src/modules/recommendations/adaptive-session.service.ts) — Ràng buộc của từng trường bên dưới (khóa ngoài khai báo bị từ chối).
  - `slotId` — `z.string().uuid()`
  - `expectedExerciseId` — `z.string().uuid()`
  - `reason` — `z.enum(["equipment_busy", "at_home", "short_on_time", "disliked", "too_hard"])`
  - `equipmentIds` — `z.array(z.string().uuid()).max(100).optional()`
  - `remainingMinutes` — `z.number().int().positive().max(180).optional()`

- [Change](../../../server/src/modules/recommendations/adaptive-session.service.ts) — Khai báo trong file: `type Change = z.infer<typeof changeSchema>`.

- [feedbackSchema](../../../server/src/modules/recommendations/adaptive-session.service.ts) — Ràng buộc của từng trường bên dưới (khóa ngoài khai báo bị từ chối).
  - `difficulty` — `z.enum(["easy", "right", "hard"])`
  - `preference` — `z.enum(["liked", "disliked"]).optional()`

- [Feedback](../../../server/src/modules/recommendations/adaptive-session.service.ts) — Khai báo trong file: `type Feedback = z.infer<typeof feedbackSchema>`.

- [Slot](../../../server/src/modules/recommendations/adaptive-session.service.ts#L9) — Các trường của cấu trúc gồm `id`, `exercise_id`, `exercise_name`, `exercise_status`, `reps`, `duration_seconds`, `target_weight_kg`, `note`, `replaced_exercise_ids`, `sets`.

- [Session](../../../server/src/modules/recommendations/adaptive-session.service.ts#L21) — Khai báo trong file: `type Session = { id: string; completed_at: Date | null; planned_snapshot: Slot[] | null }`.


- [AdaptiveSessionService.session(db, user, id)](../../../server/src/modules/recommendations/adaptive-session.service.ts#L23) — Đọc buổi của chính chủ, snapshot, trạng thái hoàn tất và số set đã ghi theo bài. Được gọi từ [AdaptiveSessionService.replacement](../../../server/src/modules/recommendations/adaptive-session.service.ts#L45), [AdaptiveSessionService.feedback](../../../server/src/modules/recommendations/adaptive-session.service.ts#L117), [AdaptiveSessionService.target](../../../server/src/modules/recommendations/adaptive-session.service.ts#L139), [AdaptiveSessionService.accept](../../../server/src/modules/recommendations/adaptive-session.service.ts#L180).

- [AdaptiveSessionService.replacement(db, user, id, request)](../../../server/src/modules/recommendations/adaptive-session.service.ts#L45) — Kiểm tra vị trí còn đúng, chưa có log, không xuất hiện lặp. Trừ thời gian dự kiến cho các bài chưa xong rồi tìm bài thay phù hợp với dụng cụ, nhóm vận động và lý do đổi. Gọi [AdaptiveSessionService.session](../../../server/src/modules/recommendations/adaptive-session.service.ts#L23), [RecommendationsService.inputs](../../../server/src/modules/recommendations/recommendations.service.ts#L48), [rankCandidates](../../../server/src/modules/recommendations/recommendation.rules.ts#L51). Được gọi từ [AdaptiveSessionService.substitution](../../../server/src/modules/recommendations/adaptive-session.service.ts#L110), [AdaptiveSessionService.accept](../../../server/src/modules/recommendations/adaptive-session.service.ts#L180).

- [AdaptiveSessionService.substitution(user, id, body)](../../../server/src/modules/recommendations/adaptive-session.service.ts#L110) — Dựng phương án thay bài rồi lưu lần chạy để người dùng có thể xác nhận. Gọi [AdaptiveSessionService.replacement](../../../server/src/modules/recommendations/adaptive-session.service.ts#L45), [RecommendationsService.saveRun](../../../server/src/modules/recommendations/recommendations.service.ts#L96). Được gọi từ [POST /workout-sessions/:id/substitutions](../../../server/src/modules/recommendations/recommendations.routes.ts).

- [AdaptiveSessionService.feedback(user, id, exercise, body)](../../../server/src/modules/recommendations/adaptive-session.service.ts#L117) — Chỉ ghi feedback cho bài đã có set trong buổi đã xong. Lưu độ khó và xử lý sở thích để các lần gợi ý sau đọc lại. Gọi [AdaptiveSessionService.session](../../../server/src/modules/recommendations/adaptive-session.service.ts#L23). Được gọi từ [PUT /workout-sessions/:id/exercises/:exerciseId/feedback](../../../server/src/modules/recommendations/recommendations.routes.ts).

- [AdaptiveSessionService.target(db, user, id, exercise)](../../../server/src/modules/recommendations/adaptive-session.service.ts#L139) — Tìm tối đa hai buổi hoàn thành trước phiên hiện tại. Áp luật progressionAdvice và chuyển kết quả thành mục tiêu reps/tạ cho đúng một bài chưa ghi. Gọi [AdaptiveSessionService.session](../../../server/src/modules/recommendations/adaptive-session.service.ts#L23), [progressionAdvice](../../../server/src/modules/recommendations/recommendation.rules.ts#L145). Được gọi từ [AdaptiveSessionService.suggestion](../../../server/src/modules/recommendations/adaptive-session.service.ts#L173), [AdaptiveSessionService.accept](../../../server/src/modules/recommendations/adaptive-session.service.ts#L180).

- [AdaptiveSessionService.suggestion(user, id, exercise)](../../../server/src/modules/recommendations/adaptive-session.service.ts#L173) — Lưu bản xem trước của mục tiêu mới cùng đầu vào làm căn cứ khi chấp nhận. Gọi [AdaptiveSessionService.target](../../../server/src/modules/recommendations/adaptive-session.service.ts#L139), [RecommendationsService.saveRun](../../../server/src/modules/recommendations/recommendations.service.ts#L96). Được gọi từ [GET /workout-sessions/:id/exercises/:exerciseId/suggestion](../../../server/src/modules/recommendations/recommendations.routes.ts).

- [AdaptiveSessionService.accept(user, id, runId, exercise)](../../../server/src/modules/recommendations/adaptive-session.service.ts#L180) — Khóa lần chạy và kiểm tra chủ, loại, phiên bản luật và kết quả tính lại. Cập nhật snapshot của buổi và quyết định chấp nhận; xử lý lần gọi lặp theo trạng thái đã lưu. Gọi [RecommendationsService.run](../../../server/src/modules/recommendations/recommendations.service.ts#L126), [AdaptiveSessionService.session](../../../server/src/modules/recommendations/adaptive-session.service.ts#L23), [AdaptiveSessionService.target](../../../server/src/modules/recommendations/adaptive-session.service.ts#L139), [AdaptiveSessionService.replacement](../../../server/src/modules/recommendations/adaptive-session.service.ts#L45). Được gọi từ [POST /workout-sessions/:id/substitutions/accept](../../../server/src/modules/recommendations/recommendations.routes.ts), [POST /workout-sessions/:id/exercises/:exerciseId/suggestion/accept](../../../server/src/modules/recommendations/recommendations.routes.ts).

### [recommendations.service.ts](../../../server/src/modules/recommendations/recommendations.service.ts)


- [RecommendationsService.inputs(db, user)](../../../server/src/modules/recommendations/recommendations.service.ts#L48) — Khóa đọc tài khoản rồi gom hồ sơ, phân loại bài đã duyệt, sở thích, phản hồi và việc tập gần đây thành đầu vào luật. Gọi [TrainingProfilesService.get](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L7). Được gọi từ [AdaptiveSessionService.replacement](../../../server/src/modules/recommendations/adaptive-session.service.ts#L45), [RecommendationsService.program](../../../server/src/modules/recommendations/recommendations.service.ts#L74).

- [RecommendationsService.program(db, user)](../../../server/src/modules/recommendations/recommendations.service.ts#L74) — Chọn mẫu được duyệt khớp số ngày; có hồ sơ và mẫu thì chạy bộ luật, thiếu thì tạo kết quả có lý do. Gọi [RecommendationsService.inputs](../../../server/src/modules/recommendations/recommendations.service.ts#L48), [generatePlan](../../../server/src/modules/recommendations/recommendation.rules.ts#L89). Được gọi từ [RecommendationsService.preview](../../../server/src/modules/recommendations/recommendations.service.ts#L116), [RecommendationsService.accept](../../../server/src/modules/recommendations/recommendations.service.ts#L133).

- [RecommendationsService.saveRun(db, user, kind, input, result)](../../../server/src/modules/recommendations/recommendations.service.ts#L96) — Lưu phiên bản luật, loại, đầu vào và đầu ra dưới dạng JSON rồi trả mã lần chạy. Được gọi từ [AdaptiveSessionService.substitution](../../../server/src/modules/recommendations/adaptive-session.service.ts#L110), [AdaptiveSessionService.suggestion](../../../server/src/modules/recommendations/adaptive-session.service.ts#L173), [RecommendationsService.preview](../../../server/src/modules/recommendations/recommendations.service.ts#L116).

- [RecommendationsService.run(db, user, id, kind)](../../../server/src/modules/recommendations/recommendations.service.ts#L126) — Tìm lần chạy theo chủ, mã và loại tùy chọn, khóa dòng khi xử lý quyết định. Được gọi từ [AdaptiveSessionService.accept](../../../server/src/modules/recommendations/adaptive-session.service.ts#L180), [RecommendationsService.dismiss](../../../server/src/modules/recommendations/recommendations.service.ts#L124), [RecommendationsService.accept](../../../server/src/modules/recommendations/recommendations.service.ts#L133).

- [RecommendationsService.preview(user)](../../../server/src/modules/recommendations/recommendations.service.ts#L116) — Dựng bản xem trước rồi lưu lần chạy trong giao dịch. Gọi [RecommendationsService.program](../../../server/src/modules/recommendations/recommendations.service.ts#L74), [RecommendationsService.saveRun](../../../server/src/modules/recommendations/recommendations.service.ts#L96). Được gọi từ [POST /recommendations](../../../server/src/modules/recommendations/recommendations.routes.ts).

- [RecommendationsService.dismiss(user, id)](../../../server/src/modules/recommendations/recommendations.service.ts#L124) — Khóa lần chạy, chặn bỏ qua nếu đã chấp nhận, còn lại ghi dismissed. Gọi [RecommendationsService.run](../../../server/src/modules/recommendations/recommendations.service.ts#L126). Được gọi từ [POST /recommendations/:id/dismiss](../../../server/src/modules/recommendations/recommendations.routes.ts).

- [RecommendationsService.accept(user, id)](../../../server/src/modules/recommendations/recommendations.service.ts#L133) — Chấp nhận lại thì trả plan đã tạo. Với lần đang chờ, tính lại đầu vào/kết quả, yêu cầu xem lại nếu đã cũ. Tạo plan và đánh dấu lần chạy đã chấp nhận trong cùng giao dịch. Gọi [RecommendationsService.run](../../../server/src/modules/recommendations/recommendations.service.ts#L126), [RecommendationsService.program](../../../server/src/modules/recommendations/recommendations.service.ts#L74), [WorkoutPlansService.createInTransaction](../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41). Được gọi từ [POST /recommendations/:id/accept](../../../server/src/modules/recommendations/recommendations.routes.ts).

### [recommendation.rules.ts](../../../server/src/modules/recommendations/recommendation.rules.ts)

- [ruleVersion](../../../server/src/modules/recommendations/recommendation.rules.ts#L4) — Khai báo trong file: `ruleVersion = "1.0.0"`.

- [movementPatterns](../../../server/src/modules/recommendations/recommendation.rules.ts#L5) — Khai báo trong file: `movementPatterns = [ "squat", "hinge", "horizontal_push", "vertical_push", "horizontal_pull", "vertical_pull", "single_leg", "core", ] as const`.

- [Movement](../../../server/src/modules/recommendations/recommendation.rules.ts#L16) — Khai báo trong file: `export type Movement = (typeof movementPatterns)[number]`.

- [Candidate](../../../server/src/modules/recommendations/recommendation.rules.ts#L17) — Các trường của cấu trúc gồm `id`, `name`, `pattern`, `difficulty`, `type`, `beginnerFriendly`, `minutes`, `group`, `equipmentIds`, `equipmentKnown`, `targetIds`, `preference`, `rating`, `recent`.

- [Profile](../../../server/src/modules/recommendations/recommendation.rules.ts#L34) — Khai báo trong file: `export type Profile = TrainingProfile`.

- [Template](../../../server/src/modules/recommendations/recommendation.rules.ts#L36) — Khai báo trong file: `export type Template = { id: string; title: string; schedule: number[]; slots: Movement[][]; }`.

- [Selection](../../../server/src/modules/recommendations/recommendation.rules.ts#L43) — Khai báo trong file: `export type Selection = { exerciseId: string; name: string; dayNumber: number; minutes: number; reason: string; }`.

- [rankCandidates(profile, candidates)](../../../server/src/modules/recommendations/recommendation.rules.ts#L51) — Loại ứng viên thiếu dụng cụ, bị loại theo sở thích hoặc vượt trình độ. Tính điểm theo mục tiêu, cơ ưu tiên, phản hồi và độ gần đây; dùng mã bài để phá hòa. Được gọi từ [AdaptiveSessionService.replacement](../../../server/src/modules/recommendations/adaptive-session.service.ts#L45), [generatePlan](../../../server/src/modules/recommendations/recommendation.rules.ts#L89).

- [generatePlan(profile, template, candidates)](../../../server/src/modules/recommendations/recommendation.rules.ts#L89) — Ghép từng vị trí của mẫu với nhóm ứng viên. Tính số phút tối thiểu cần chừa cho các vị trí sau; nếu thiếu ứng viên hoặc thiếu giờ thì trả lý do. Kết quả thành công có plan và giải thích từng bài. Gọi [rankCandidates](../../../server/src/modules/recommendations/recommendation.rules.ts#L51). Được gọi từ [RecommendationsService.program](../../../server/src/modules/recommendations/recommendations.service.ts#L74).

- [progressionAdvice(sessions, rating)](../../../server/src/modules/recommendations/recommendation.rules.ts#L145) — So số reps và mức tạ trong lịch sử. Khó hoặc có set dưới 8 thì giữ/giảm; đủ điều kiện ở ngưỡng 12 thì đề xuất tăng tạ, còn lại tăng reps. Được gọi từ [AdaptiveSessionService.target](../../../server/src/modules/recommendations/adaptive-session.service.ts#L139).

[Về mục lục dự án](../README.md)
