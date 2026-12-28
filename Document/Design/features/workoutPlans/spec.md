# Soạn lịch tập và xem buổi hôm nay

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Plan là bản dự định. Ví dụ Lan xếp squat trước, row sau vào buổi thứ hai để biết hôm đó cần làm gì.

## Lần theo mã khi lưu một plan mới trên Flutter

[plan_editor.dart · save](../../../../mobile/lib/workouts/plan_editor.dart#L88) → [workout_repository.dart · save](../../../../mobile/lib/workouts/workout_repository.dart#L67) → [POST /workout-plans](../../../../server/src/modules/workoutPlans/workoutPlans.routes.ts) → [WorkoutPlansService.create](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L36) → [WorkoutPlansService.createInTransaction](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41) → [WorkoutPlansRepository.createPlan](../../../../server/src/modules/workoutPlans/workoutPlans.repository.ts#L10)

save của màn hình lấy thứ tự hiện tại của items và lịch tuần. save của repository chọn POST khi tạo, PATCH khi đã có ID. Trước khi giao dịch kết thúc, service kiểm tra mỗi ngày có thứ tự duy nhất, ngày lên lịch có bài và từng mã bài còn active. getPlan đọc đầu plan cùng các dòng bài để trả về. Nếu chèn một bài thất bại, phần đầu plan cũng được hoàn tác.

```mermaid
sequenceDiagram
    autonumber
    participant UI as plan_editor
    participant P0 as WorkoutPlansRoutes
    participant P1 as WorkoutPlansService
    participant P2 as WorkoutPlansRepository
    participant Store as PostgreSQL
    UI->>P0: POST /api/v1/workout-plans → create()
    P0->>P1: create()
    P1->>P1: createInTransaction()
    P1->>P2: createPlan()
    P2->>Store: Ghi đầu kế hoạch, sau đó service ghi từng vị trí bài tập
    Store-->>P2: Kết quả
    P2->>P2: insertItems rồi getPlan
    P2-->>P1: Plan gồm các dòng bài
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Flutter có trình sửa, danh sách và Home hiển thị lịch hôm nay. React có trang danh sách và trình sửa. API lấy chủ sở hữu từ phiên, kể cả khi người gọi có vai trò Trainer.

## Từ thao tác đến kết quả

1. Từ màn Workout, người dùng tạo plan, chọn bài đang hoạt động, thêm mục tiêu, xếp thứ tự và có thể gán lịch theo ngày trong tuần.

2. Server kiểm tra thứ tự không trùng trong cùng ngày, mỗi ngày đã lên lịch phải có bài. Plan và các dòng bài tập được ghi cùng nhau để tránh lưu nửa chừng.

3. Home hỏi lịch hôm nay theo ngày trong tuần. Plan đang dùng và khớp lịch sẽ có thể xuất hiện trong Today Workout. Bấm bắt đầu chuyển sang module buổi tập thực tế.

4. Người dùng có thể sửa, lưu trữ hoặc khôi phục plan. Thao tác DELETE ở API plan mang nghĩa lưu trữ.

## Ví dụ để tự đối chiếu

Plan chưa gắn lịch vẫn có thể lưu. Để thấy trên Home, hãy gán đúng ngày hiện tại và có ít nhất một bài cho ngày đó.
