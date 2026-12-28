# Tập trực tiếp, lưu set, phục hồi và thống kê

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Plan ghi mục tiêu 10 lần. Khi Lan thực sự làm được 8 lần với tạ 10 kg, kết quả thuộc một set trong buổi tập (session).

## Lần theo mã khi gửi lại một set sau khi mất kết nối

[live_workout_page.dart · sync](../../../../mobile/lib/workouts/live_workout_page.dart#L147) → [session_repository.dart · _flush](../../../../mobile/lib/workouts/session_repository.dart#L179) → [POST /workout-sessions/:id/logs](../../../../server/src/modules/workoutSessions/workoutSessions.routes.ts) → [WorkoutSessionsService.addLog](../../../../server/src/modules/workoutSessions/workoutSessions.service.ts#L74) → [WorkoutSessionsRepository.addLog](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L155)

record chuẩn bị dữ liệu set, mutate chuyển việc cho queue. Bản ghi chờ được lưu trên thiết bị trước khi gửi. Khi người dùng bấm Retry, sync gọi flush; _serial xếp các thao tác cùng instance lần lượt, _flush đọc lại yêu cầu với clientOperationId ban đầu. Nếu server đã ghi mà app mất phản hồi, repository nhận ra mã cũ và so payload. Sau khi nhận kết quả, app cập nhật cache và tiến tới yêu cầu kế; mở lại buổi đọc cả snapshot và log đã xác nhận.

```mermaid
sequenceDiagram
    autonumber
    participant UI as live_workout_page
    participant P0 as WorkoutSessionsRoutes
    participant P1 as WorkoutSessionsService
    participant P2 as WorkoutSessionsRepository
    participant Store as PostgreSQL
    UI->>P0: POST /api/v1/workout-sessions/:id/logs → addLog()
    P0->>P1: addLog()
    P1->>P2: addLog()
    P2->>Store: Khóa session rồi tìm log theo mã thao tác trước khi ghi
    Store-->>P2: Kết quả
    P2-->>P1: Log đã ghi hoặc log của lần gửi trước
    P1->>P1: invalidateStats theo userId
    P0-->>UI: Phản hồi HTTP
```

## Thiết kế hàng đợi khi kết quả lưu chưa rõ

| Điểm dừng | Trạng thái trước và sau khi chạy |
| --- | --- |
| [SessionRepository.queue](../../../../mobile/lib/workouts/session_repository.dart#L142) | Tạo đối tượng gồm method, suffix, body và tên nháp nếu có. Kiểm tra có thể thêm vào hàng đợi hiện tại, ghi hàng đợi bền vững, sau đó mới xóa nháp. Nếu app dừng giữa hai bước thì lần mở sau còn thông tin để hoàn tất bàn giao. |
| [SessionRepository._flush](../../../../mobile/lib/workouts/session_repository.dart#L179) | Chỉ xử lý yêu cầu đầu hàng. Hàm gọi authorized với method và body đã lưu. Khi server xác nhận, cache loại các dòng cùng ID hoặc mã thao tác rồi thêm log còn hiệu lực. Sau đó mới xóa yêu cầu đầu và lưu hàng đợi còn lại. |
| [WorkoutSessionsRepository.addLog](../../../../server/src/modules/workoutSessions/workoutSessions.repository.ts#L155) | FOR UPDATE khóa dòng buổi tập của đúng người. Nếu tìm thấy clientOperationId cũ, PostgreSQL so creation_request với JSONB nhận được. Cùng nội dung thì trả log cũ ngay, khác nội dung thì báo 409. Nhánh tìm log cũ nằm trước phép kiểm tra completed_at, vì vậy có thể xác nhận lại lần ghi trước đó kể cả khi buổi đã kết thúc. |
| [Nhánh lỗi và dismissRejected](../../../../mobile/lib/workouts/session_repository.dart) | Với 400, 404 hoặc 409, app ghi rejected cùng lý do rồi dừng. Lỗi mạng để yêu cầu ở trạng thái chưa biết kết quả. dismissRejected chỉ cho bỏ yêu cầu đầu đã xác định bị từ chối; những yêu cầu phía sau vẫn còn. |

## Người dùng gặp tính năng ở đâu?

Flutter có bộ đếm nghỉ, nháp, hàng đợi và mở lại buổi. React có trang lịch sử và trang chi tiết session. Các cơ chế lưu nháp và thử lại vừa mô tả thuộc Flutter.

## Từ thao tác đến kết quả

1. Trên Flutter, Lan chọn ngày trong plan rồi bắt đầu khi có mạng. Server tạo session cho tài khoản và lưu bản chụp nội dung kế hoạch. Lịch sử dùng mã session để mở lại buổi đó.

2. Trong màn tập, Lan nhập reps (số lần), mức tạ hoặc thông tin phù hợp với bài. Bản nháp trên máy có thể mở lại. Khi bấm lưu, app ghi yêu cầu xuống thiết bị trước khi gửi và giữ mã thử lại ổn định.

3. Với session đã có cache, Lan có thể thêm nhiều set mới khi offline. Khi có mạng lại, app gửi tuần tự. Server nhận ra lần gửi lặp bằng khóa thử lại. Set bị từ chối sẽ chặn hàng đợi để người dùng xem lý do. Sửa, xóa và hoàn tất chờ hàng đợi rỗng.

4. Khi mở lại, app lấy log của chính chủ và khôi phục trạng thái nghỉ từ mốc thời gian. Hoàn tất buổi ghi thời điểm kết thúc. Server tổng hợp các buổi đã xong để tính khối lượng và chuỗi ngày tập.

## Đọc một lần lưu bị gián đoạn

Ví dụ Lan nhấn lưu set thứ hai. Điện thoại đã gửi, server đã ghi, nhưng mạng mất trước khi app nhận phản hồi. App vẫn còn yêu cầu đang chờ cùng mã thao tác ban đầu. Khi thử lại, mã đó giúp backend trả kết quả của lần ghi trước. Nếu tự tạo mã mới cho mỗi lần thử, server có thể hiểu đây là một set khác. Khi so kết quả trên màn hình, cần đợi hàng đợi đồng bộ xong rồi mở lại từ lịch sử.

Đồng hồ nghỉ dùng thời điểm kết thúc nghỉ. Chẳng hạn đặt nghỉ đến 10 giờ 02, đưa app xuống nền lúc 10 giờ 01 rồi mở lại lúc 10 giờ 03 thì thời gian nghỉ đã hết. Chuỗi ngày tập được tính từ các ngày hoàn tất buổi; nhiều buổi cùng ngày chỉ đóng góp một ngày vào chuỗi.

## Ví dụ để tự đối chiếu

Nếu có hai set, mỗi set 8 lần × 10 kg, hai set đóng góp 160 kg vào tổng khối lượng khi buổi đã hoàn tất. Thử ngắt mạng, thêm hai set, nối lại và mở lịch sử để kiểm tra mỗi set xuất hiện đúng một lần.
