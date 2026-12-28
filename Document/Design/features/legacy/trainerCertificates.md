# Nộp và duyệt chứng chỉ huấn luyện viên

> **Tài liệu lịch sử tại `08c81cd`.** Server Express đã gỡ tính năng này. Các liên kết mã backend dưới đây trỏ tới phiên bản cũ.

Trainer muốn chứng minh chuyên môn. Admin cần có hồ sơ để đối chiếu trước khi xác nhận.

## Lần theo mã khi trainer nộp chứng chỉ

[TrainerCertificatesPage.jsx · submit](../../../../client/src/pages/trainer/TrainerCertificatesPage.jsx#L31) → [trainerApi.js · submitCertificate](../../../../client/src/api/trainerApi.js#L13) → [TrainerCertificatesController.submitMine](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.controller.ts#L15) → [TrainerCertificatesService.submit](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L23) → [TrainerCertificatesRepository.create](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L20)

submit bỏ các giá trị rỗng trong form rồi gửi đối tượng sang API. Pipe kiểm tra trường tiêu đề, các URL và ngày nếu có. Service nhận diện Trainer từ phiên, kiểm tra trong cùng giao dịch rằng hồ sơ nghề nghiệp tồn tại trước khi tạo chứng chỉ. Quyết định duyệt xảy ra ở một request khác từ AdminCertificatesPage.review, đi qua AdminService trước khi tới TrainerCertificatesService.review.

```mermaid
sequenceDiagram
    autonumber
    participant UI as TrainerCertificatesPage
    participant P0 as TrainerCertificatesController
    participant P1 as TrainerCertificatesService
    participant P2 as TrainerCertificatesRepository
    participant Store as PostgreSQL
    UI->>P0: POST /api/trainers/me/certificates → submitMine()
    P0->>P1: submit()
    P1->>P2: create()
    P2->>Store: Ghi chứng chỉ kèm mã Trainer từ phiên
    Store-->>P2: Kết quả
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

React có một màn cho người nộp và một màn cho Admin. Flutter chưa có form nộp hoặc duyệt chứng chỉ.

## Từ thao tác đến kết quả

1. Trainer có hồ sơ nghề nghiệp mở trang chứng chỉ và gửi tiêu đề, có thể thêm nơi cấp, số chứng chỉ, ngày cấp/hết hạn và đường dẫn minh chứng.

2. Server gắn hồ sơ nộp với tài khoản Trainer. Trainer xem danh sách của mình, Admin xem danh sách quản trị rồi chọn chấp thuận hoặc từ chối.

3. Server chỉ cho quyết định với hồ sơ đang pending. Khi duyệt, server đánh dấu hồ sơ Trainer đã xác minh. Quyết định được ghi nhật ký và tạo thông báo cho Trainer, cùng giao dịch cập nhật chứng chỉ.

## Ví dụ để tự đối chiếu

Một chứng chỉ đã được quyết định sẽ bị từ chối nếu cố duyệt lần thứ hai. Thử theo dõi cả trạng thái chứng chỉ lẫn dấu xác minh trên hồ sơ Trainer.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `POST /trainers/me/certificates`
- `GET /trainers/me/certificates`

[TrainerCertificatesPage.jsx](../../../../client/src/pages/trainer/TrainerCertificatesPage.jsx) · [AdminCertificatesPage.jsx](../../../../client/src/pages/admin/AdminCertificatesPage.jsx) · [trainerCertificates.controller.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.controller.ts) · [trainerCertificates.service.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [trainerCertificates.module.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.module.ts)

**TrainerCertificatesModule**. Dùng module `AuditModule`, `NotificationsModule`, `HttpModule`, `DatabaseModule`, `TrainersModule`. Nhận request qua `TrainerCertificatesController`. Nest khởi tạo `TrainerCertificatesService`, `TrainerCertificatesRepository`. Cho module khác dùng `TrainerCertificatesService`, `TrainerCertificatesRepository`.

### [trainerCertificates.controller.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.controller.ts)

**TrainerCertificatesController** · `@Controller("trainers/me/certificates")` `@UseGuards(AuthGuard)` `@Roles("trainer")`

- [TrainerCertificatesController.constructor(service)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.controller.ts#L13) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [TrainerCertificatesController.submitMine(req, body)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.controller.ts#L15) — Nest ánh xạ `@Post()` tới phương thức này. Dữ liệu đi qua `certificateSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainerCertificatesService.submit](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L23).

