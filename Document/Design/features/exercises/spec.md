# Thư viện bài tập và duyệt bài

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Lan tìm một bài để tập chân. Trainer cũng có thể đề xuất bài mới để Admin kiểm duyệt trước khi vào thư viện.

## Lần theo mã khi tìm bài từ Explore

[exercise_library.dart · load](../../../../mobile/lib/exercises/exercise_library.dart#L56) → [exercise_repository.dart · list](../../../../mobile/lib/exercises/exercise_repository.dart#L43) → [GET /exercises](../../../../server/src/modules/exercises/exercises.routes.ts) → [ExercisesService.listExercises](../../../../server/src/modules/exercises/exercises.service.ts#L31) → [ExercisesRepository.list](../../../../server/src/modules/exercises/exercises.repository.ts#L66)

load chuyển từ khóa, bộ lọc và số trang vào ExerciseRepository.list. Repository Dart ghép query và giải mã data.items thành đối tượng bài. Ở server, list nhận cờ admin mặc định false; từ khóa thành điều kiện ILIKE, mỗi bộ lọc phân loại thành EXISTS để kiểm tra quan hệ ngay trong SQL. Kết quả được đưa qua camelExercise rồi paginate. Khi người dùng đổi tìm kiếm liên tiếp, màn hình kiểm tra yêu cầu nào còn là lần tải hiện tại trước khi đưa kết quả lên màn.

```mermaid
sequenceDiagram
    autonumber
    participant UI as exercise_library
    participant P0 as ExercisesRoutes
    participant P1 as ExercisesService
    participant P2 as ExercisesRepository
    participant Store as PostgreSQL
    UI->>P0: GET /api/v1/exercises → list()
    P0->>P1: listExercises()
    P1->>P2: list()
    P2->>Store: Đếm và lấy trang bài active cùng phân loại
    Store-->>P2: Kết quả
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

User dùng Explore trên Flutter, người xem web dùng thư viện React. Màn gửi bài của Trainer nằm trên web. Admin duyệt bài được trên cả Flutter và web.

## Từ thao tác đến kết quả

1. Người xem nhập từ khóa hoặc chọn bộ lọc. Server tìm trong danh sách bài hoạt động, lấy tên, hướng dẫn, media và các liên kết phân loại, rồi chia kết quả thành từng trang.

2. Mở một kết quả sẽ lấy chi tiết theo mã bài. Flutter hiển thị hướng dẫn và có trạng thái thay thế khi media thiếu hoặc tải lỗi.

3. Trainer gửi bài trên web, bài ở trạng thái pending. Admin duyệt thành active hoặc từ chối thành rejected. Backend ghi nhận quyết định và thông báo cho người nộp khi phù hợp. Admin còn có thể chỉnh sửa hoặc ngừng hiển thị bài.

## Ví dụ để tự đối chiếu

Một bài vừa gửi có thể nằm trong hàng duyệt nhưng chưa xuất hiện trong kết quả Explore. Thử cùng một tên bài trước và sau khi duyệt.
