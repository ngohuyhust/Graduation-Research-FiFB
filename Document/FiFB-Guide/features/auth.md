# Đăng ký, đăng nhập và khôi phục phiên

Lan tải FiFB lần đầu. App cần biết cô là ai để lần sau mở đúng lịch tập của cô.

## Lần theo mã khi đăng nhập bằng email trên iPhone

[auth_page.dart · submit](../../../mobile/lib/auth/auth_page.dart#L84) → [auth_controller.dart · login](../../../mobile/lib/auth/auth_controller.dart#L46) → [auth_repository.dart · login](../../../mobile/lib/auth/auth_repository.dart#L52) → [MobileAuthController.login](../../../server/src/modules/auth/mobile-auth.controller.ts#L14) → [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L126) → [UsersRepository.findByEmail](../../../server/src/modules/users/users.repository.ts#L43)

submit đọc email.text và password.text sau khi form hợp lệ. AuthController.login chạy qua run để quản lý busy, lỗi và thông báo giao diện. AuthRepository.login bỏ khoảng trắng đầu cuối email, gửi JSON qua ApiClient.send. Khi backend đã cấp cặp token, _saveTokens giữ access token trong bộ nhớ và ghi refresh token vào kho an toàn của thiết bị. currentUser gọi GET /auth/me, lấy vai trò rồi AuthController cập nhật user để router chọn màn. Trên trình duyệt, nhánh login của AuthController phía Nest ghi cookie HTTP-only, nên phần lưu refresh token khác với native.

```mermaid
sequenceDiagram
    autonumber
    participant UI as auth_page
    participant P0 as MobileAuthController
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

1. **Trạng thái trên màn hình.** Trong `auth_page.dart`, `field('Email', email, ...)` nối ô nhập với một `TextEditingController`. Khi gõ, giá trị mới nằm ở `email.text`. Nút gửi có `onPressed: widget.auth.busy ? null : submit`. Vì vậy sửa một ký tự chưa tạo request. `submit()` dừng nếu form không hợp lệ hoặc đang gửi. Với chế độ đăng ký, nó gọi `repo.register(name.text, email.text, phone.text, password.text)` bên trong `widget.auth.run`. [Form và submit](../../../mobile/lib/auth/auth_page.dart#L84) · [Trạng thái busy và lỗi](../../../mobile/lib/auth/auth_controller.dart#L29)
2. **Biên giới điện thoại–server.** `AuthRepository.register` bỏ khoảng trắng ở tên, email, số điện thoại và đặt `role: 'user'`. Nó giữ nguyên mật khẩu người dùng nhập. `ApiClient.send` ghép base URL với `/auth/register`, mã hóa map thành JSON, đặt Content-Type và chờ phản hồi. Endpoint đăng ký dùng chung; ba endpoint riêng cho native là login, refresh và logout. [Payload Dart](../../../mobile/lib/auth/auth_repository.dart#L128) · [Mã hóa request và giải mã response](../../../mobile/lib/core/api_client.dart#L19)
3. **Kiểm tra ngay cửa vào.** `AuthController.register` khai báo `@Body(new ZodValidationPipe(registerSchema))`. Nest gọi `transform` trước khi chạy thân controller. Chẳng hạn mật khẩu 7 ký tự không đạt mức tối thiểu 8; pipe ném lỗi 400 và service chưa nhận request. Nếu hợp lệ, controller gọi `this.service.register(body)`. [Validator](../../../server/src/modules/auth/auth.validation.ts#L8) · [Pipe](../../../server/src/common/zod-validation.pipe.ts#L12) · [Controller](../../../server/src/modules/auth/auth.controller.ts#L36)
4. **Những dữ liệu có chủ sở hữu khác nhau.** Trong `AuthService.register`, email được chuẩn hóa lần nữa vì backend còn phục vụ web. `UsersRepository.findByEmail` kiểm tra trùng; nếu có dòng, service dừng với 409. Nếu chưa có, bcrypt tạo password hash, `createUser` lưu tài khoản ở PostgreSQL với trạng thái pending_verification. Service tạo OTP sáu chữ số và giao bản băm gắn với email cho `AuthRepository.createVerificationToken`. AuthRepository dùng Redis có thời hạn hoặc Map local theo cấu hình. Callback nhận cùng một SQL client, nhưng giao dịch PostgreSQL chỉ hoàn tác các lệnh chạy trên kết nối SQL đó. [Service đăng ký](../../../server/src/modules/auth/auth.service.ts#L86) · [Kho phiên và OTP](../../../server/src/modules/auth/auth.repository.ts) · [Giao dịch SQL](../../../server/src/db/pool.ts)
5. **Điểm gửi thư và nhánh lỗi.** Callback giao dịch trả `user` và `verificationEmail`. Sau khi giao dịch hoàn tất, service mới chờ `sendEmail`. Nếu SendGrid báo lỗi ở đây, API có thể báo đăng ký thất bại dù tài khoản đã tồn tại. Nếu thành công, controller gọi `publicUser` để loại trường nội bộ. Trên Flutter, `submit` chỉ chuyển sang `/verify-email?email=...` sau khi thao tác trả thành công và widget vẫn còn trên màn hình. [Gửi và ghi kết quả thư](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts) · [Lọc dữ liệu trả cho màn hình](../../../server/src/modules/users/users.presenter.ts) · [Nhánh điều hướng sau khi gửi](../../../mobile/lib/auth/auth_page.dart#L104)

```mermaid
sequenceDiagram
    actor Person as Người đăng ký
    participant UI as AuthPage
    participant API as AuthRepository Dart và ApiClient
    participant C as AuthController NestJS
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
        S->>PG: Kết thúc giao dịch SQL
        S->>Mail: sendEmail
        alt Gửi thành công
            S-->>C: user
            C-->>API: data.user đã qua publicUser
            API-->>UI: submit mở màn xác minh
        else Nhà cung cấp báo lỗi
            Mail-->>S: Lỗi gửi thư
            Note over S,PG: Dòng tài khoản đã được ghi trước bước này
        end
    end
```

## Người dùng gặp tính năng ở đâu?

Flutter có màn đăng ký, xác minh, đăng nhập và đặt lại mật khẩu cho luồng mobile. User và Admin có khu riêng, Trainer được hướng về web. Trình duyệt dùng cookie HTTP-only để làm mới phiên. Flutter Web cũng đi theo luồng cookie.

## Từ thao tác đến kết quả

1. Lan nhập email, điện thoại và mật khẩu. Server chuẩn hóa email, kiểm tra trùng, băm mật khẩu và tạo tài khoản chờ xác minh. Flutter đăng ký vai trò User.

2. Server lưu dấu kiểm tra mã có thời hạn rồi gửi mã OTP sáu số qua email. Lan nhập đúng email và mã để xác minh. Việc gửi thư xảy ra sau khi tài khoản đã được ghi, nên lỗi gửi thư có thể đi cùng một tài khoản đã tồn tại.

3. Khi đăng nhập thành công trên điện thoại, access token được giữ trong bộ nhớ và đi kèm yêu cầu API. Refresh token được lưu an toàn trên thiết bị (Keychain trên iOS). Khi cần, app dùng refresh token để đổi lấy bộ token mới.

4. Khi mở lại app, Flutter thử khôi phục phiên và lấy vai trò. Nếu mạng lỗi, người dùng có thể thử lại. Logout yêu cầu server thu hồi phiên. Quên mật khẩu dùng luồng yêu cầu thư rồi gửi token cùng mật khẩu mới.

## Ví dụ để tự đối chiếu

Nhập email đã đăng ký sẽ bị từ chối. Thử đăng nhập thành công, đóng hẳn app rồi mở lại để phân biệt khôi phục phiên với đăng nhập mới.

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Các đường dẫn `/auth/mobile/…` dùng riêng `/api/v1`. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`
- `POST /auth/verify-email`
- `POST /auth/request-password-reset`
- `POST /auth/reset-password`
- `POST /auth/change-password`
- `POST /auth/mobile/login`
- `POST /auth/mobile/refresh`
- `POST /auth/mobile/logout`

[auth_repository.dart](../../../mobile/lib/auth/auth_repository.dart) · [auth](../../../client/src/pages/auth) · [auth.controller.ts](../../../server/src/modules/auth/auth.controller.ts) · [mobile-auth.controller.ts](../../../server/src/modules/auth/mobile-auth.controller.ts) · [auth.service.ts](../../../server/src/modules/auth/auth.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [auth-tokens.module.ts](../../../server/src/modules/auth/auth-tokens.module.ts)

**AuthTokensModule**. Nest khởi tạo `JwtService`. Cho module khác dùng `JwtService`.

### [auth.module.ts](../../../server/src/modules/auth/auth.module.ts)

**AuthModule**. Dùng module `DatabaseModule`, `AuthTokensModule`, `EmailDeliveriesModule`, `HttpModule`, `UsersPersistenceModule`. Nhận request qua `AuthController`, `MobileAuthController`. Nest khởi tạo `AuthService`, `AuthRepository`. Cho module khác dùng `AuthService`, `AuthRepository`.

- [AuthModule.configure(consumer)](../../../server/src/modules/auth/auth.module.ts#L21) — Gắn middleware giới hạn tần suất vào các route auth được liệt kê, gồm các phiên bản đường dẫn tương ứng.

### [auth.controller.ts](../../../server/src/modules/auth/auth.controller.ts)

- [meta(req)](../../../server/src/modules/auth/auth.controller.ts#L28) — Đọc IP và user-agent từ request để gắn với lần cấp phiên. Được gọi từ [AuthController.login](../../../server/src/modules/auth/auth.controller.ts#L46), [AuthController.refresh](../../../server/src/modules/auth/auth.controller.ts#L62).

**AuthController** · `@Controller("auth")`

- [AuthController.constructor(service)](../../../server/src/modules/auth/auth.controller.ts#L34) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [AuthController.register(body)](../../../server/src/modules/auth/auth.controller.ts#L36) — Nest ánh xạ `@Post("register")` tới phương thức này. Dữ liệu đi qua `registerSchema`. Lọc thông tin trả về bằng publicUser. Đặt kết quả trong phản hồi thành công của API. Gọi [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L86), [publicUser](../../../server/src/modules/users/users.presenter.ts#L2).

- [AuthController.login(body, req, res)](../../../server/src/modules/auth/auth.controller.ts#L46) — Nest ánh xạ `@Post("login")` tới phương thức này. Dữ liệu đi qua `loginSchema`. Gửi refresh token qua cookie của trình duyệt. Đặt kết quả trong phản hồi thành công của API. Gọi [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L126), [meta](../../../server/src/modules/auth/auth.controller.ts#L28), [setRefreshTokenCookie](../../../server/src/modules/auth/refreshCookie.ts#L45).

- [AuthController.refresh(req, res)](../../../server/src/modules/auth/auth.controller.ts#L62) — Nest ánh xạ `@Post("refresh")` tới phương thức này. Gửi refresh token qua cookie của trình duyệt. Đặt kết quả trong phản hồi thành công của API. Gọi [getRefreshTokenCookie](../../../server/src/modules/auth/refreshCookie.ts#L41), [AuthService.refresh](../../../server/src/modules/auth/auth.service.ts#L165), [meta](../../../server/src/modules/auth/auth.controller.ts#L28), [setRefreshTokenCookie](../../../server/src/modules/auth/refreshCookie.ts#L45).

- [AuthController.logout(req, res)](../../../server/src/modules/auth/auth.controller.ts#L76) — Nest ánh xạ `@Post("logout")` tới phương thức này. Trả HTTP 204 với phần thân rỗng. Gọi [getRefreshTokenCookie](../../../server/src/modules/auth/refreshCookie.ts#L41), [AuthService.logout](../../../server/src/modules/auth/auth.service.ts#L177), [clearRefreshTokenCookie](../../../server/src/modules/auth/refreshCookie.ts#L49).

- [AuthController.me(req)](../../../server/src/modules/auth/auth.controller.ts#L84) — Nest ánh xạ `@Get("me")` tới phương thức này. Lọc thông tin trả về bằng publicUser. Đặt kết quả trong phản hồi thành công của API. Gọi [publicUser](../../../server/src/modules/users/users.presenter.ts#L2).

- [AuthController.verifyEmail(body)](../../../server/src/modules/auth/auth.controller.ts#L90) — Nest ánh xạ `@Post("verify-email")` tới phương thức này. Dữ liệu đi qua `verifyEmailSchema`. Lọc thông tin trả về bằng publicUser. Đặt kết quả trong phản hồi thành công của API. Gọi [AuthService.verifyEmail](../../../server/src/modules/auth/auth.service.ts#L183), [publicUser](../../../server/src/modules/users/users.presenter.ts#L2).

- [AuthController.requestPasswordReset(body)](../../../server/src/modules/auth/auth.controller.ts#L97) — Nest ánh xạ `@Post("request-password-reset")` tới phương thức này. Dữ liệu đi qua `requestPasswordResetSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [AuthService.requestPasswordReset](../../../server/src/modules/auth/auth.service.ts#L193).

- [AuthController.resetPassword(body)](../../../server/src/modules/auth/auth.controller.ts#L106) — Nest ánh xạ `@Post("reset-password")` tới phương thức này. Dữ liệu đi qua `resetPasswordSchema`. Trả HTTP 204 với phần thân rỗng. Gọi [AuthService.resetPassword](../../../server/src/modules/auth/auth.service.ts#L216).

- [AuthController.changePassword(req, body)](../../../server/src/modules/auth/auth.controller.ts#L112) — Nest ánh xạ `@Post("change-password")` tới phương thức này. Dữ liệu đi qua `changePasswordSchema`. Dùng ID trong phiên làm chủ thao tác. Trả HTTP 204 với phần thân rỗng. Gọi [AuthService.changePassword](../../../server/src/modules/auth/auth.service.ts#L226).

### [mobile-auth.controller.ts](../../../server/src/modules/auth/mobile-auth.controller.ts)

**MobileAuthController** · `@Controller({ path: "auth/mobile", version: "1" })`

- [MobileAuthController.constructor(service)](../../../server/src/modules/auth/mobile-auth.controller.ts#L12) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [MobileAuthController.login(body, req)](../../../server/src/modules/auth/mobile-auth.controller.ts#L14) — Nest ánh xạ `@Post("login")` tới phương thức này. Dữ liệu đi qua `loginSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L126).

- [MobileAuthController.refresh(body, req)](../../../server/src/modules/auth/mobile-auth.controller.ts#L22) — Nest ánh xạ `@Post("refresh")` tới phương thức này. Dữ liệu đi qua `mobileRefreshSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [AuthService.refresh](../../../server/src/modules/auth/auth.service.ts#L165).

- [MobileAuthController.logout(body)](../../../server/src/modules/auth/mobile-auth.controller.ts#L33) — Nest ánh xạ `@Post("logout")` tới phương thức này. Dữ liệu đi qua `mobileRefreshSchema`. Trả HTTP 204 với phần thân rỗng. Gọi [AuthService.logout](../../../server/src/modules/auth/auth.service.ts#L177).

### [auth.service.ts](../../../server/src/modules/auth/auth.service.ts)

- [sanitizeEmail(email)](../../../server/src/modules/auth/auth.service.ts#L19) — Chuẩn hóa email trước khi tra cứu để khác biệt chữ hoa/thường và khoảng trắng không làm sai kết quả. Được gọi từ [hashEmailOtp](../../../server/src/modules/auth/auth.service.ts#L50), [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L86), [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L126), [AuthService.requestPasswordReset](../../../server/src/modules/auth/auth.service.ts#L193).

- [maskEmail(email)](../../../server/src/modules/auth/auth.service.ts#L23) — Che một phần email trước khi đưa vào log chẩn đoán. Được gọi từ [loginDebugContext](../../../server/src/modules/auth/auth.service.ts#L31), [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L126).

- [loginDebugContext(email, user, passwordMatches)](../../../server/src/modules/auth/auth.service.ts#L31) — Tập hợp thông tin chẩn đoán cho một lần đăng nhập. Gọi [maskEmail](../../../server/src/modules/auth/auth.service.ts#L23). Được gọi từ [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L126).

- [logLoginDebug(reason, context)](../../../server/src/modules/auth/auth.service.ts#L41) — Ghi nguyên nhân trong chế độ debug theo cấu hình. Được gọi từ [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L126).

- [createEmailOtp()](../../../server/src/modules/auth/auth.service.ts#L46) — Sinh mã số ngẫu nhiên cho bước xác minh qua email. Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L86).

- [hashEmailOtp(email, otp)](../../../server/src/modules/auth/auth.service.ts#L50) — Băm tổ hợp email và OTP để kiểm tra mã đúng với tài khoản. Gọi [sanitizeEmail](../../../server/src/modules/auth/auth.service.ts#L19). Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L86), [AuthService.verifyEmail](../../../server/src/modules/auth/auth.service.ts#L183).

- [hashPassword(password)](../../../server/src/modules/auth/auth.service.ts#L54) — Dùng bcrypt tạo bản băm mật khẩu với chi phí cấu hình. Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L86), [AuthService.resetPassword](../../../server/src/modules/auth/auth.service.ts#L216), [AuthService.changePassword](../../../server/src/modules/auth/auth.service.ts#L226).

- [AuthService.constructor(db, jwt, emailDeliveries, authRepository, userRepository)](../../../server/src/modules/auth/auth.service.ts#L60) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`, `jwt`, `emailDeliveries`, `authRepository`, `userRepository`.

- [AuthService.createTokenPair(client, user, reqMeta)](../../../server/src/modules/auth/auth.service.ts#L68) — Tạo refresh token ngẫu nhiên, lưu bản băm và thông tin phiên, ký access token và trả cả cặp cùng thời điểm hết hạn. Gọi [AuthRepository.createSession](../../../server/src/modules/auth/auth.repository.ts#L53), [JwtService.signAccessToken](../../../server/src/modules/auth/jwt.service.ts#L14). Được gọi từ [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L126), [AuthService.refresh](../../../server/src/modules/auth/auth.service.ts#L165).

- [AuthService.register(payload)](../../../server/src/modules/auth/auth.service.ts#L86) — Trong giao dịch, kiểm tra email trùng, ghi người dùng chờ xác minh và lập OTP. Gửi thư sau giao dịch, vì vậy lỗi nhà cung cấp thư không đảo ngược bước tạo người. Gọi [sanitizeEmail](../../../server/src/modules/auth/auth.service.ts#L19), [UsersRepository.findByEmail](../../../server/src/modules/users/users.repository.ts#L43), [UsersRepository.createUser](../../../server/src/modules/users/users.repository.ts#L18), [hashPassword](../../../server/src/modules/auth/auth.service.ts#L54), [createEmailOtp](../../../server/src/modules/auth/auth.service.ts#L46), [AuthRepository.createVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L118), [hashEmailOtp](../../../server/src/modules/auth/auth.service.ts#L50), [EmailDeliveriesRepository.sendEmail](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L53). Được gọi từ [AuthController.register](../../../server/src/modules/auth/auth.controller.ts#L36).

- [AuthService.login(payload, reqMeta)](../../../server/src/modules/auth/auth.service.ts#L126) — So mật khẩu bằng bcrypt, kiểm tra active và email đã xác minh. Cập nhật lần đăng nhập cuối rồi cấp cặp token; sai thông tin trả 401. Gọi [sanitizeEmail](../../../server/src/modules/auth/auth.service.ts#L19), [UsersRepository.findByEmail](../../../server/src/modules/users/users.repository.ts#L43), [logLoginDebug](../../../server/src/modules/auth/auth.service.ts#L41), [loginDebugContext](../../../server/src/modules/auth/auth.service.ts#L31), [UsersRepository.touchLastLogin](../../../server/src/modules/users/users.repository.ts#L113), [AuthService.createTokenPair](../../../server/src/modules/auth/auth.service.ts#L68), [maskEmail](../../../server/src/modules/auth/auth.service.ts#L23). Được gọi từ [AuthController.login](../../../server/src/modules/auth/auth.controller.ts#L46), [MobileAuthController.login](../../../server/src/modules/auth/mobile-auth.controller.ts#L14).

- [AuthService.refresh(refreshToken, reqMeta)](../../../server/src/modules/auth/auth.service.ts#L165) — Băm refresh token đầu vào, kiểm tra phiên và trạng thái tài khoản, thu hồi phiên cũ rồi cấp cặp mới. Gọi [AuthRepository.findSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L79), [AuthRepository.revokeSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L96), [AuthService.createTokenPair](../../../server/src/modules/auth/auth.service.ts#L68). Được gọi từ [AuthController.refresh](../../../server/src/modules/auth/auth.controller.ts#L62), [MobileAuthController.refresh](../../../server/src/modules/auth/mobile-auth.controller.ts#L22).

- [AuthService.logout(refreshToken)](../../../server/src/modules/auth/auth.service.ts#L177) — Băm refresh token để thu hồi đúng phiên đó. Gọi [AuthRepository.revokeSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L96). Được gọi từ [AuthController.logout](../../../server/src/modules/auth/auth.controller.ts#L76), [MobileAuthController.logout](../../../server/src/modules/auth/mobile-auth.controller.ts#L33).

- [AuthService.verifyEmail(email, otp)](../../../server/src/modules/auth/auth.service.ts#L183) — Tìm mã bằng email và OTP, xóa mã đã dùng rồi đánh dấu tài khoản đã xác minh. Gọi [AuthRepository.findVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L125), [hashEmailOtp](../../../server/src/modules/auth/auth.service.ts#L50), [AuthRepository.markVerificationUsed](../../../server/src/modules/auth/auth.repository.ts#L131), [UsersRepository.markVerified](../../../server/src/modules/users/users.repository.ts#L103). Được gọi từ [AuthController.verifyEmail](../../../server/src/modules/auth/auth.controller.ts#L90).

- [AuthService.requestPasswordReset(email)](../../../server/src/modules/auth/auth.service.ts#L193) — Tra email; nếu có người dùng thì lưu bản băm token có hạn và gửi liên kết chứa token gốc. Gọi [UsersRepository.findByEmail](../../../server/src/modules/users/users.repository.ts#L43), [sanitizeEmail](../../../server/src/modules/auth/auth.service.ts#L19), [AuthRepository.createPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L136), [EmailDeliveriesRepository.sendEmail](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L53). Được gọi từ [AuthController.requestPasswordReset](../../../server/src/modules/auth/auth.controller.ts#L97).

- [AuthService.resetPassword(token, newPassword)](../../../server/src/modules/auth/auth.service.ts#L216) — Kiểm tra token, cập nhật mật khẩu đã băm, tiêu thụ token và thu hồi các phiên của tài khoản. Gọi [AuthRepository.findPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L143), [UsersRepository.updatePassword](../../../server/src/modules/users/users.repository.ts#L96), [hashPassword](../../../server/src/modules/auth/auth.service.ts#L54), [AuthRepository.markPasswordResetUsed](../../../server/src/modules/auth/auth.repository.ts#L149), [AuthRepository.revokeUserSessions](../../../server/src/modules/auth/auth.repository.ts#L105). Được gọi từ [AuthController.resetPassword](../../../server/src/modules/auth/auth.controller.ts#L106).

- [AuthService.changePassword(userId, currentPassword, newPassword)](../../../server/src/modules/auth/auth.service.ts#L226) — Kiểm tra mật khẩu hiện tại trước khi băm mật khẩu mới và thu hồi các phiên. Gọi [UsersRepository.findAuthById](../../../server/src/modules/users/users.repository.ts#L59), [UsersRepository.updatePassword](../../../server/src/modules/users/users.repository.ts#L96), [hashPassword](../../../server/src/modules/auth/auth.service.ts#L54), [AuthRepository.revokeUserSessions](../../../server/src/modules/auth/auth.repository.ts#L105). Được gọi từ [AuthController.changePassword](../../../server/src/modules/auth/auth.controller.ts#L112).

### [jwt.service.ts](../../../server/src/modules/auth/jwt.service.ts)

- [AccessTokenPayload](../../../server/src/modules/auth/jwt.service.ts#L5) — Khai báo trong file: `export interface AccessTokenPayload { sub: string; role: string; status: string; iat: number; exp: number; }`.

- [JwtService.signAccessToken(user)](../../../server/src/modules/auth/jwt.service.ts#L14) — Ký JWT mang dữ liệu nhận diện người dùng để client gọi API. Được gọi từ [AuthService.createTokenPair](../../../server/src/modules/auth/auth.service.ts#L68).

- [JwtService.verifyAccessToken(token)](../../../server/src/modules/auth/jwt.service.ts#L19) — Xác minh chữ ký và đọc danh tính từ access token đã nhận.

### [auth.repository.ts](../../../server/src/modules/auth/auth.repository.ts)

- [secondsUntil(date)](../../../server/src/modules/auth/auth.repository.ts#L8) — Đổi hạn chót thành số giây còn lại, tối thiểu một giây, cho thời hạn sống trong Redis. Được gọi từ [AuthRepository.createSession](../../../server/src/modules/auth/auth.repository.ts#L53), [AuthRepository.createVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L118), [AuthRepository.createPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L136).

- [isExpired(record)](../../../server/src/modules/auth/auth.repository.ts#L12) — Bản ghi thiếu hoặc đã đến hạn được xem là hết hạn. Được gọi từ [AuthRepository.findSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L79), [AuthRepository.findVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L125), [AuthRepository.findPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L143), [AuthRepository.cleanupExpiredTokens](../../../server/src/modules/auth/auth.repository.ts#L154).

- [assertMemoryAuthStoreAllowed()](../../../server/src/modules/auth/auth.repository.ts#L16) — Chặn đường ghi vào bộ nhớ tiến trình khi chạy production. Được gọi từ [AuthRepository.createSession](../../../server/src/modules/auth/auth.repository.ts#L53), [AuthRepository.createVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L118), [AuthRepository.createPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L136).

- [redisSetJson(key, value, ttlSeconds)](../../../server/src/modules/auth/auth.repository.ts#L22) — Tuần tự hóa bản ghi thành JSON và đặt khóa Redis có hạn dùng. Trả false nếu không có Redis. Được gọi từ [AuthRepository.createSession](../../../server/src/modules/auth/auth.repository.ts#L53), [AuthRepository.createVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L118), [AuthRepository.createPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L136).

- [redisGetJson(key)](../../../server/src/modules/auth/auth.repository.ts#L29) — Đọc chuỗi JSON theo khóa rồi giải mã, trả null khi thiếu. Được gọi từ [AuthRepository.findSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L79), [AuthRepository.revokeSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L96), [AuthRepository.findVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L125), [AuthRepository.findPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L143).

- [redisDelete(key)](../../../server/src/modules/auth/auth.repository.ts#L36) — Xóa khóa, báo false nếu không có Redis để bên gọi xử lý bộ nhớ. Được gọi từ [AuthRepository.revokeSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L96), [AuthRepository.markVerificationUsed](../../../server/src/modules/auth/auth.repository.ts#L131), [AuthRepository.markPasswordResetUsed](../../../server/src/modules/auth/auth.repository.ts#L149).

- [AuthRepository.constructor(db)](../../../server/src/modules/auth/auth.repository.ts#L51) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`.

- [AuthRepository.createSession(_client, { userId, refreshTokenHash, expiresAt, ipAddress, userAgent })](../../../server/src/modules/auth/auth.repository.ts#L53) — Lưu bản băm refresh token với hạn dùng và lập chỉ mục các phiên theo người. Nếu dùng bộ nhớ local, cập nhật cả hai Map. Gọi [redisSetJson](../../../server/src/modules/auth/auth.repository.ts#L22), [secondsUntil](../../../server/src/modules/auth/auth.repository.ts#L8), [assertMemoryAuthStoreAllowed](../../../server/src/modules/auth/auth.repository.ts#L16). Được gọi từ [AuthService.createTokenPair](../../../server/src/modules/auth/auth.service.ts#L68).

- [AuthRepository.findSessionByHash(_client, refreshTokenHash)](../../../server/src/modules/auth/auth.repository.ts#L79) — Tìm phiên theo bản băm, bỏ phiên hết hạn hoặc đã thu hồi. Đọc tài khoản hiện tại từ PostgreSQL để lần refresh thấy cả thay đổi trạng thái. Gọi [redisGetJson](../../../server/src/modules/auth/auth.repository.ts#L29), [isExpired](../../../server/src/modules/auth/auth.repository.ts#L12). Được gọi từ [AuthService.refresh](../../../server/src/modules/auth/auth.service.ts#L165).

- [AuthRepository.revokeSessionByHash(_client, refreshTokenHash)](../../../server/src/modules/auth/auth.repository.ts#L96) — Xóa khóa phiên theo bản băm trong Redis hoặc Map local. Gọi [redisGetJson](../../../server/src/modules/auth/auth.repository.ts#L29), [redisDelete](../../../server/src/modules/auth/auth.repository.ts#L36). Được gọi từ [AuthService.refresh](../../../server/src/modules/auth/auth.service.ts#L165), [AuthService.logout](../../../server/src/modules/auth/auth.service.ts#L177).

- [AuthRepository.revokeUserSessions(_client, userId)](../../../server/src/modules/auth/auth.repository.ts#L105) — Lấy toàn bộ mã phiên của người dùng, xóa từng phiên và chỉ mục. Hai thiết bị cùng tài khoản đều bị ảnh hưởng. Được gọi từ [AuthService.resetPassword](../../../server/src/modules/auth/auth.service.ts#L216), [AuthService.changePassword](../../../server/src/modules/auth/auth.service.ts#L226).

- [AuthRepository.createVerificationToken(_client, { userId, tokenHash, expiresAt })](../../../server/src/modules/auth/auth.repository.ts#L118) — Lưu dấu kiểm tra mã xác minh và hạn dùng theo khóa email_verification. Gọi [redisSetJson](../../../server/src/modules/auth/auth.repository.ts#L22), [secondsUntil](../../../server/src/modules/auth/auth.repository.ts#L8), [assertMemoryAuthStoreAllowed](../../../server/src/modules/auth/auth.repository.ts#L16). Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L86).

- [AuthRepository.findVerificationToken(_client, tokenHash)](../../../server/src/modules/auth/auth.repository.ts#L125) — Tìm bản ghi xác minh rồi kiểm tra hạn trước khi trả. Gọi [redisGetJson](../../../server/src/modules/auth/auth.repository.ts#L29), [isExpired](../../../server/src/modules/auth/auth.repository.ts#L12). Được gọi từ [AuthService.verifyEmail](../../../server/src/modules/auth/auth.service.ts#L183).

- [AuthRepository.markVerificationUsed(_client, id)](../../../server/src/modules/auth/auth.repository.ts#L131) — Xóa bản ghi mã xác minh đã dùng. Gọi [redisDelete](../../../server/src/modules/auth/auth.repository.ts#L36). Được gọi từ [AuthService.verifyEmail](../../../server/src/modules/auth/auth.service.ts#L183).

- [AuthRepository.createPasswordResetToken(_client, { userId, tokenHash, expiresAt })](../../../server/src/modules/auth/auth.repository.ts#L136) — Lưu bản băm token đặt lại mật khẩu, mã người dùng và hạn dùng theo khóa password_reset. Gọi [redisSetJson](../../../server/src/modules/auth/auth.repository.ts#L22), [secondsUntil](../../../server/src/modules/auth/auth.repository.ts#L8), [assertMemoryAuthStoreAllowed](../../../server/src/modules/auth/auth.repository.ts#L16). Được gọi từ [AuthService.requestPasswordReset](../../../server/src/modules/auth/auth.service.ts#L193).

- [AuthRepository.findPasswordResetToken(_client, tokenHash)](../../../server/src/modules/auth/auth.repository.ts#L143) — Tra dấu kiểm tra của token reset và loại token hết hạn. Gọi [redisGetJson](../../../server/src/modules/auth/auth.repository.ts#L29), [isExpired](../../../server/src/modules/auth/auth.repository.ts#L12). Được gọi từ [AuthService.resetPassword](../../../server/src/modules/auth/auth.service.ts#L216).

- [AuthRepository.markPasswordResetUsed(_client, id)](../../../server/src/modules/auth/auth.repository.ts#L149) — Xóa token reset sau khi dùng. Gọi [redisDelete](../../../server/src/modules/auth/auth.repository.ts#L36). Được gọi từ [AuthService.resetPassword](../../../server/src/modules/auth/auth.service.ts#L216).

- [AuthRepository.cleanupExpiredTokens()](../../../server/src/modules/auth/auth.repository.ts#L154) — Duyệt ba Map local và xóa bản ghi đã hết hạn; Redis có cơ chế thời hạn riêng. Gọi [isExpired](../../../server/src/modules/auth/auth.repository.ts#L12).

### [auth.validation.ts](../../../server/src/modules/auth/auth.validation.ts)

- [password](../../../server/src/modules/auth/auth.validation.ts#L4) — Khai báo trong file: `password = z.string().min(8).max(128)`.

- [fitnessGoal](../../../server/src/modules/auth/auth.validation.ts#L5) — Khai báo trong file: `fitnessGoal = z.enum(["lose_weight", "gain_muscle", "increase_strength"])`.

- [gender](../../../server/src/modules/auth/auth.validation.ts#L6) — Khai báo trong file: `gender = z.enum(["male", "female"])`.

- [registerSchema](../../../server/src/modules/auth/auth.validation.ts#L8) — Ràng buộc của từng trường bên dưới.
  - `email` — `z.string().email().max(320)`
  - `password` — `password`
  - `fullName` — `z.string().min(1).max(120).optional()`
  - `phone` — `z.string().trim().min(1).max(40)`
  - `role` — `z.enum(["user", "trainer"]).default("user")`
  - `fitnessGoal` — `fitnessGoal.optional()`
  - `gender` — `gender.optional()`
  - `weight` — `z.number().positive().max(500).optional()`
  - `height` — `z.number().positive().max(300).optional()`
  - `experienceLevel` — `z.enum(["beginner", "intermediate", "advanced"]).optional()`

- [loginSchema](../../../server/src/modules/auth/auth.validation.ts#L21) — Ràng buộc của từng trường bên dưới.
  - `email` — `z.string().email()`
  - `password` — `z.string().min(1)`

- [refreshSchema](../../../server/src/modules/auth/auth.validation.ts#L26) — Ràng buộc của từng trường bên dưới.


- [mobileRefreshSchema](../../../server/src/modules/auth/auth.validation.ts#L27) — Ràng buộc của từng trường bên dưới (khóa ngoài khai báo bị từ chối).
  - `refreshToken` — `z.string().min(20).max(512)`

- [MobileRefreshPayload](../../../server/src/modules/auth/auth.validation.ts#L28) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `mobileRefreshSchema`.

- [logoutSchema](../../../server/src/modules/auth/auth.validation.ts#L29) — Khai báo trong file: `logoutSchema = refreshSchema`.

- [verifyEmailSchema](../../../server/src/modules/auth/auth.validation.ts#L30) — Ràng buộc của từng trường bên dưới.
  - `email` — `z.string().trim().email().max(320)`
  - `otp` — `z .string() .trim() .regex(/^\d{6}$/, "OTP must be 6 digits")`

- [requestPasswordResetSchema](../../../server/src/modules/auth/auth.validation.ts#L37) — Ràng buộc của từng trường bên dưới.
  - `email` — `z.string().email()`

- [resetPasswordSchema](../../../server/src/modules/auth/auth.validation.ts#L38) — Ràng buộc của từng trường bên dưới.
  - `token` — `z.string().min(20)`
  - `newPassword` — `password`

- [changePasswordSchema](../../../server/src/modules/auth/auth.validation.ts#L39) — Ràng buộc của từng trường bên dưới.
  - `currentPassword` — `z.string().min(1)`
  - `newPassword` — `password`

- [RegisterPayload](../../../server/src/modules/auth/auth.validation.ts#L41) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `registerSchema`.

- [LoginPayload](../../../server/src/modules/auth/auth.validation.ts#L42) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `loginSchema`.

- [VerifyEmailPayload](../../../server/src/modules/auth/auth.validation.ts#L43) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `verifyEmailSchema`.

- [RequestPasswordResetPayload](../../../server/src/modules/auth/auth.validation.ts#L44) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `requestPasswordResetSchema`.

- [ResetPasswordPayload](../../../server/src/modules/auth/auth.validation.ts#L45) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `resetPasswordSchema`.

- [ChangePasswordPayload](../../../server/src/modules/auth/auth.validation.ts#L46) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `changePasswordSchema`.

### [auth-persistence.types.ts](../../../server/src/modules/auth/auth-persistence.types.ts)

- [StoredSession](../../../server/src/modules/auth/auth-persistence.types.ts#L2) — Khai báo trong file: `export interface StoredSession { user_id: string; refresh_token_hash: string; expires_at: string; revoked_at: string | null; ip_address: string | null; user_agent: string | null; created_at: string; }`.

- [StoredToken](../../../server/src/modules/auth/auth-persistence.types.ts#L11) — Khai báo trong file: `export interface StoredToken { id: string; user_id: string; token_hash: string; expires_at: string; }`.

- [SessionPayload](../../../server/src/modules/auth/auth-persistence.types.ts#L17) — Khai báo trong file: `export interface SessionPayload extends RequestMeta { userId: string; refreshTokenHash: string; expiresAt: Date; }`.

- [TokenPayload](../../../server/src/modules/auth/auth-persistence.types.ts#L22) — Khai báo trong file: `export interface TokenPayload { userId: string; tokenHash: string; expiresAt: Date; }`.

### [auth.types.ts](../../../server/src/modules/auth/auth.types.ts)

- [RequestMeta](../../../server/src/modules/auth/auth.types.ts#L1) — Khai báo trong file: `export interface RequestMeta { ipAddress?: string; userAgent?: string; }`.

- [TokenUser](../../../server/src/modules/auth/auth.types.ts#L6) — Khai báo trong file: `export interface TokenUser { id: string; role: string; status: string; email_verified_at?: string | Date | null; }`.

### [refreshCookie.ts](../../../server/src/modules/auth/refreshCookie.ts)

- [REFRESH_COOKIE_NAME](../../../server/src/modules/auth/refreshCookie.ts#L5) — Khai báo trong file: `REFRESH_COOKIE_NAME = "fifb_refresh_token"`.

- [REFRESH_COOKIE_PATH](../../../server/src/modules/auth/refreshCookie.ts#L6) — Khai báo trong file: `REFRESH_COOKIE_PATH = "/api/auth"`.

- [parseCookieHeader(header)](../../../server/src/modules/auth/refreshCookie.ts#L8) — Tách từng cặp tên và giá trị từ header Cookie, giải mã giá trị và xử lý trường hợp chuỗi mã hóa lỗi. Được gọi từ [getRefreshTokenCookie](../../../server/src/modules/auth/refreshCookie.ts#L41).

- [refreshCookieOptions(res, expiresAt)](../../../server/src/modules/auth/refreshCookie.ts#L24) — Chọn path theo URL thường hoặc v1. Đặt HTTP-only, SameSite, Secure theo môi trường và thời hạn khi có. Được gọi từ [setRefreshTokenCookie](../../../server/src/modules/auth/refreshCookie.ts#L45), [clearRefreshTokenCookie](../../../server/src/modules/auth/refreshCookie.ts#L49).

- [getRefreshTokenCookie(req)](../../../server/src/modules/auth/refreshCookie.ts#L41) — Đọc cookie fifb_refresh_token của request hoặc trả null. Gọi [parseCookieHeader](../../../server/src/modules/auth/refreshCookie.ts#L8). Được gọi từ [AuthController.refresh](../../../server/src/modules/auth/auth.controller.ts#L62), [AuthController.logout](../../../server/src/modules/auth/auth.controller.ts#L76).

- [setRefreshTokenCookie(res, refreshToken, expiresAt)](../../../server/src/modules/auth/refreshCookie.ts#L45) — Ghi refresh token lên response để trình duyệt lưu cookie. Gọi [refreshCookieOptions](../../../server/src/modules/auth/refreshCookie.ts#L24). Được gọi từ [AuthController.login](../../../server/src/modules/auth/auth.controller.ts#L46), [AuthController.refresh](../../../server/src/modules/auth/auth.controller.ts#L62).

- [clearRefreshTokenCookie(res)](../../../server/src/modules/auth/refreshCookie.ts#L49) — Yêu cầu trình duyệt xóa cookie theo đúng path và tùy chọn lúc cấp. Gọi [refreshCookieOptions](../../../server/src/modules/auth/refreshCookie.ts#L24). Được gọi từ [AuthController.logout](../../../server/src/modules/auth/auth.controller.ts#L76).

[Về mục lục dự án](../README.md)
