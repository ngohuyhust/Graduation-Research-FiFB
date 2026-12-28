# Chấm điểm và nhận xét Trainer

> **Tài liệu lịch sử tại `08c81cd`.** Server Express đã gỡ tính năng này. Các liên kết mã backend dưới đây trỏ tới phiên bản cũ.

Sau khi có kết nối, Lan muốn cho Trainer 4 sao rồi thay bằng 5 sao sau một thời gian tập.

## Lần theo mã khi gửi lại đánh giá cho cùng một Trainer

[TrainerDetailPage.jsx · submitReview](../../../../client/src/pages/user/TrainerDetailPage.jsx#L34) → [trainerApi.js · reviewTrainer](../../../../client/src/api/trainerApi.js#L27) → [ReviewsController.create](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.controller.ts#L13) → [ReviewsService.upsertReview](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L12) → [ReviewsRepository.updateMine](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L30)

submitReview chuyển số sao từ form thành Number và bỏ comment rỗng. Server kiểm tra số nguyên 1–5, lấy người viết từ token, kiểm tra hasConnection. findMine quyết định dùng createMine hay updateMine. Sơ đồ minh họa nhánh đã từng đánh giá. Sau phản hồi thành công, trang làm mới dữ liệu để lần đọc tiếp theo thấy đánh giá mới.

```mermaid
sequenceDiagram
    autonumber
    participant UI as TrainerDetailPage
    participant P0 as ReviewsController
    participant P1 as ReviewsService
    participant P2 as ReviewsRepository
    participant Store as PostgreSQL
    UI->>P0: POST /api/trainers/:id/reviews → create()
    P0->>P1: upsertReview()
    P1->>P2: updateMine()
    P2->>Store: Đổi rating và comment của cặp user_id, trainer_id
    Store-->>P2: Kết quả
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

React có form ở chi tiết Trainer và màn Trainer xem đánh giá. Flutter hiện chưa có màn đánh giá huấn luyện viên. Feedback độ khó của bài tập nằm ở module gợi ý.

## Từ thao tác đến kết quả

1. Người xem có thể đọc danh sách đánh giá hiển thị theo từng Trainer. Khi gửi đánh giá, người viết cần đăng nhập.

2. Backend kiểm tra cặp người tập và Trainer có kết nối active. Điểm phải là số nguyên từ 1 đến 5, lời nhận xét là tùy chọn.

3. Nếu người viết chưa từng đánh giá Trainer đó, hệ thống tạo dòng trainer_reviews. Nếu đã có, đánh giá mới cập nhật dòng hiện tại. API đọc danh sách phân trang chỉ trả các dòng visible.

## Ví dụ để tự đối chiếu

Gửi 4 sao rồi đổi thành 5 cho cùng một Trainer. Khi đọc lại, sẽ thấy đánh giá đã cập nhật. Người chưa có kết nối active bị từ chối khi gửi.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `POST /trainers/:id/reviews`
- `GET /trainers/:id/reviews`

[TrainerDetailPage.jsx](../../../../client/src/pages/user/TrainerDetailPage.jsx) · [TrainerReviewsPage.jsx](../../../../client/src/pages/trainer/TrainerReviewsPage.jsx) · [reviews.controller.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.controller.ts) · [reviews.service.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [reviews.module.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.module.ts)

**ReviewsModule**. Dùng module `HttpModule`, `DatabaseModule`. Nhận request qua `ReviewsController`. Nest khởi tạo `ReviewsService`, `ReviewsRepository`. Cho module khác dùng `ReviewsService`, `ReviewsRepository`.

### [reviews.controller.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.controller.ts)

**ReviewsController** · `@Controller("trainers/:id/reviews")`

- [ReviewsController.constructor(service)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.controller.ts#L11) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [ReviewsController.create(req, { id }, body)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.controller.ts#L13) — Nest ánh xạ `@Post()` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`, `reviewSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [ReviewsService.upsertReview](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L12).

- [ReviewsController.list({ id }, query)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.controller.ts#L23) — Nest ánh xạ `@Get()` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`, `paginationQuery`. Đặt kết quả trong phản hồi thành công của API. Gọi [ReviewsService.listTrainerReviews](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L22).

### [reviews.service.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts)

- [ReviewsService.constructor(repository)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L10) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `repository`.

- [ReviewsService.upsertReview(userId, trainerId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L12) — Kiểm tra kết nối trước khi ghi; nếu đã có đánh giá thì cập nhật, ngược lại tạo dòng mới. Gọi [ReviewsRepository.hasConnection](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L14), [ReviewsRepository.findMine](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L22), [ReviewsRepository.updateMine](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L30), [ReviewsRepository.createMine](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L38). Được gọi từ [ReviewsController.create](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.controller.ts#L13).

- [ReviewsService.listTrainerReviews(trainerId, filters)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L22) — Trả trang đánh giá hiển thị của Trainer. Gọi [ReviewsRepository.listTrainerReviews](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L46). Được gọi từ [ReviewsController.list](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.controller.ts#L23).

### [reviews.repository.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts)

- [pageOffset({ page, limit })](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L6) — Tính offset của trang. Được gọi từ [ReviewsRepository.listTrainerReviews](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L46).

- [ReviewsRepository.constructor(database)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L12) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `database`.

- [ReviewsRepository.hasConnection(userId, trainerId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L14) — Kiểm tra cặp người tập và Trainer có quan hệ active. Được gọi từ [ReviewsService.upsertReview](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L12).

- [ReviewsRepository.findMine(userId, trainerId)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L22) — Tìm mã đánh giá trước đó của đúng cặp tài khoản. Được gọi từ [ReviewsService.upsertReview](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L12).

- [ReviewsRepository.updateMine(userId, trainerId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L30) — Thay số sao và bình luận trên dòng cũ. Được gọi từ [ReviewsService.upsertReview](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L12).

- [ReviewsRepository.createMine(userId, trainerId, payload)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L38) — Tạo đánh giá đầu tiên của người tập cho Trainer. Được gọi từ [ReviewsService.upsertReview](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L12).

- [ReviewsRepository.listTrainerReviews(trainerId, filters)](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L46) — Đếm và đọc theo trang các đánh giá visible của Trainer. Gọi [pageOffset](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.repository.ts#L6). Được gọi từ [ReviewsService.listTrainerReviews](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.service.ts#L22).

### [reviews.validation.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.validation.ts)

- [reviewSchema](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `rating` — `z.number().int().min(1).max(5)`
  - `comment` — `z.string().trim().min(1).max(2000).optional()`

- [ReviewPayload](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.validation.ts#L9) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `reviewSchema`.

- [export](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.validation.ts#L12) — Dùng lại khai báo từ module khác: `export { paginationQuery };`.

- [ReviewQuery](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.validation.ts#L13) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `paginationQuery`.

### [reviews.types.ts](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.types.ts)

- [ReviewRow](https://github.com/ngohuyhust/Graduation-Research-FIFB/blob/08c81cd0275ae2adf4ef381f93e9af93e3fedecc/server/src/modules/reviews/reviews.types.ts#L1) — Khai báo trong file: `export interface ReviewRow extends Record<string, unknown> { id: string; user_id: string; trainer_id: string; rating: number; comment: string | null; status: string; }`.

[Về mục lục dự án](../../README.md)