- [TrainerCertificatesController.listMine(req)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.controller.ts#L23) — Nest ánh xạ `@Get()` tới phương thức này. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainerCertificatesService.listMine](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L33).

### [trainerCertificates.service.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts)

- [TrainerCertificatesService.constructor(auditRepository, notificationRepository, repository, database, trainersRepository)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L15) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `auditRepository`, `notificationRepository`, `repository`, `database`, `trainersRepository`.

- [TrainerCertificatesService.submit(trainerId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L23) — Yêu cầu hồ sơ Trainer tồn tại rồi tạo chứng chỉ trong giao dịch. Gọi [TrainerCertificatesRepository.ensureTrainerProfile](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L12), [TrainerCertificatesRepository.create](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L20). Được gọi từ [TrainerCertificatesController.submitMine](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.controller.ts#L15).

- [TrainerCertificatesService.listMine(trainerId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L33) — Trả danh sách của người đang đăng nhập dưới khóa certificates. Gọi [TrainerCertificatesRepository.listByTrainer](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L38). Được gọi từ [TrainerCertificatesController.listMine](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.controller.ts#L23).

- [TrainerCertificatesService.listAll(query)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L37) — Đổi dữ liệu quản trị thành trang kết quả. Gọi [TrainerCertificatesRepository.listAll](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L46). Được gọi từ [AdminService.listCertificates](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/admin/admin.service.ts#L29).

- [TrainerCertificatesService.review(actor, id, decision, requestMeta)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L42) — Đọc chứng chỉ, chặn quyết định lặp. Nếu chấp thuận, cập nhật xác minh Trainer và ghi audit riêng cho hồ sơ. Cả hai quyết định đều tạo thông báo và audit chứng chỉ. Gọi [TrainerCertificatesRepository.findById](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L65), [TrainerCertificatesRepository.setReviewStatus](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L70), [TrainersRepository.findProfileForUpdate](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L48), [TrainersRepository.markVerified](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L66), [AuditRepository.createAudit](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/audit/audit.repository.ts#L20), [NotificationsRepository.createNotification](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/notifications/notifications.repository.ts#L21). Được gọi từ [AdminService.reviewCertificate](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/admin/admin.service.ts#L33).

### [trainerCertificates.repository.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts)

- [TrainerCertificatesRepository.constructor(database)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L10) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `database`.

- [TrainerCertificatesRepository.ensureTrainerProfile(client, trainerId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L12) — Kiểm tra Trainer đã có hồ sơ nghề nghiệp. Được gọi từ [TrainerCertificatesService.submit](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L23).

- [TrainerCertificatesRepository.create(client, trainerId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L20) — Ghi thông tin chứng chỉ gắn với người nộp. Được gọi từ [TrainerCertificatesService.submit](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L23).

- [TrainerCertificatesRepository.listByTrainer(trainerId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L38) — Lấy các chứng chỉ của riêng Trainer. Được gọi từ [TrainerCertificatesService.listMine](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L33).

- [TrainerCertificatesRepository.listAll({ page, limit, status })](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L46) — Đọc trang danh sách phục vụ Admin, áp dụng bộ lọc nếu có. Được gọi từ [TrainerCertificatesService.listAll](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L37).

- [TrainerCertificatesRepository.findById(client, id)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L65) — Tìm chứng chỉ được chọn trong giao dịch duyệt. Được gọi từ [TrainerCertificatesService.review](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L42).

- [TrainerCertificatesRepository.setReviewStatus(client, id, actor, decision)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.repository.ts#L70) — Ghi quyết định chỉ khi trạng thái hiện tại còn pending. Được gọi từ [TrainerCertificatesService.review](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L42).

### [trainerCertificates.validation.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.validation.ts)

- [certificateSchema](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `title` — `z.string().trim().min(1).max(200)`
  - `issuer` — `z.string().trim().min(1).max(200).optional()`
  - `certificateUrl` — `z.string().url().optional()`
  - `certificateNumber` — `z.string().trim().min(1).max(120).optional()`
  - `verificationUrl` — `z.string().url().optional()`
  - `issuedAt` — `z.string().date().optional()`
  - `expiresAt` — `z.string().date().optional()`

- [reviewDecisionSchema](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.validation.ts#L14) — Ràng buộc của từng trường bên dưới.
  - `status` — `z.enum(["approved", "rejected"])`
  - `rejectionReason` — `z.string().trim().min(1).max(1000).optional()`

- [certificateQuerySchema](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.validation.ts#L25) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`
  - `status` — `z.enum(["pending", "approved", "rejected"]).optional()`

- [CertificatePayload](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.validation.ts#L31) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `certificateSchema`.

- [CertificateDecision](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.validation.ts#L32) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `reviewDecisionSchema`.

- [CertificateQuery](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.validation.ts#L33) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `certificateQuerySchema`.

### [trainerCertificates.types.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.types.ts)

- [CertificateRow](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.types.ts#L1) — Khai báo trong file: `export interface CertificateRow extends Record<string, unknown> { id: string; trainer_id: string; title: string; status: "pending" | "approved" | "rejected"; rejection_reason: string | null; reviewed_by: string | null; reviewed_at: Date | string | null; }`.

[Về mục lục dự án](../../README.md)
