# Khai báo hồ sơ tập luyện

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Lan mới tập, có tạ đơn và muốn tập ba buổi mỗi tuần. Bộ gợi ý cần biết các lựa chọn này trước khi chọn lịch.

## Lần theo mã khi hoàn tất form hồ sơ tập

[training_profile_page.dart · save](../../../../mobile/lib/training/training_profile_page.dart#L118) → [auth_repository.dart · authorized](../../../../mobile/lib/auth/auth_repository.dart#L83) → [PUT /users/me/training-profile](../../../../server/src/modules/trainingProfiles/trainingProfiles.routes.ts) → [TrainingProfilesService.save](../../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L21)

save gom các lựa chọn hiện tại thành một đối tượng. authorized gắn access token, Zod kiểm tra toàn bộ form. Khóa FOR UPDATE trên tài khoản cũng xử lý được lần lưu đầu tiên khi chưa có dòng hồ sơ để khóa. Service đối chiếu số ID hợp lệ trước khi thay các liên kết rồi gọi get(userId, client) bằng chính kết nối đang ghi. Kết quả phản ánh trọn lần lưu; lỗi kiểm tra làm giao dịch dừng trước khi có hồ sơ nửa cũ nửa mới.

```mermaid
sequenceDiagram
    autonumber
    participant UI as training_profile_page
    participant P0 as TrainingProfilesRoutes
    participant P1 as TrainingProfilesService
    participant Store as PostgreSQL
    UI->>P0: PUT /api/v1/users/me/training-profile → save()
    P0->>P1: save()
    P1->>Store: Khóa app_users rồi ghi hồ sơ và thay các nhóm liên kết
    Store-->>P1: Kết quả
    P0->>P0: Đóng gói profile từ service
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

Flutter có form nhiều bước và cho chỉnh lại. Profile của web React có một số trường mục tiêu cá nhân, nhưng không có form tương đương toàn bộ onboarding này.

## Từ thao tác đến kết quả

1. User mở Home hoặc Profile trên Flutter rồi đi qua form onboarding. App lấy lựa chọn dụng cụ, cơ và bài từ danh mục của server.

2. Lan chọn mục tiêu, kinh nghiệm, nơi tập, số ngày, số phút, dụng cụ, nhóm cơ ưu tiên, bài không thích và ghi chú hạn chế. App gửi cả hồ sơ qua PUT.

3. Server nhận diện chủ hồ sơ qua phiên đăng nhập, kiểm tra ID lựa chọn và lưu các thay đổi trong một giao dịch. Mở lại form sẽ đọc dữ liệu đã lưu. Bộ gợi ý dùng hồ sơ làm đầu vào.

## Ví dụ để tự đối chiếu

Mức hợp lệ là 1–7 ngày và 15–180 phút mỗi buổi. Chọn số ngày hợp lệ khi lưu chưa chắc có mẫu lịch tương ứng trong bộ gợi ý.
