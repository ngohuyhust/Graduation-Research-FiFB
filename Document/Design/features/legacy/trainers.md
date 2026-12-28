# Tìm huấn luyện viên và lập hồ sơ nghề nghiệp

> **Tài liệu lịch sử tại `08c81cd`.** Server Express đã gỡ tính năng này. Các liên kết mã backend dưới đây trỏ tới phiên bản cũ.

Lan muốn tìm người hướng dẫn. Trang danh bạ hiển thị hồ sơ nghề nghiệp mà mỗi Trainer quản lý.

## Lần theo mã khi lưu hồ sơ nghề nghiệp

[TrainerProfilePage.jsx · onSubmit](../../../../client/src/pages/trainer/TrainerProfilePage.jsx#L12) → [trainerApi.js · updateProfile](../../../../client/src/api/trainerApi.js#L12) → [TrainersController.saveMe](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.controller.ts#L18) → [TrainersService.saveOwnProfile](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L23) → [TrainersRepository.upsertProfile](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L55)

Form gọi onSubmit và chuyển yearsOfExperience thành số trước khi gửi. Pipe kiểm tra số năm là số nguyên trong khoảng cho phép. Backend lấy chủ hồ sơ từ tài khoản đang đăng nhập. Câu lệnh upsert tạo dòng khi chưa có hoặc cập nhật hồ sơ khi gặp cùng trainer_id. Kết quả có khóa profile. Màn xem công khai dùng GET khác để lấy dữ liệu.

```mermaid
sequenceDiagram
    autonumber
    participant UI as TrainerProfilePage
    participant P0 as TrainersController
    participant P1 as TrainersService
    participant P2 as TrainersRepository
    participant Store as PostgreSQL
    UI->>P0: PUT /api/trainers/me/profile → saveMe()
    P0->>P1: saveOwnProfile()
    P1->>P2: upsertProfile()
    P2->>Store: Ghi hồ sơ theo khóa trainer_id
    Store-->>P2: Kết quả
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

React có danh bạ, chi tiết và trang Trainer sửa hồ sơ. Flutter hiện phân luồng Trainer sang web, chưa có danh bạ trainer.

## Từ thao tác đến kết quả

1. Khi đăng ký tài khoản Trainer, backend tạo hồ sơ trainer_profiles. Trainer đăng nhập web, nhập giới thiệu, chuyên môn và số năm kinh nghiệm.

2. Lưu form sẽ tạo hoặc cập nhật hồ sơ theo tài khoản đang đăng nhập. Việc xác minh Trainer được xử lý qua nghiệp vụ duyệt chứng chỉ.

3. Người xem mở danh sách phân trang, có thể lọc theo chuyên môn hoặc trạng thái xác minh. Chọn một người để xem chi tiết và đi tiếp đến gửi lời mời hoặc xem đánh giá.

## Ví dụ để tự đối chiếu

Sửa phần giới thiệu của Trainer rồi mở lại trang chi tiết của đúng người đó. Trạng thái xác minh có quy trình riêng ở module chứng chỉ.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /trainers`
- `PUT /trainers/me/profile`
- `GET /trainers/:id`

[TrainersPage.jsx](../../../../client/src/pages/user/TrainersPage.jsx) · [TrainerDetailPage.jsx](../../../../client/src/pages/user/TrainerDetailPage.jsx) · [TrainerProfilePage.jsx](../../../../client/src/pages/trainer/TrainerProfilePage.jsx) · [trainers.controller.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.controller.ts) · [trainers.service.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [trainers.module.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.module.ts)

**TrainersModule**. Dùng module `HttpModule`, `DatabaseModule`. Nhận request qua `TrainersController`. Nest khởi tạo `TrainersService`, `TrainersRepository`. Cho module khác dùng `TrainersService`, `TrainersRepository`.

### [trainers.controller.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.controller.ts)

**TrainersController** · `@Controller("trainers")`

- [TrainersController.constructor(service)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.controller.ts#L11) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [TrainersController.list(query)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.controller.ts#L13) — Nest ánh xạ `@Get()` tới phương thức này. Dữ liệu đi qua `trainerQuerySchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainersService.listTrainers](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L12).

- [TrainersController.saveMe(req, body)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.controller.ts#L18) — Nest ánh xạ `@Put("me/profile")` tới phương thức này. Dữ liệu đi qua `trainerProfileSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainersService.saveOwnProfile](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L23).

- [TrainersController.detail({ id })](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.controller.ts#L32) — Nest ánh xạ `@Get(":id")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainersService.getTrainer](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L17).

### [trainers.service.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts)

- [TrainersService.constructor(repository)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L10) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `repository`.

- [TrainersService.listTrainers(filters)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L12) — Trả danh bạ theo trang. Gọi [TrainersRepository.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L15). Được gọi từ [TrainersController.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.controller.ts#L13).

- [TrainersService.getTrainer(id)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L17) — Trả chi tiết Trainer hoặc lỗi 404. Gọi [TrainersRepository.findById](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L40). Được gọi từ [TrainersController.detail](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.controller.ts#L32).

- [TrainersService.saveOwnProfile(userId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L23) — Lấy danh tính người đăng nhập làm chủ hồ sơ rồi lưu các trường nghề nghiệp. Gọi [TrainersRepository.upsertProfile](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L55). Được gọi từ [TrainersController.saveMe](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.controller.ts#L18).

### [trainers.repository.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts)

- [pageOffset({ page, limit })](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L7) — Tính số dòng bỏ qua cho phân trang. Được gọi từ [TrainersRepository.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L15).

- [TrainersRepository.constructor(database)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L13) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `database`.

- [TrainersRepository.list(filters)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L15) — Đọc danh bạ với bộ lọc chuyên môn hoặc xác minh và số lượng kết quả. Gọi [pageOffset](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L7). Được gọi từ [TrainersService.listTrainers](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L12).

- [TrainersRepository.findById(id)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L40) — Lấy thông tin chi tiết theo mã Trainer. Được gọi từ [TrainersService.getTrainer](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L17).

- [TrainersRepository.findProfileForUpdate(client, trainerId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L48) — Đọc hồ sơ trong giao dịch cập nhật xác minh để lưu trạng thái cũ. Được gọi từ [TrainerCertificatesService.review](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L42).

- [TrainersRepository.upsertProfile(userId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L55) — Tạo hoặc cập nhật hồ sơ nghề nghiệp theo trainer_id. Được gọi từ [TrainersService.saveOwnProfile](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.service.ts#L23).

- [TrainersRepository.markVerified(client, trainerId, adminId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.repository.ts#L66) — Lưu dấu xác minh và người thực hiện khi chứng chỉ được duyệt. Được gọi từ [TrainerCertificatesService.review](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainerCertificates/trainerCertificates.service.ts#L42).

### [trainers.validation.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.validation.ts)

- [trainerProfileSchema](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `bio` — `z.string().trim().min(1).max(2000).optional()`
  - `specialization` — `z.string().trim().min(1).max(200).optional()`
  - `yearsOfExperience` — `z.number().int().min(0).max(80).optional()`

- [trainerQuerySchema](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.validation.ts#L10) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`
  - `specialization` — `z.string().trim().max(120).optional()`
  - `verified` — `z.coerce.boolean().optional()`

- [TrainerProfilePayload](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.validation.ts#L17) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `trainerProfileSchema`.

- [TrainerQuery](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.validation.ts#L18) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `trainerQuerySchema`.

### [trainers.types.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.types.ts)

- [TrainerProfileRow](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/trainers/trainers.types.ts#L1) — Khai báo trong file: `export interface TrainerProfileRow extends Record<string, unknown> { trainer_id: string; bio: string | null; specialization: string | null; years_of_experience: number; is_verified: boolean; verified_at: Date | string | null; verified_by: string | null; }`.

[Về mục lục dự án](../../README.md)
