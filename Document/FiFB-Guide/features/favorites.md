# Đánh dấu bài tập yêu thích

Lan muốn giữ lại một bài để tìm nhanh ở buổi sau. Thao tác này tạo một liên kết giữa tài khoản và bài tập.

## Lần theo mã khi nhấn lưu bài ở màn chi tiết

[exercise_detail_page.dart · toggleFavorite](../../../mobile/lib/exercises/exercise_detail_page.dart#L60) → [exercise_repository.dart · favorite](../../../mobile/lib/exercises/exercise_repository.dart#L77) → [POST /favorites](../../../server/src/modules/favorites/favorites.routes.ts) → [FavoritesService.addFavorite](../../../server/src/modules/favorites/favorites.service.ts#L8) → [FavoritesRepository.add](../../../server/src/modules/favorites/favorites.repository.ts#L19)

toggleFavorite tính trạng thái muốn chuyển tới rồi chờ repository.favorite. Ở nhánh thêm, app gửi exerciseId; userId do backend lấy từ phiên đăng nhập. Service kiểm tra bài còn active trong giao dịch trước khi gọi add. ON CONFLICT khớp đúng cặp người và bài, nên hai lần gửi không nhân đôi mục yêu thích. Ở nhánh bỏ lưu, cùng hàm Dart chọn DELETE. Màn chi tiết chỉ đổi trạng thái nút khi thao tác thành công.

```mermaid
sequenceDiagram
    autonumber
    participant UI as exercise_detail_page
    participant P0 as FavoritesRoutes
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

[exercise_detail_page.dart](../../../mobile/lib/exercises/exercise_detail_page.dart) · [FavoritesPage.jsx](../../../client/src/pages/user/FavoritesPage.jsx) · [favorites.routes.ts](../../../server/src/modules/favorites/favorites.routes.ts) · [favorites.service.ts](../../../server/src/modules/favorites/favorites.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../server/src/routes.ts) và [route Express](../../../server/src/modules/favorites/favorites.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [favorites.service.ts](../../../server/src/modules/favorites/favorites.service.ts)


- [FavoritesService.addFavorite(userId, exerciseId)](../../../server/src/modules/favorites/favorites.service.ts#L8) — Xác nhận bài active rồi ghi liên kết trong giao dịch. Gọi [ExercisesRepository.ensureActive](../../../server/src/modules/exercises/exercises.repository.ts#L142), [FavoritesRepository.add](../../../server/src/modules/favorites/favorites.repository.ts#L19). Được gọi từ [POST /favorites](../../../server/src/modules/favorites/favorites.routes.ts).

- [FavoritesService.removeFavorite(userId, exerciseId)](../../../server/src/modules/favorites/favorites.service.ts#L17) — Xóa liên kết của tài khoản đang gọi. Gọi [FavoritesRepository.remove](../../../server/src/modules/favorites/favorites.repository.ts#L30). Được gọi từ [DELETE /favorites/:id](../../../server/src/modules/favorites/favorites.routes.ts).

- [FavoritesService.favoriteStatus(userId, exerciseId)](../../../server/src/modules/favorites/favorites.service.ts#L21) — Trả isFavorite cho nút trên trang chi tiết. Gọi [FavoritesRepository.contains](../../../server/src/modules/favorites/favorites.repository.ts#L11). Được gọi từ [GET /favorites/:id](../../../server/src/modules/favorites/favorites.routes.ts).

- [FavoritesService.listFavorites(userId, filters)](../../../server/src/modules/favorites/favorites.service.ts#L25) — Đóng gói danh sách bài và tổng số để phân trang. Gọi [FavoritesRepository.list](../../../server/src/modules/favorites/favorites.repository.ts#L34). Được gọi từ [GET /favorites](../../../server/src/modules/favorites/favorites.routes.ts).

### [favorites.repository.ts](../../../server/src/modules/favorites/favorites.repository.ts)

- [Pagination](../../../server/src/modules/favorites/favorites.repository.ts#L5) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [pageOffset({ page, limit })](../../../server/src/modules/favorites/favorites.repository.ts#L7) — Đổi số trang thành offset. Được gọi từ [FavoritesRepository.list](../../../server/src/modules/favorites/favorites.repository.ts#L34).


- [FavoritesRepository.contains(userId, exerciseId)](../../../server/src/modules/favorites/favorites.repository.ts#L11) — Tìm đúng cặp người và bài rồi trả boolean. Được gọi từ [FavoritesService.favoriteStatus](../../../server/src/modules/favorites/favorites.service.ts#L21).

- [FavoritesRepository.add(client, userId, exerciseId)](../../../server/src/modules/favorites/favorites.repository.ts#L19) — INSERT với khóa cặp người–bài và ON CONFLICT để bấm lưu hai lần vẫn chỉ có một liên kết. Được gọi từ [FavoritesService.addFavorite](../../../server/src/modules/favorites/favorites.service.ts#L8).

- [FavoritesRepository.remove(userId, exerciseId)](../../../server/src/modules/favorites/favorites.repository.ts#L30) — Xóa theo cả người dùng và mã bài, giữ danh sách của các tài khoản khác. Được gọi từ [FavoritesService.removeFavorite](../../../server/src/modules/favorites/favorites.service.ts#L17).

- [FavoritesRepository.list(userId, filters)](../../../server/src/modules/favorites/favorites.repository.ts#L34) — Đọc trang bài yêu thích của người dùng, tái sử dụng cách dựng dữ liệu bài tập. Gọi [exerciseLibrarySelect](../../../server/src/modules/exercises/exercises.repository.ts#L10), [pageOffset](../../../server/src/modules/favorites/favorites.repository.ts#L7). Được gọi từ [FavoritesService.listFavorites](../../../server/src/modules/favorites/favorites.service.ts#L25).

### [favorites.validation.ts](../../../server/src/modules/favorites/favorites.validation.ts)

- [favoriteSchema](../../../server/src/modules/favorites/favorites.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `exerciseId` — `z.string().uuid()`

- [FavoritePayload](../../../server/src/modules/favorites/favorites.validation.ts) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `favoriteSchema`.

[Về mục lục dự án](../README.md)
