# Đánh dấu bài tập yêu thích

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Lan muốn giữ lại một bài để tìm nhanh ở buổi sau. Thao tác này tạo một liên kết giữa tài khoản và bài tập.

## Lần theo mã khi nhấn lưu bài ở màn chi tiết

[exercise_detail_page.dart · toggleFavorite](../../../../mobile/lib/exercises/exercise_detail_page.dart#L60) → [exercise_repository.dart · favorite](../../../../mobile/lib/exercises/exercise_repository.dart#L77) → [POST /favorites](../../../../server/src/modules/favorites/favorites.routes.ts) → [FavoritesService.addFavorite](../../../../server/src/modules/favorites/favorites.service.ts#L8) → [FavoritesRepository.add](../../../../server/src/modules/favorites/favorites.repository.ts#L19)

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
