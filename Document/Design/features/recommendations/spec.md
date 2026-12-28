# Gợi ý lịch, đổi bài và điều chỉnh mức tập

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Lan có tạ đơn và chỉ rảnh 30 phút. FiFB dùng bộ luật có thể giải thích để tạo bản xem trước phù hợp với hồ sơ.

## Lần theo mã khi chấp nhận lịch sau khi xem trước

[recommendation_page.dart · decide](../../../../mobile/lib/workouts/recommendation_page.dart#L108) → [auth_repository.dart · authorized](../../../../mobile/lib/auth/auth_repository.dart#L83) → [POST /recommendations/:id/accept](../../../../server/src/modules/recommendations/recommendations.routes.ts) → [RecommendationsService.accept](../../../../server/src/modules/recommendations/recommendations.service.ts#L133) → [WorkoutPlansService.createInTransaction](../../../../server/src/modules/workoutPlans/workoutPlans.service.ts#L41)

decide lấy runId từ preview chứ không gửi lại một plan tự sửa. API lấy userId từ phiên và tìm đúng lần chạy của người đó. accept khóa bản ghi, xử lý lần bấm lặp, kiểm tra phiên bản và dữ liệu tính lại. Nếu hợp lệ, nó truyền cùng kết nối DB sang createInTransaction, sau đó gắn saved_plan_id và đánh dấu accepted. Khi thành công, trang đóng và trả quyết định cho màn gọi; khi đầu vào cũ, cần lấy preview mới.

```mermaid
sequenceDiagram
    autonumber
    participant UI as recommendation_page
    participant P0 as RecommendationsRoutes
    participant P1 as RecommendationsService
    participant P2 as WorkoutPlansService
    participant Store as PostgreSQL
    UI->>P0: POST /api/v1/recommendations/:id/accept → accept()
    P0->>P1: accept()
    P1->>P2: createInTransaction()
    P2->>Store: Ghi plan và các mục trong giao dịch của lần chấp nhận
    Store-->>P2: Kết quả
    P2->>P2: insertItems và getPlan
    P2-->>P1: Plan đã tạo
    P1->>Store: Đánh dấu accepted cùng saved_plan_id
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Flutter có màn xem lý do, nhận/bỏ gợi ý và các thao tác trong logger. Admin duyệt hoặc rút duyệt mẫu lịch ở màn Program templates trên Flutter. Web React hiện chưa có màn tương ứng cho bộ gợi ý này.

## Từ thao tác đến kết quả

1. Server đọc hồ sơ, bài hoạt động có phân loại và mẫu lịch đã duyệt theo số ngày. Các mẫu hiện nhắm tới 2, 3 hoặc 4 ngày. Thiếu hồ sơ hoặc mẫu phù hợp sẽ trả lý do.

2. Bộ luật loại bài thiếu dụng cụ, bài bị ghét hoặc vượt trình độ. Các bài còn lại được xếp theo mục tiêu, nhóm cơ ưu tiên, sở thích, độ khó đã phản hồi và lịch gần đây. Server chọn theo kiểu vận động của từng vị trí và ngân sách thời gian.

3. Bản xem trước được lưu thành một lần chạy kèm đầu vào, kết quả và phiên bản luật. Khi Lan chấp nhận, server kiểm tra lại dữ liệu rồi tạo plan. Chấp nhận lại lần chạy đã lưu sẽ trả về mã plan cũ.

4. Trong buổi đang tập, người dùng có thể xin phương án đổi bài hoặc gợi ý cho bài chưa ghi set. Sau buổi đã hoàn tất, có thể phản hồi bài thực sự đã ghi. Backend lưu phản hồi cho các lần gợi ý sau.

## Vì sao hai người có thể nhận hai lịch khác nhau?

Giả sử bài A và B cùng phù hợp với động tác cần tập và đều dùng dụng cụ Lan đang có. Bộ luật cộng 2 điểm khi hợp mục tiêu, 3 điểm khi trúng nhóm cơ ưu tiên và 4 điểm cho bài đã đánh dấu thích trong phản hồi gợi ý. Phản hồi quá khó trừ 3 điểm, tập gần đây trừ 1 điểm. Hai bài bằng điểm được xếp theo mã bài. Khi chọn cho một ngày, thuật toán còn chừa thời gian tối thiểu cho các vị trí sau. Vì thế bài điểm cao nhất vẫn có thể bị bỏ qua nếu khiến buổi vượt thời gian.

**Đổi bài giữa buổi.** Ví dụ máy tập đang bận, Lan chọn vị trí cần đổi và cho biết dụng cụ còn dùng được. Bài cũ phải xuất hiện đúng một lần và chưa có set đã ghi. Server trừ thời gian dành cho các bài còn lại, tìm một bài cùng nhóm thay thế hoặc cùng kiểu vận động, loại bài đã dùng trong buổi. Nếu lý do là quá khó thì bài thay phải có độ khó thấp hơn.

**Gợi ý buổi sau.** Server xem tối đa hai buổi đã hoàn thành trước đó của cùng người và cùng bài. Ví dụ, nếu mọi set buổi gần nhất đạt ít nhất 12 lần ở cùng mức 20 kg, người dùng đánh giá dễ, bộ luật có thể đề xuất 20,5 kg và mục tiêu 8 lần. Khi lịch sử chưa đủ để so sánh, app nhận lý do. Đây là quy tắc đang được lập trình trong FiFB.

## Ví dụ để tự đối chiếu

Hồ sơ lưu được 5 ngày/tuần nhưng có thể nhận yêu cầu chọn 2, 3 hoặc 4 khi xin gợi ý. Nếu đầu vào thay đổi giữa lúc xem và lúc lưu, cần lấy bản xem trước mới.
