# Tài khoản và thông tin cá nhân

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Lan đổi số điện thoại. Đây là thông tin của tài khoản, còn dụng cụ và số buổi muốn tập thuộc hồ sơ tập luyện.

## Lần theo mã khi sửa thông tin cá nhân trên web

[ProfilePage.jsx · saveProfile](../../../../client/src/pages/user/ProfilePage.jsx#L61) → [userApi.js · updateProfile](../../../../client/src/api/userApi.js#L6) → [PATCH /users/me](../../../../server/src/modules/users/users.routes.ts) → [UsersService.updateOwnProfile](../../../../server/src/modules/users/users.service.ts#L17) → [UsersRepository.updateProfile](../../../../server/src/modules/users/users.repository.ts#L61)

saveProfile chuyển dữ liệu từ form sang payload API, trong đó số đo cần đổi từ chuỗi nhập thành số. requireAuth đặt danh tính lên request. Route chuyển id và các trường đã qua kiểm tra xuống service. Repository chạy UPDATE, service kiểm tra kết quả rồi gọi publicUser để lọc và đổi tên field. Đây là lý do UI dùng fullName trong khi cơ sở dữ liệu dùng full_name.

```mermaid
sequenceDiagram
    autonumber
    participant UI as ProfilePage
    participant P0 as UsersRoutes
    participant P1 as UsersService
    participant P2 as UsersRepository
    participant Store as PostgreSQL
    UI->>P0: PATCH /api/users/me → updateMe()
    P0->>P1: updateOwnProfile()
    P1->>P2: updateProfile()
    P2->>Store: Cập nhật app_users theo id tài khoản hiện hành
    Store-->>P2: Kết quả
    P2-->>P1: Row sau UPDATE
    P1->>P1: publicUser chọn trường được phép trả
    P0-->>UI: Phản hồi HTTP
```

## Người dùng gặp tính năng ở đâu?

React có form sửa thông tin tài khoản. Flutter hiển thị thông tin và đăng xuất ở Profile, đường dẫn sửa hồ sơ tập luyện mở một tính năng khác.

## Từ thao tác đến kết quả

1. Khi mở Profile, ứng dụng lấy thông tin của người đang đăng nhập. Từ khóa me trong đường dẫn nghĩa là chính chủ phiên hiện tại.

2. Trên web, Lan sửa trường cho phép như tên, điện thoại, chiều cao hoặc cân nặng rồi lưu. Backend kiểm tra dữ liệu, cập nhật app_users và trả về thông tin được phép hiển thị.

3. Admin có thể lọc tài khoản, xem chi tiết và thay trạng thái. Backend ghi người thực hiện vào nhật ký và tạo thông báo cho tài khoản chịu tác động.

## Ví dụ để tự đối chiếu

Thử sửa tên trên web rồi đọc lại thông tin tài khoản. Một email đăng nhập có thể có hồ sơ tài khoản ngay cả khi chưa khai báo lịch tập.
