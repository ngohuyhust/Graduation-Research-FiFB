# Đánh dấu bài tập yêu thích: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /favorites`
- `POST /favorites`
- `GET /favorites/:id`
- `DELETE /favorites/:id`

[exercise_detail_page.dart](../../../../mobile/lib/exercises/exercise_detail_page.dart) · [FavoritesPage.jsx](../../../../client/src/pages/user/FavoritesPage.jsx) · [favorites.routes.ts](../../../../server/src/modules/favorites/favorites.routes.ts) · [favorites.service.ts](../../../../server/src/modules/favorites/favorites.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../../server/src/routes.ts) và [route Express](../../../../server/src/modules/favorites/favorites.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [favorites.service.ts](../../../../server/src/modules/favorites/favorites.service.ts)


- [FavoritesService.addFavorite(userId, exerciseId)](../../../../server/src/modules/favorites/favorites.service.ts#L8) — Xác nhận bài active rồi ghi liên kết trong giao dịch. Gọi [ExercisesRepository.ensureActive](../../../../server/src/modules/exercises/exercises.repository.ts#L142), [FavoritesRepository.add](../../../../server/src/modules/favorites/favorites.repository.ts#L19). Được gọi từ [POST /favorites](../../../../server/src/modules/favorites/favorites.routes.ts).

- [FavoritesService.removeFavorite(userId, exerciseId)](../../../../server/src/modules/favorites/favorites.service.ts#L17) — Xóa liên kết của tài khoản đang gọi. Gọi [FavoritesRepository.remove](../../../../server/src/modules/favorites/favorites.repository.ts#L30). Được gọi từ [DELETE /favorites/:id](../../../../server/src/modules/favorites/favorites.routes.ts).

- [FavoritesService.favoriteStatus(userId, exerciseId)](../../../../server/src/modules/favorites/favorites.service.ts#L21) — Trả isFavorite cho nút trên trang chi tiết. Gọi [FavoritesRepository.contains](../../../../server/src/modules/favorites/favorites.repository.ts#L11). Được gọi từ [GET /favorites/:id](../../../../server/src/modules/favorites/favorites.routes.ts).

- [FavoritesService.listFavorites(userId, filters)](../../../../server/src/modules/favorites/favorites.service.ts#L25) — Đóng gói danh sách bài và tổng số để phân trang. Gọi [FavoritesRepository.list](../../../../server/src/modules/favorites/favorites.repository.ts#L34). Được gọi từ [GET /favorites](../../../../server/src/modules/favorites/favorites.routes.ts).

### [favorites.repository.ts](../../../../server/src/modules/favorites/favorites.repository.ts)

- [Pagination](../../../../server/src/modules/favorites/favorites.repository.ts#L5) — Khai báo trong file: `type Pagination = { page: number; limit: number }`.

- [pageOffset({ page, limit })](../../../../server/src/modules/favorites/favorites.repository.ts#L7) — Đổi số trang thành offset. Được gọi từ [FavoritesRepository.list](../../../../server/src/modules/favorites/favorites.repository.ts#L34).


- [FavoritesRepository.contains(userId, exerciseId)](../../../../server/src/modules/favorites/favorites.repository.ts#L11) — Tìm đúng cặp người và bài rồi trả boolean. Được gọi từ [FavoritesService.favoriteStatus](../../../../server/src/modules/favorites/favorites.service.ts#L21).

- [FavoritesRepository.add(client, userId, exerciseId)](../../../../server/src/modules/favorites/favorites.repository.ts#L19) — INSERT với khóa cặp người–bài và ON CONFLICT để bấm lưu hai lần vẫn chỉ có một liên kết. Được gọi từ [FavoritesService.addFavorite](../../../../server/src/modules/favorites/favorites.service.ts#L8).

- [FavoritesRepository.remove(userId, exerciseId)](../../../../server/src/modules/favorites/favorites.repository.ts#L30) — Xóa theo cả người dùng và mã bài, giữ danh sách của các tài khoản khác. Được gọi từ [FavoritesService.removeFavorite](../../../../server/src/modules/favorites/favorites.service.ts#L17).

- [FavoritesRepository.list(userId, filters)](../../../../server/src/modules/favorites/favorites.repository.ts#L34) — Đọc trang bài yêu thích của người dùng, tái sử dụng cách dựng dữ liệu bài tập. Gọi [exerciseLibrarySelect](../../../../server/src/modules/exercises/exercises.repository.ts#L10), [pageOffset](../../../../server/src/modules/favorites/favorites.repository.ts#L7). Được gọi từ [FavoritesService.listFavorites](../../../../server/src/modules/favorites/favorites.service.ts#L25).

### [favorites.validation.ts](../../../../server/src/modules/favorites/favorites.validation.ts)

- [favoriteSchema](../../../../server/src/modules/favorites/favorites.validation.ts#L4) — Ràng buộc của từng trường bên dưới.
  - `exerciseId` — `z.string().uuid()`
