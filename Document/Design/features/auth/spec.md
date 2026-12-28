# Đăng ký, đăng nhập và khôi phục phiên

**Đặc tả** · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Lan tải FiFB lần đầu. App cần biết cô là ai để lần sau mở đúng lịch tập của cô.

## Lần theo mã khi đăng nhập bằng email trên iPhone

[auth_page.dart · submit](../../../../mobile/lib/auth/auth_page.dart#L82) → [auth_controller.dart · login](../../../../mobile/lib/auth/auth_controller.dart#L46) → [auth_repository.dart · login](../../../../mobile/lib/auth/auth_repository.dart#L52) → [POST /auth/mobile/login](../../../../server/src/modules/auth/auth.routes.ts) → [AuthService.login](../../../../server/src/modules/auth/auth.service.ts#L126) → [UsersRepository.findByEmail](../../../../server/src/modules/users/users.repository.ts#L37)

submit đọc email.text và password.text sau khi form hợp lệ. AuthController.login chạy qua run để quản lý busy, lỗi và thông báo giao diện. AuthRepository.login bỏ khoảng trắng đầu cuối email, gửi JSON qua ApiClient.send. Khi backend đã cấp cặp token, _saveTokens giữ access token trong bộ nhớ và ghi refresh token vào kho an toàn của thiết bị. currentUser gọi GET /auth/me, lấy vai trò rồi AuthController cập nhật user để router chọn màn. Trên trình duyệt, nhánh login của route Express ghi cookie HTTP-only, nên phần lưu refresh token khác với native.

```mermaid
sequenceDiagram
    autonumber
    participant UI as auth_page
    participant P0 as MobileAuthRoutes
    participant P1 as AuthService
    participant P2 as UsersRepository
    participant Store as PostgreSQL
    UI->>P0: POST /api/v1/auth/mobile/login → login()
    P0->>P1: login()
    P1->>P2: findByEmail()
    P2->>Store: Đọc tài khoản theo email để lấy bản băm mật khẩu
    Store-->>P2: Kết quả
    P1->>P1: bcrypt.compare rồi kiểm tra trạng thái và email
    P1->>P1: createTokenPair, lưu phiên và ký access token
    P1-->>P0: accessToken, refreshToken, expiresAt
    P0-->>UI: Phản hồi HTTP
```

## Từ ký tự trong ô Email đến lúc nhận OTP

1. **Trạng thái trên màn hình.** Trong `auth_page.dart`, `field('Email', email, ...)` nối ô nhập với một `TextEditingController`. Khi gõ, giá trị mới nằm ở `email.text`. Nút gửi có `onPressed: widget.auth.busy ? null : submit`. Vì vậy sửa một ký tự chưa tạo request. `submit()` dừng nếu form không hợp lệ hoặc đang gửi. Với chế độ đăng ký, nó gọi `repo.register(name.text, email.text, phone.text, password.text)` bên trong `widget.auth.run`. [Form và submit](../../../../mobile/lib/auth/auth_page.dart#L82) · [Trạng thái busy và lỗi](../../../../mobile/lib/auth/auth_controller.dart#L29)
2. **Biên giới điện thoại–server.** `AuthRepository.register` bỏ khoảng trắng ở tên, email, số điện thoại và đặt `role: 'user'`. Nó giữ nguyên mật khẩu người dùng nhập. `ApiClient.send` ghép base URL với `/auth/register`, mã hóa map thành JSON, đặt Content-Type và chờ phản hồi. Endpoint đăng ký dùng chung; ba endpoint riêng cho native là login, refresh và logout. [Payload Dart](../../../../mobile/lib/auth/auth_repository.dart#L128) · [Mã hóa request và giải mã response](../../../../mobile/lib/core/api_client.dart#L19)
3. **Kiểm tra ngay cửa vào.** [Route đăng ký](../../../../server/src/modules/auth/auth.routes.ts) gọi `registerSchema.parse(req.body)`. Mật khẩu 7 ký tự không đạt mức tối thiểu 8. Middleware xử lý lỗi trả 400 trước khi service được gọi. [Validator](../../../../server/src/modules/auth/auth.validation.ts)
4. **Những dữ liệu có chủ sở hữu khác nhau.** Trong `AuthService.register`, email được chuẩn hóa lần nữa vì backend còn phục vụ web. `UsersRepository.findByEmail` kiểm tra trùng; nếu có dòng, service dừng với 409. Nếu chưa có, bcrypt tạo password hash, `createUser` lưu tài khoản ở PostgreSQL với trạng thái pending_verification. Service tạo OTP sáu chữ số và giao bản băm gắn với email cho `AuthRepository.createVerificationToken`. AuthRepository dùng Redis có thời hạn hoặc Map local theo cấu hình. Callback nhận cùng một SQL client, nhưng giao dịch PostgreSQL chỉ hoàn tác các lệnh chạy trên kết nối SQL đó. [Service đăng ký](../../../../server/src/modules/auth/auth.service.ts) · [Kho phiên và OTP](../../../../server/src/modules/auth/auth.repository.ts) · [Giao dịch SQL](../../../../server/src/db/pool.ts)
5. **Điểm gửi thư và nhánh lỗi.** Service chờ `sendEmail` ngay trong callback, trước khi giao dịch commit. Nếu Resend báo lỗi, giao dịch bị hủy, tài khoản không được lưu và API trả 503 để người dùng thử lại. Nếu thành công, giao dịch commit rồi route gọi `publicUser` để loại trường nội bộ. Trên Flutter, `submit` chỉ chuyển sang `/verify-email?email=...` sau khi thao tác trả thành công và widget vẫn còn trên màn hình. [Gửi và ghi kết quả thư](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts) · [Lọc dữ liệu trả cho màn hình](../../../../server/src/modules/users/users.presenter.ts) · [Nhánh điều hướng sau khi gửi](../../../../mobile/lib/auth/auth_page.dart#L104)

```mermaid
sequenceDiagram
    actor Person as Người đăng ký
    participant UI as AuthPage
    participant API as AuthRepository Dart và ApiClient
    participant C as authRoutes
    participant S as AuthService
    participant PG as PostgreSQL
    participant OTP as AuthRepository phía server
    participant Mail as EmailDeliveriesRepository
    Person->>UI: Nhập email, bấm Đăng ký
    UI->>API: submit → register
    API->>C: POST /api/v1/auth/register
    C->>S: register sau khi registerSchema hợp lệ
    S->>PG: findByEmail
    alt Email đã tồn tại
        S-->>C: Lỗi 409
        C-->>API: API báo xung đột
        API-->>UI: AuthController.run giữ lỗi để hiển thị
    else Email mới
        S->>PG: createUser với passwordHash
        S->>OTP: createVerificationToken với hash và hạn dùng
        S->>Mail: sendEmail
        alt Gửi thành công
            S->>PG: COMMIT
            S-->>C: user
            C-->>API: data.user đã qua publicUser
            API-->>UI: submit mở màn xác minh
        else Nhà cung cấp báo lỗi
            Mail-->>S: Lỗi gửi thư
            S->>PG: ROLLBACK, không lưu tài khoản
            S-->>C: Lỗi 503
            C-->>API: API báo tạm thời không gửi được email
            API-->>UI: Hiện lỗi, giữ form để thử lại
        end
    end
```

## Người dùng gặp tính năng ở đâu?

Flutter có màn đăng ký, xác minh, đăng nhập và đặt lại mật khẩu cho luồng mobile. User và Admin có khu riêng, Trainer được hướng về web. Trình duyệt dùng cookie HTTP-only để làm mới phiên. Flutter Web cũng đi theo luồng cookie.

## Từ thao tác đến kết quả

1. Lan nhập email, điện thoại và mật khẩu. Server chuẩn hóa email, kiểm tra trùng, băm mật khẩu và tạo tài khoản chờ xác minh. Flutter đăng ký vai trò User.

2. Server lưu dấu kiểm tra mã có thời hạn rồi gửi mã OTP sáu số qua email. Lan nhập đúng email và mã để xác minh. Thư được gửi trước khi lưu hẳn tài khoản, nên gửi lỗi thì không có tài khoản nào được tạo và Lan có thể đăng ký lại.

3. Khi đăng nhập thành công trên điện thoại, access token được giữ trong bộ nhớ và đi kèm yêu cầu API. Refresh token được lưu an toàn trên thiết bị (Keychain trên iOS). Khi cần, app dùng refresh token để đổi lấy bộ token mới.

4. Khi mở lại app, Flutter thử khôi phục phiên và lấy vai trò. Nếu mạng lỗi, người dùng có thể thử lại. Logout yêu cầu server thu hồi phiên. Quên mật khẩu thì yêu cầu mã qua email, rồi gửi email, mã OTP 6 số và mật khẩu mới.

## Ví dụ để tự đối chiếu

Nhập email đã đăng ký sẽ bị từ chối. Thử đăng nhập thành công, đóng hẳn app rồi mở lại để phân biệt khôi phục phiên với đăng nhập mới.
