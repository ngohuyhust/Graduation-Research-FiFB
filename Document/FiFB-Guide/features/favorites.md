# Đánh dấu bài tập yêu thích

Lan muốn giữ lại một bài để tìm nhanh ở buổi sau. Thao tác này tạo một liên kết giữa tài khoản và bài tập.

## Lần theo mã khi nhấn lưu bài ở màn chi tiết

[exercise_detail_page.dart · toggleFavorite](../../../mobile/lib/exercises/exercise_detail_page.dart#L60) → [exercise_repository.dart · favorite](../../../mobile/lib/exercises/exercise_repository.dart#L77) → [FavoritesController.add](../../../server/src/modules/favorites/favorites.controller.ts#L22) → [FavoritesService.addFavorite](../../../server/src/modules/favorites/favorites.service.ts#L17) → [FavoritesRepository.add](../../../server/src/modules/favorites/favorites.repository.ts#L24)

toggleFavorite tính trạng thái muốn chuyển tới rồi chờ repository.favorite. Ở nhánh thêm, app gửi exerciseId; userId do backend lấy từ phiên đăng nhập. Service kiểm tra bài còn active trong giao dịch trước khi gọi add. ON CONFLICT khớp đúng cặp người và bài, nên hai lần gửi không nhân đôi mục yêu thích. Ở nhánh bỏ lưu, cùng hàm Dart chọn DELETE. Màn chi tiết chỉ đổi trạng thái nút khi thao tác thành công.

```mermaid
sequenceDiagram
    autonumber
    participant UI as exercise_detail_page
    participant P0 as FavoritesController
    participant P1 as FavoritesService
    participant P2 as FavoritesRepository
    participant Store as PostgreSQL
    UI->>P0: POST /api/v1/favorites → add()
    P0->>P1: addFavorite()
    P1->>P2: add()
    P2->>Store: Ghi cặp user_id và exercise_id
    Store-->>P2: Kết quả
    P2-->>P1: Cặp người và bài đã lưu
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Flutter có nút trên màn chi tiết và danh sách ở Explore. React có trang Favorites. API cấp quyền cho User và Trainer.

## Từ thao tác đến kết quả

1. Khi mở chi tiết, app có thể hỏi trạng thái yêu thích của bài theo tài khoản hiện tại.

2. Khi nhấn lưu, server kiểm tra bài đang hoạt động rồi thêm cặp người dùng và bài vào favorite_exercises. Ràng buộc theo cặp giữ danh sách không bị lặp khi thêm lại.

3. Khi bỏ lưu, server xóa cặp tương ứng. Danh sách Favorites đọc lại các bài của tài khoản và trả theo trang.

## Ví dụ để tự đối chiếu

Hai người cùng lưu một bài sẽ có hai liên kết độc lập. Bỏ yêu thích chỉ thay đổi danh sách của người vừa bấm.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /favorites`
- `POST /favorites`
- `GET /favorites/:id`
- `DELETE /favorites/:id`

[exercise_detail_page.dart](../../../mobile/lib/exercises/exercise_detail_page.dart) · [FavoritesPage.jsx](../../../client/src/pages/user/FavoritesPage.jsx) · [favorites.controller.ts](../../../server/src/modules/favorites/favorites.controller.ts) · [favorites.service.ts](../../../server/src/modules/favorites/favorites.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [favorites.module.ts](../../../server/src/modules/favorites/favorites.module.ts)

**FavoritesModule**. Dùng module `ExercisesModule`, `HttpModule`, `DatabaseModule`. Nhận request qua `FavoritesController`. Nest khởi tạo `FavoritesService`, `FavoritesRepository`. Cho module khác dùng `FavoritesService`, `FavoritesRepository`.

### [favorites.controller.ts](../../../server/src/modules/favorites/favorites.controller.ts)

- [Pagination](../../../server/src/modules/favorites/favorites.controller.ts#L6) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

**FavoritesController** · `@Controller("favorites")` `@UseGuards(AuthGuard)` `@Roles("user", "trainer")`

- [FavoritesController.constructor(service)](../../../server/src/modules/favorites/favorites.controller.ts#L15) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [FavoritesController.list(req, query)](../../../server/src/modules/favorites/favorites.controller.ts#L17) — Nest ánh xạ `@Get("")` tới phương thức này. Dữ liệu đi qua `paginationQuery`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [FavoritesService.listFavorites](../../../server/src/modules/favorites/favorites.service.ts#L35).

- [FavoritesController.add(req, body)](../../../server/src/modules/favorites/favorites.controller.ts#L22) — Nest ánh xạ `@Post("")` tới phương thức này. Dữ liệu đi qua `favoriteSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [FavoritesService.addFavorite](../../../server/src/modules/favorites/favorites.service.ts#L17).

- [FavoritesController.status(req, { id })](../../../server/src/modules/favorites/favorites.controller.ts#L31) — Nest ánh xạ `@Get(":id")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [FavoritesService.favoriteStatus](../../../server/src/modules/favorites/favorites.service.ts#L31).

- [FavoritesController.remove(req, { id })](../../../server/src/modules/favorites/favorites.controller.ts#L39) — Nest ánh xạ `@Delete(":id")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Dùng ID trong phiên làm chủ thao tác. Trả HTTP 204 với phần thân rỗng. Gọi [FavoritesService.removeFavorite](../../../server/src/modules/favorites/favorites.service.ts#L27).

### [favorites.service.ts](../../../server/src/modules/favorites/favorites.service.ts)

- [FavoritesService.constructor(exerciseRepository, repository, db)](../../../server/src/modules/favorites/favorites.service.ts#L11) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `exerciseRepository`, `repository`, `db`.

- [FavoritesService.addFavorite(userId, exerciseId)](../../../server/src/modules/favorites/favorites.service.ts#L17) — Xác nhận bài active rồi ghi liên kết trong giao dịch. Gọi [ExercisesRepository.ensureActive](../../../server/src/modules/exercises/exercises.repository.ts#L148), [FavoritesRepository.add](../../../server/src/modules/favorites/favorites.repository.ts#L24). Được gọi từ [FavoritesController.add](../../../server/src/modules/favorites/favorites.controller.ts#L22).

- [FavoritesService.removeFavorite(userId, exerciseId)](../../../server/src/modules/favorites/favorites.service.ts#L27) — Xóa liên kết của tài khoản đang gọi. Gọi [FavoritesRepository.remove](../../../server/src/modules/favorites/favorites.repository.ts#L35). Được gọi từ [FavoritesController.remove](../../../server/src/modules/favorites/favorites.controller.ts#L39).

- [FavoritesService.favoriteStatus(userId, exerciseId)](../../../server/src/modules/favorites/favorites.service.ts#L31) — Trả isFavorite cho nút trên trang chi tiết. Gọi [FavoritesRepository.contains](../../../server/src/modules/favorites/favorites.repository.ts#L16). Được gọi từ [FavoritesController.status](../../../server/src/modules/favorites/favorites.controller.ts#L31).

- [FavoritesService.listFavorites(userId, filters)](../../../server/src/modules/favorites/favorites.service.ts#L35) — Đóng gói danh sách bài và tổng số để phân trang. Gọi [FavoritesRepository.list](../../../server/src/modules/favorites/favorites.repository.ts#L39). Được gọi từ [FavoritesController.list](../../../server/src/modules/favorites/favorites.controller.ts#L17).

### [favorites.repository.ts](../../../server/src/modules/favorites/favorites.repository.ts)

- [Pagination](../../../server/src/modules/favorites/favorites.repository.ts#L4) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [pageOffset({ page, limit })](../../../server/src/modules/favorites/favorites.repository.ts#L8) — Đổi số trang thành offset. Được gọi từ [FavoritesRepository.list](../../../server/src/modules/favorites/favorites.repository.ts#L39).

- [FavoritesRepository.constructor(db)](../../../server/src/modules/favorites/favorites.repository.ts#L14) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`.

- [FavoritesRepository.contains(userId, exerciseId)](../../../server/src/modules/favorites/favorites.repository.ts#L16) — Tìm đúng cặp người và bài rồi trả boolean. Được gọi từ [FavoritesService.favoriteStatus](../../../server/src/modules/favorites/favorites.service.ts#L31).

- [FavoritesRepository.add(client, userId, exerciseId)](../../../server/src/modules/favorites/favorites.repository.ts#L24) — INSERT với khóa cặp người–bài và ON CONFLICT để bấm lưu hai lần vẫn chỉ có một liên kết. Được gọi từ [FavoritesService.addFavorite](../../../server/src/modules/favorites/favorites.service.ts#L17).

- [FavoritesRepository.remove(userId, exerciseId)](../../../server/src/modules/favorites/favorites.repository.ts#L35) — Xóa theo cả người dùng và mã bài, giữ danh sách của các tài khoản khác. Được gọi từ [FavoritesService.removeFavorite](../../../server/src/modules/favorites/favorites.service.ts#L27).

- [FavoritesRepository.list(userId, filters)](../../../server/src/modules/favorites/favorites.repository.ts#L39) — Đọc trang bài yêu thích của người dùng, tái sử dụng cách dựng dữ liệu bài tập. Gọi [exerciseLibrarySelect](../../../server/src/modules/exercises/exercises.repository.ts#L12), [pageOffset](../../../server/src/modules/favorites/favorites.repository.ts#L8). Được gọi từ [FavoritesService.listFavorites](../../../server/src/modules/favorites/favorites.service.ts#L35).

### [favorites.validation.ts](../../../server/src/modules/favorites/favorites.validation.ts)

- [favoriteSchema](../../../server/src/modules/favorites/favorites.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `exerciseId` — `z.string().uuid()`

- [FavoritePayload](../../../server/src/modules/favorites/favorites.validation.ts#L6) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `favoriteSchema`.

[Về mục lục dự án](../README.md)
