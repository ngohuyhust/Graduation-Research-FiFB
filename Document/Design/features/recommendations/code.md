# Gợi ý lịch, đổi bài và điều chỉnh mức tập: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các route này dùng riêng tiền tố `/api/v1`, trừ hai route `/admin/recommendation-templates` có ở cả `/api` và `/api/v1`. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `POST /recommendations`
- `POST /recommendations/:id/accept`
- `POST /recommendations/:id/dismiss`
- `POST /workout-sessions/:id/substitutions`
- `POST /workout-sessions/:id/substitutions/accept`
- `PUT /workout-sessions/:id/exercises/:exerciseId/feedback`
- `GET /workout-sessions/:id/exercises/:exerciseId/suggestion`
- `POST /workout-sessions/:id/exercises/:exerciseId/suggestion/accept`
- `GET /admin/recommendation-templates`
- `PATCH /admin/recommendation-templates/:id/review`

[recommendation_page.dart](../../../../mobile/lib/workouts/recommendation_page.dart) · [template_review.dart](../../../../mobile/lib/admin/template_review.dart) · [recommendation.rules.ts](../../../../server/src/modules/recommendations/recommendation.rules.ts) · [adaptive-session.service.ts](../../../../server/src/modules/recommendations/adaptive-session.service.ts) · [recommendations_test.dart](../../../../mobile/test/recommendations_test.dart) · [recommendations.routes.ts](../../../../server/src/modules/recommendations/recommendations.routes.ts) · [recommendations.service.ts](../../../../server/src/modules/recommendations/recommendations.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../../server/src/routes.ts) và [route Express](../../../../server/src/modules/recommendations/recommendations.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [adaptive-session.service.ts](../../../../server/src/modules/recommendations/adaptive-session.service.ts)

- [Slot](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L9) — Các trường của cấu trúc gồm `id`, `exercise_id`, `exercise_name`, `exercise_status`, `reps`, `duration_seconds`, `target_weight_kg`, `note`, `replaced_exercise_ids`, `sets`.

- [Session](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L21) — Khai báo trong file: `type Session = { id: string; completed_at: Date | null; planned_snapshot: Slot[] | null }`.


- [AdaptiveSessionService.session(client, user, id)](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L23) — Đọc buổi của chính chủ, snapshot, trạng thái hoàn tất và số set đã ghi theo bài. Được gọi từ [AdaptiveSessionService.replacement](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L45), [AdaptiveSessionService.feedback](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L117), [AdaptiveSessionService.target](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L139), [AdaptiveSessionService.accept](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L180).

- [AdaptiveSessionService.replacement(client, user, id, request)](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L45) — Kiểm tra vị trí còn đúng, chưa có log, không xuất hiện lặp. Trừ thời gian dự kiến cho các bài chưa xong rồi tìm bài thay phù hợp với dụng cụ, nhóm vận động và lý do đổi. Gọi [AdaptiveSessionService.session](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L23), [RecommendationsService.inputs](../../../../server/src/modules/recommendations/recommendations.service.ts#L48), [rankCandidates](../../../../server/src/modules/recommendations/recommendation.rules.ts#L51). Được gọi từ [AdaptiveSessionService.substitution](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L110), [AdaptiveSessionService.accept](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L180).

- [AdaptiveSessionService.substitution(user, id, body)](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L110) — Dựng phương án thay bài rồi lưu lần chạy để người dùng có thể xác nhận. Gọi [AdaptiveSessionService.replacement](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L45), [RecommendationsService.saveRun](../../../../server/src/modules/recommendations/recommendations.service.ts#L96). Được gọi từ [POST /workout-sessions/:id/substitutions](../../../../server/src/modules/recommendations/recommendations.routes.ts).

- [AdaptiveSessionService.feedback(user, id, exercise, body)](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L117) — Chỉ ghi feedback cho bài đã có set trong buổi đã xong. Lưu độ khó và xử lý sở thích để các lần gợi ý sau đọc lại. Gọi [AdaptiveSessionService.session](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L23). Được gọi từ [PUT /workout-sessions/:id/exercises/:exerciseId/feedback](../../../../server/src/modules/recommendations/recommendations.routes.ts).

- [AdaptiveSessionService.target(client, user, id, exercise)](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L139) — Tìm tối đa hai buổi hoàn thành trước phiên hiện tại. Áp luật progressionAdvice và chuyển kết quả thành mục tiêu reps/tạ cho đúng một bài chưa ghi. Gọi [AdaptiveSessionService.session](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L23), [progressionAdvice](../../../../server/src/modules/recommendations/recommendation.rules.ts#L145). Được gọi từ [AdaptiveSessionService.suggestion](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L173), [AdaptiveSessionService.accept](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L180).

- [AdaptiveSessionService.suggestion(user, id, exercise)](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L173) — Lưu bản xem trước của mục tiêu mới cùng đầu vào làm căn cứ khi chấp nhận. Gọi [AdaptiveSessionService.target](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L139), [RecommendationsService.saveRun](../../../../server/src/modules/recommendations/recommendations.service.ts#L96). Được gọi từ [GET /workout-sessions/:id/exercises/:exerciseId/suggestion](../../../../server/src/modules/recommendations/recommendations.routes.ts).

- [AdaptiveSessionService.accept(user, id, runId, exercise)](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L180) — Khóa lần chạy và kiểm tra chủ, loại, phiên bản luật và kết quả tính lại. Cập nhật snapshot của buổi và quyết định chấp nhận; xử lý lần gọi lặp theo trạng thái đã lưu. Gọi [RecommendationsService.getRun](../../../../server/src/modules/recommendations/recommendations.service.ts#L126), [AdaptiveSessionService.session](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L23), [AdaptiveSessionService.target](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L139), [AdaptiveSessionService.replacement](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L45). Được gọi từ [POST /workout-sessions/:id/substitutions/accept](../../../../server/src/modules/recommendations/recommendations.routes.ts), [POST /workout-sessions/:id/exercises/:exerciseId/suggestion/accept](../../../../server/src/modules/recommendations/recommendations.routes.ts).

### [recommendations.service.ts](../../../../server/src/modules/recommendations/recommendations.service.ts)


- [RecommendationsService.listTemplates()](../../../../server/src/modules/recommendations/recommendations.service.ts#L11) — Trả phiên bản luật đang chạy và mọi mẫu lịch, kể cả mẫu chưa duyệt. Được gọi từ [GET /admin/recommendation-templates](../../../../server/src/modules/recommendations/recommendations.routes.ts).

- [RecommendationsService.reviewTemplate(id, approved, actorId, meta)](../../../../server/src/modules/recommendations/recommendations.service.ts#L20) — Khóa mẫu, lưu quyết định duyệt hoặc rút duyệt cùng audit trong một giao dịch. Gửi lại đúng quyết định đã có thì giữ nguyên người duyệt và thời điểm. Gọi [AuditRepository.createAudit](../../../../server/src/modules/audit/audit.repository.ts#L14). Được gọi từ [PATCH /admin/recommendation-templates/:id/review](../../../../server/src/modules/recommendations/recommendations.routes.ts).

- [RecommendationsService.inputs(client, user)](../../../../server/src/modules/recommendations/recommendations.service.ts#L48) — Khóa đọc tài khoản rồi gom hồ sơ, phân loại bài đã duyệt, sở thích, phản hồi và việc tập gần đây thành đầu vào luật. Gọi [TrainingProfilesService.get](../../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L7). Được gọi từ [AdaptiveSessionService.replacement](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L45), [RecommendationsService.program](../../../../server/src/modules/recommendations/recommendations.service.ts#L74).

- [RecommendationsService.program(client, user)](../../../../server/src/modules/recommendations/recommendations.service.ts#L74) — Chọn mẫu được duyệt khớp số ngày; có hồ sơ và mẫu thì chạy bộ luật, thiếu thì tạo kết quả có lý do. Gọi [RecommendationsService.inputs](../../../../server/src/modules/recommendations/recommendations.service.ts#L48), [generatePlan](../../../../server/src/modules/recommendations/recommendation.rules.ts#L89). Được gọi từ [RecommendationsService.preview](../../../../server/src/modules/recommendations/recommendations.service.ts#L116), [RecommendationsService.accept](../../../../server/src/modules/recommendations/recommendations.service.ts#L133).

- [RecommendationsService.saveRun(client, user, kind, input, result)](../../../../server/src/modules/recommendations/recommendations.service.ts#L96) — Lưu phiên bản luật, loại, đầu vào và đầu ra dưới dạng JSON rồi trả mã lần chạy. Được gọi từ [AdaptiveSessionService.substitution](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L110), [AdaptiveSessionService.suggestion](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L173), [RecommendationsService.preview](../../../../server/src/modules/recommendations/recommendations.service.ts#L116).

- [RecommendationsService.getRun(client, user, id, kind)](../../../../server/src/modules/recommendations/recommendations.service.ts#L126) — Tìm lần chạy theo chủ, mã và loại tùy chọn, khóa dòng khi xử lý quyết định. Được gọi từ [AdaptiveSessionService.accept](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L180), [RecommendationsService.dismiss](../../../../server/src/modules/recommendations/recommendations.service.ts#L124), [RecommendationsService.accept](../../../../server/src/modules/recommendations/recommendations.service.ts#L133).

- [RecommendationsService.preview(user)](../../../../server/src/modules/recommendations/recommendations.service.ts#L116) — Dựng bản xem trước rồi lưu lần chạy trong giao dịch. Gọi [RecommendationsService.program](../../../../server/src/modules/recommendations/recommendations.service.ts#L74), [RecommendationsService.saveRun](../../../../server/src/modules/recommendations/recommendations.service.ts#L96). Được gọi từ [POST /recommendations](../../../../server/src/modules/recommendations/recommendations.routes.ts).

- [RecommendationsService.dismiss(user, id)](../../../../server/src/modules/recommendations/recommendations.service.ts#L124) — Khóa lần chạy, chặn bỏ qua nếu đã chấp nhận, còn lại ghi dismissed. Gọi [RecommendationsService.getRun](../../../../server/src/modules/recommendations/recommendations.service.ts#L126). Được gọi từ [POST /recommendations/:id/dismiss](../../../../server/src/modules/recommendations/recommendations.routes.ts).

- [RecommendationsService.accept(user, id)](../../../../server/src/modules/recommendations/recommendations.service.ts#L133) — Chấp nhận lại thì trả plan đã tạo. Với lần đang chờ, tính lại đầu vào/kết quả, yêu cầu xem lại nếu đã cũ. Tạo plan và đánh dấu lần chạy đã chấp nhận trong cùng giao dịch. Gọi [RecommendationsService.getRun](../../../../server/src/modules/recommendations/recommendations.service.ts#L126), [RecommendationsService.program](../../../../server/src/modules/recommendations/recommendations.service.ts#L74), [WorkoutPlansService.createInTransaction](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41). Được gọi từ [POST /recommendations/:id/accept](../../../../server/src/modules/recommendations/recommendations.routes.ts).

### [recommendation.rules.ts](../../../../server/src/modules/recommendations/recommendation.rules.ts)

- [ruleVersion](../../../../server/src/modules/recommendations/recommendation.rules.ts#L4) — Khai báo trong file: `ruleVersion = "1.0.0"`.

- [movementPatterns](../../../../server/src/modules/recommendations/recommendation.rules.ts#L5) — Khai báo trong file: `movementPatterns = [ "squat", "hinge", "horizontal_push", "vertical_push", "horizontal_pull", "vertical_pull", "single_leg", "core", ] as const`.

- [Movement](../../../../server/src/modules/recommendations/recommendation.rules.ts#L16) — Khai báo trong file: `export type Movement = (typeof movementPatterns)[number]`.

- [Candidate](../../../../server/src/modules/recommendations/recommendation.rules.ts#L17) — Các trường của cấu trúc gồm `id`, `name`, `pattern`, `difficulty`, `type`, `beginnerFriendly`, `minutes`, `group`, `equipmentIds`, `equipmentKnown`, `targetIds`, `preference`, `rating`, `recent`.

- [Profile](../../../../server/src/modules/recommendations/recommendation.rules.ts#L34) — Khai báo trong file: `export type Profile = TrainingProfile`.

- [Template](../../../../server/src/modules/recommendations/recommendation.rules.ts#L36) — Khai báo trong file: `export type Template = { id: string; title: string; schedule: number[]; slots: Movement[][]; }`.

- [Selection](../../../../server/src/modules/recommendations/recommendation.rules.ts#L43) — Khai báo trong file: `export type Selection = { exerciseId: string; name: string; dayNumber: number; minutes: number; reason: string; }`.

- [rankCandidates(profile, candidates)](../../../../server/src/modules/recommendations/recommendation.rules.ts#L51) — Loại ứng viên thiếu dụng cụ, bị loại theo sở thích hoặc vượt trình độ. Tính điểm theo mục tiêu, cơ ưu tiên, phản hồi và độ gần đây; dùng mã bài để phá hòa. Được gọi từ [AdaptiveSessionService.replacement](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L45), [generatePlan](../../../../server/src/modules/recommendations/recommendation.rules.ts#L89).

- [generatePlan(profile, template, candidates)](../../../../server/src/modules/recommendations/recommendation.rules.ts#L89) — Ghép từng vị trí của mẫu với nhóm ứng viên. Tính số phút tối thiểu cần chừa cho các vị trí sau; nếu thiếu ứng viên hoặc thiếu giờ thì trả lý do. Kết quả thành công có plan và giải thích từng bài. Gọi [rankCandidates](../../../../server/src/modules/recommendations/recommendation.rules.ts#L51). Được gọi từ [RecommendationsService.program](../../../../server/src/modules/recommendations/recommendations.service.ts#L74).

- [progressionAdvice(sessions, rating)](../../../../server/src/modules/recommendations/recommendation.rules.ts#L145) — So số reps và mức tạ trong lịch sử. Khó hoặc có set dưới 8 thì giữ/giảm; đủ điều kiện ở ngưỡng 12 thì đề xuất tăng tạ, còn lại tăng reps. Được gọi từ [AdaptiveSessionService.target](../../../../server/src/modules/recommendations/adaptive-session.service.ts#L139).

### [recommendations.validation.ts](../../../../server/src/modules/recommendations/recommendations.validation.ts)

- [reviewSchema](../../../../server/src/modules/recommendations/recommendations.validation.ts#L5) — Ràng buộc của từng trường bên dưới (khóa ngoài khai báo bị từ chối).
  - `approved` — `z.boolean()`

- [runSchema](../../../../server/src/modules/recommendations/recommendations.validation.ts#L6) — Ràng buộc của từng trường bên dưới (khóa ngoài khai báo bị từ chối).
  - `runId` — `z.string().uuid()`

- [parseId(value)](../../../../server/src/modules/recommendations/recommendations.validation.ts#L7) — Kiểm tra UUID trên path, sai thì trả 400.

- [changeSchema](../../../../server/src/modules/recommendations/recommendations.validation.ts#L12) — Ràng buộc của từng trường bên dưới (khóa ngoài khai báo bị từ chối).
  - `slotId` — `z.string().uuid()`
  - `expectedExerciseId` — `z.string().uuid()`
  - `reason` — `z.enum(["equipment_busy", "at_home", "short_on_time", "disliked", "too_hard"])`
  - `equipmentIds` — `z.array(z.string().uuid()).max(100).optional()`
  - `remainingMinutes` — `z.number().int().positive().max(180).optional()`

- [Change](../../../../server/src/modules/recommendations/recommendations.validation.ts#L21) — Khai báo trong file: `export type Change = z.infer<typeof changeSchema>`.

- [feedbackSchema](../../../../server/src/modules/recommendations/recommendations.validation.ts#L22) — Ràng buộc của từng trường bên dưới (khóa ngoài khai báo bị từ chối).
  - `difficulty` — `z.enum(["easy", "right", "hard"])`
  - `preference` — `z.enum(["liked", "disliked"]).optional()`

- [Feedback](../../../../server/src/modules/recommendations/recommendations.validation.ts#L25) — Khai báo trong file: `export type Feedback = z.infer<typeof feedbackSchema>`.
