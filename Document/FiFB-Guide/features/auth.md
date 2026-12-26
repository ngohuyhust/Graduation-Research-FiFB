# Đăng ký, đăng nhập và khôi phục phiên

Lan tải FiFB lần đầu. App cần biết cô là ai để lần sau mở đúng lịch tập của cô.

## Lần theo mã khi đăng nhập bằng email trên iPhone

[auth_page.dart · submit](../../../mobile/lib/auth/auth_page.dart#L84) → [auth_controller.dart · login](../../../mobile/lib/auth/auth_controller.dart#L46) → [auth_repository.dart · login](../../../mobile/lib/auth/auth_repository.dart#L52) → [POST /auth/mobile/login](../../../server/src/modules/auth/auth.routes.ts) → [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L115) → [UsersRepository.findByEmail](../../../server/src/modules/users/users.repository.ts#L37)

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

1. **Trạng thái trên màn hình.** Trong `auth_page.dart`, `field('Email', email, ...)` nối ô nhập với một `TextEditingController`. Khi gõ, giá trị mới nằm ở `email.text`. Nút gửi có `onPressed: widget.auth.busy ? null : submit`. Vì vậy sửa một ký tự chưa tạo request. `submit()` dừng nếu form không hợp lệ hoặc đang gửi. Với chế độ đăng ký, nó gọi `repo.register(name.text, email.text, phone.text, password.text)` bên trong `widget.auth.run`. [Form và submit](../../../mobile/lib/auth/auth_page.dart#L84) · [Trạng thái busy và lỗi](../../../mobile/lib/auth/auth_controller.dart#L29)
2. **Biên giới điện thoại–server.** `AuthRepository.register` bỏ khoảng trắng ở tên, email, số điện thoại và đặt `role: 'user'`. Nó giữ nguyên mật khẩu người dùng nhập. `ApiClient.send` ghép base URL với `/auth/register`, mã hóa map thành JSON, đặt Content-Type và chờ phản hồi. Endpoint đăng ký dùng chung; ba endpoint riêng cho native là login, refresh và logout. [Payload Dart](../../../mobile/lib/auth/auth_repository.dart#L128) · [Mã hóa request và giải mã response](../../../mobile/lib/core/api_client.dart#L19)
3. **Kiểm tra ngay cửa vào.** [Route đăng ký](../../../server/src/modules/auth/auth.routes.ts) gọi `registerSchema.parse(req.body)`. Mật khẩu 7 ký tự không đạt mức tối thiểu 8. Middleware xử lý lỗi trả 400 trước khi service được gọi. [Validator](../../../server/src/modules/auth/auth.validation.ts)
4. **Những dữ liệu có chủ sở hữu khác nhau.** Trong `AuthService.register`, email được chuẩn hóa lần nữa vì backend còn phục vụ web. `UsersRepository.findByEmail` kiểm tra trùng; nếu có dòng, service dừng với 409. Nếu chưa có, bcrypt tạo password hash, `createUser` lưu tài khoản ở PostgreSQL với trạng thái pending_verification. Service tạo OTP sáu chữ số và giao bản băm gắn với email cho `AuthRepository.createVerificationToken`. AuthRepository dùng Redis có thời hạn hoặc Map local theo cấu hình. Callback nhận cùng một SQL client, nhưng giao dịch PostgreSQL chỉ hoàn tác các lệnh chạy trên kết nối SQL đó. [Service đăng ký](../../../server/src/modules/auth/auth.service.ts) · [Kho phiên và OTP](../../../server/src/modules/auth/auth.repository.ts) · [Giao dịch SQL](../../../server/src/db/pool.ts)
5. **Điểm gửi thư và nhánh lỗi.** Callback giao dịch trả `user` và `verificationEmail`. Sau khi giao dịch hoàn tất, service mới chờ `sendEmail`. Nếu SendGrid báo lỗi ở đây, API có thể báo đăng ký thất bại dù tài khoản đã tồn tại. Nếu thành công, route gọi `publicUser` để loại trường nội bộ. Trên Flutter, `submit` chỉ chuyển sang `/verify-email?email=...` sau khi thao tác trả thành công và widget vẫn còn trên màn hình. [Gửi và ghi kết quả thư](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts) · [Lọc dữ liệu trả cho màn hình](../../../server/src/modules/users/users.presenter.ts) · [Nhánh điều hướng sau khi gửi](../../../mobile/lib/auth/auth_page.dart#L104)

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

[auth_repository.dart](../../../mobile/lib/auth/auth_repository.dart) · [auth](../../../client/src/pages/auth) · [auth.routes.ts](../../../server/src/modules/auth/auth.routes.ts) · [auth.service.ts](../../../server/src/modules/auth/auth.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../server/src/routes.ts) và [route Express](../../../server/src/modules/auth/auth.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [auth.service.ts](../../../server/src/modules/auth/auth.service.ts)

- [sanitizeEmail(email)](../../../server/src/modules/auth/auth.service.ts#L18) — Chuẩn hóa email trước khi tra cứu để khác biệt chữ hoa/thường và khoảng trắng không làm sai kết quả. Được gọi từ [hashEmailOtp](../../../server/src/modules/auth/auth.service.ts#L49), [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L75), [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L115), [AuthService.requestPasswordReset](../../../server/src/modules/auth/auth.service.ts#L182).

- [maskEmail(email)](../../../server/src/modules/auth/auth.service.ts#L22) — Che một phần email trước khi đưa vào log chẩn đoán. Được gọi từ [loginDebugContext](../../../server/src/modules/auth/auth.service.ts#L30), [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L115).

- [loginDebugContext(email, user, passwordMatches)](../../../server/src/modules/auth/auth.service.ts#L30) — Tập hợp thông tin chẩn đoán cho một lần đăng nhập. Gọi [maskEmail](../../../server/src/modules/auth/auth.service.ts#L22). Được gọi từ [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L115).

- [logLoginDebug(reason, context)](../../../server/src/modules/auth/auth.service.ts#L40) — Ghi nguyên nhân trong chế độ debug theo cấu hình. Được gọi từ [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L115).

- [createEmailOtp()](../../../server/src/modules/auth/auth.service.ts#L45) — Sinh mã số ngẫu nhiên cho bước xác minh qua email. Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L75).

- [hashEmailOtp(email, otp)](../../../server/src/modules/auth/auth.service.ts#L49) — Băm tổ hợp email và OTP để kiểm tra mã đúng với tài khoản. Gọi [sanitizeEmail](../../../server/src/modules/auth/auth.service.ts#L18). Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L75), [AuthService.verifyEmail](../../../server/src/modules/auth/auth.service.ts#L172).

- [hashPassword(password)](../../../server/src/modules/auth/auth.service.ts#L53) — Dùng bcrypt tạo bản băm mật khẩu với chi phí cấu hình. Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L75), [AuthService.resetPassword](../../../server/src/modules/auth/auth.service.ts#L205), [AuthService.changePassword](../../../server/src/modules/auth/auth.service.ts#L215).


- [AuthService.createTokenPair(client, user, reqMeta)](../../../server/src/modules/auth/auth.service.ts#L57) — Tạo refresh token ngẫu nhiên, lưu bản băm và thông tin phiên, ký access token và trả cả cặp cùng thời điểm hết hạn. Gọi [AuthRepository.createSession](../../../server/src/modules/auth/auth.repository.ts#L48), [JwtService.signAccessToken](../../../server/src/modules/auth/jwt.service.ts#L11). Được gọi từ [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L115), [AuthService.refresh](../../../server/src/modules/auth/auth.service.ts#L154).

- [AuthService.register(payload)](../../../server/src/modules/auth/auth.service.ts#L75) — Trong giao dịch, kiểm tra email trùng, ghi người dùng chờ xác minh và lập OTP. Gửi thư sau giao dịch, vì vậy lỗi nhà cung cấp thư không đảo ngược bước tạo người. Gọi [sanitizeEmail](../../../server/src/modules/auth/auth.service.ts#L18), [UsersRepository.findByEmail](../../../server/src/modules/users/users.repository.ts#L37), [UsersRepository.createUser](../../../server/src/modules/users/users.repository.ts#L12), [hashPassword](../../../server/src/modules/auth/auth.service.ts#L53), [createEmailOtp](../../../server/src/modules/auth/auth.service.ts#L45), [AuthRepository.createVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L113), [hashEmailOtp](../../../server/src/modules/auth/auth.service.ts#L49), [EmailDeliveriesRepository.sendEmail](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L48). Được gọi từ [POST /auth/register](../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.login(payload, reqMeta)](../../../server/src/modules/auth/auth.service.ts#L115) — So mật khẩu bằng bcrypt, kiểm tra active và email đã xác minh. Cập nhật lần đăng nhập cuối rồi cấp cặp token; sai thông tin trả 401. Gọi [sanitizeEmail](../../../server/src/modules/auth/auth.service.ts#L18), [UsersRepository.findByEmail](../../../server/src/modules/users/users.repository.ts#L37), [logLoginDebug](../../../server/src/modules/auth/auth.service.ts#L40), [loginDebugContext](../../../server/src/modules/auth/auth.service.ts#L30), [UsersRepository.touchLastLogin](../../../server/src/modules/users/users.repository.ts#L107), [AuthService.createTokenPair](../../../server/src/modules/auth/auth.service.ts#L57), [maskEmail](../../../server/src/modules/auth/auth.service.ts#L22). Được gọi từ [POST /auth/login](../../../server/src/modules/auth/auth.routes.ts), [POST /auth/mobile/login](../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.refresh(refreshToken, reqMeta)](../../../server/src/modules/auth/auth.service.ts#L154) — Băm refresh token đầu vào, kiểm tra phiên và trạng thái tài khoản, thu hồi phiên cũ rồi cấp cặp mới. Gọi [AuthRepository.findSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L74), [AuthRepository.revokeSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L91), [AuthService.createTokenPair](../../../server/src/modules/auth/auth.service.ts#L57). Được gọi từ [POST /auth/refresh](../../../server/src/modules/auth/auth.routes.ts), [POST /auth/mobile/refresh](../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.logout(refreshToken)](../../../server/src/modules/auth/auth.service.ts#L166) — Băm refresh token để thu hồi đúng phiên đó. Gọi [AuthRepository.revokeSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L91). Được gọi từ [POST /auth/logout](../../../server/src/modules/auth/auth.routes.ts), [POST /auth/mobile/logout](../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.verifyEmail(email, otp)](../../../server/src/modules/auth/auth.service.ts#L172) — Tìm mã bằng email và OTP, xóa mã đã dùng rồi đánh dấu tài khoản đã xác minh. Gọi [AuthRepository.findVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L120), [hashEmailOtp](../../../server/src/modules/auth/auth.service.ts#L49), [AuthRepository.markVerificationUsed](../../../server/src/modules/auth/auth.repository.ts#L126), [UsersRepository.markVerified](../../../server/src/modules/users/users.repository.ts#L97). Được gọi từ [POST /auth/verify-email](../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.requestPasswordReset(email)](../../../server/src/modules/auth/auth.service.ts#L182) — Tra email; nếu có người dùng thì lưu bản băm token có hạn và gửi liên kết chứa token gốc. Gọi [UsersRepository.findByEmail](../../../server/src/modules/users/users.repository.ts#L37), [sanitizeEmail](../../../server/src/modules/auth/auth.service.ts#L18), [AuthRepository.createPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L131), [EmailDeliveriesRepository.sendEmail](../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L48). Được gọi từ [POST /auth/request-password-reset](../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.resetPassword(token, newPassword)](../../../server/src/modules/auth/auth.service.ts#L205) — Kiểm tra token, cập nhật mật khẩu đã băm, tiêu thụ token và thu hồi các phiên của tài khoản. Gọi [AuthRepository.findPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L138), [UsersRepository.updatePassword](../../../server/src/modules/users/users.repository.ts#L90), [hashPassword](../../../server/src/modules/auth/auth.service.ts#L53), [AuthRepository.markPasswordResetUsed](../../../server/src/modules/auth/auth.repository.ts#L144), [AuthRepository.revokeUserSessions](../../../server/src/modules/auth/auth.repository.ts#L100). Được gọi từ [POST /auth/reset-password](../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.changePassword(userId, currentPassword, newPassword)](../../../server/src/modules/auth/auth.service.ts#L215) — Kiểm tra mật khẩu hiện tại trước khi băm mật khẩu mới và thu hồi các phiên. Gọi [UsersRepository.findAuthById](../../../server/src/modules/users/users.repository.ts#L53), [UsersRepository.updatePassword](../../../server/src/modules/users/users.repository.ts#L90), [hashPassword](../../../server/src/modules/auth/auth.service.ts#L53), [AuthRepository.revokeUserSessions](../../../server/src/modules/auth/auth.repository.ts#L100). Được gọi từ [POST /auth/change-password](../../../server/src/modules/auth/auth.routes.ts).

### [jwt.service.ts](../../../server/src/modules/auth/jwt.service.ts)

- [AccessTokenPayload](../../../server/src/modules/auth/jwt.service.ts#L4) — Khai báo trong file: `export interface AccessTokenPayload { sub: string; role: string; status: string; iat: number; exp: number; }`.

- [JwtService.signAccessToken(user)](../../../server/src/modules/auth/jwt.service.ts#L11) — Ký JWT mang dữ liệu nhận diện người dùng để client gọi API. Được gọi từ [AuthService.createTokenPair](../../../server/src/modules/auth/auth.service.ts#L57).

- [JwtService.verifyAccessToken(token)](../../../server/src/modules/auth/jwt.service.ts#L16) — Xác minh chữ ký và đọc danh tính từ access token đã nhận.

### [auth.repository.ts](../../../server/src/modules/auth/auth.repository.ts)

- [secondsUntil(date)](../../../server/src/modules/auth/auth.repository.ts#L6) — Đổi hạn chót thành số giây còn lại, tối thiểu một giây, cho thời hạn sống trong Redis. Được gọi từ [AuthRepository.createSession](../../../server/src/modules/auth/auth.repository.ts#L48), [AuthRepository.createVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L113), [AuthRepository.createPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L131).

- [isExpired(record)](../../../server/src/modules/auth/auth.repository.ts#L10) — Bản ghi thiếu hoặc đã đến hạn được xem là hết hạn. Được gọi từ [AuthRepository.findSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L74), [AuthRepository.findVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L120), [AuthRepository.findPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L138), [AuthRepository.cleanupExpiredTokens](../../../server/src/modules/auth/auth.repository.ts#L149).

- [assertMemoryAuthStoreAllowed()](../../../server/src/modules/auth/auth.repository.ts#L14) — Chặn đường ghi vào bộ nhớ tiến trình khi chạy production. Được gọi từ [AuthRepository.createSession](../../../server/src/modules/auth/auth.repository.ts#L48), [AuthRepository.createVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L113), [AuthRepository.createPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L131).

- [redisSetJson(key, value, ttlSeconds)](../../../server/src/modules/auth/auth.repository.ts#L20) — Tuần tự hóa bản ghi thành JSON và đặt khóa Redis có hạn dùng. Trả false nếu không có Redis. Được gọi từ [AuthRepository.createSession](../../../server/src/modules/auth/auth.repository.ts#L48), [AuthRepository.createVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L113), [AuthRepository.createPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L131).

- [redisGetJson(key)](../../../server/src/modules/auth/auth.repository.ts#L27) — Đọc chuỗi JSON theo khóa rồi giải mã, trả null khi thiếu. Được gọi từ [AuthRepository.findSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L74), [AuthRepository.revokeSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L91), [AuthRepository.findVerificationToken](../../../server/src/modules/auth/auth.repository.ts#L120), [AuthRepository.findPasswordResetToken](../../../server/src/modules/auth/auth.repository.ts#L138).

- [redisDelete(key)](../../../server/src/modules/auth/auth.repository.ts#L34) — Xóa khóa, báo false nếu không có Redis để bên gọi xử lý bộ nhớ. Được gọi từ [AuthRepository.revokeSessionByHash](../../../server/src/modules/auth/auth.repository.ts#L91), [AuthRepository.markVerificationUsed](../../../server/src/modules/auth/auth.repository.ts#L126), [AuthRepository.markPasswordResetUsed](../../../server/src/modules/auth/auth.repository.ts#L144).


- [AuthRepository.createSession(_client, { userId, refreshTokenHash, expiresAt, ipAddress, userAgent })](../../../server/src/modules/auth/auth.repository.ts#L48) — Lưu bản băm refresh token với hạn dùng và lập chỉ mục các phiên theo người. Nếu dùng bộ nhớ local, cập nhật cả hai Map. Gọi [redisSetJson](../../../server/src/modules/auth/auth.repository.ts#L20), [secondsUntil](../../../server/src/modules/auth/auth.repository.ts#L6), [assertMemoryAuthStoreAllowed](../../../server/src/modules/auth/auth.repository.ts#L14). Được gọi từ [AuthService.createTokenPair](../../../server/src/modules/auth/auth.service.ts#L57).

- [AuthRepository.findSessionByHash(_client, refreshTokenHash)](../../../server/src/modules/auth/auth.repository.ts#L74) — Tìm phiên theo bản băm, bỏ phiên hết hạn hoặc đã thu hồi. Đọc tài khoản hiện tại từ PostgreSQL để lần refresh thấy cả thay đổi trạng thái. Gọi [redisGetJson](../../../server/src/modules/auth/auth.repository.ts#L27), [isExpired](../../../server/src/modules/auth/auth.repository.ts#L10). Được gọi từ [AuthService.refresh](../../../server/src/modules/auth/auth.service.ts#L154).

- [AuthRepository.revokeSessionByHash(_client, refreshTokenHash)](../../../server/src/modules/auth/auth.repository.ts#L91) — Xóa khóa phiên theo bản băm trong Redis hoặc Map local. Gọi [redisGetJson](../../../server/src/modules/auth/auth.repository.ts#L27), [redisDelete](../../../server/src/modules/auth/auth.repository.ts#L34). Được gọi từ [AuthService.refresh](../../../server/src/modules/auth/auth.service.ts#L154), [AuthService.logout](../../../server/src/modules/auth/auth.service.ts#L166).

- [AuthRepository.revokeUserSessions(_client, userId)](../../../server/src/modules/auth/auth.repository.ts#L100) — Lấy toàn bộ mã phiên của người dùng, xóa từng phiên và chỉ mục. Hai thiết bị cùng tài khoản đều bị ảnh hưởng. Được gọi từ [AuthService.resetPassword](../../../server/src/modules/auth/auth.service.ts#L205), [AuthService.changePassword](../../../server/src/modules/auth/auth.service.ts#L215).

- [AuthRepository.createVerificationToken(_client, { userId, tokenHash, expiresAt })](../../../server/src/modules/auth/auth.repository.ts#L113) — Lưu dấu kiểm tra mã xác minh và hạn dùng theo khóa email_verification. Gọi [redisSetJson](../../../server/src/modules/auth/auth.repository.ts#L20), [secondsUntil](../../../server/src/modules/auth/auth.repository.ts#L6), [assertMemoryAuthStoreAllowed](../../../server/src/modules/auth/auth.repository.ts#L14). Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L75).

- [AuthRepository.findVerificationToken(_client, tokenHash)](../../../server/src/modules/auth/auth.repository.ts#L120) — Tìm bản ghi xác minh rồi kiểm tra hạn trước khi trả. Gọi [redisGetJson](../../../server/src/modules/auth/auth.repository.ts#L27), [isExpired](../../../server/src/modules/auth/auth.repository.ts#L10). Được gọi từ [AuthService.verifyEmail](../../../server/src/modules/auth/auth.service.ts#L172).

- [AuthRepository.markVerificationUsed(_client, id)](../../../server/src/modules/auth/auth.repository.ts#L126) — Xóa bản ghi mã xác minh đã dùng. Gọi [redisDelete](../../../server/src/modules/auth/auth.repository.ts#L34). Được gọi từ [AuthService.verifyEmail](../../../server/src/modules/auth/auth.service.ts#L172).

- [AuthRepository.createPasswordResetToken(_client, { userId, tokenHash, expiresAt })](../../../server/src/modules/auth/auth.repository.ts#L131) — Lưu bản băm token đặt lại mật khẩu, mã người dùng và hạn dùng theo khóa password_reset. Gọi [redisSetJson](../../../server/src/modules/auth/auth.repository.ts#L20), [secondsUntil](../../../server/src/modules/auth/auth.repository.ts#L6), [assertMemoryAuthStoreAllowed](../../../server/src/modules/auth/auth.repository.ts#L14). Được gọi từ [AuthService.requestPasswordReset](../../../server/src/modules/auth/auth.service.ts#L182).

- [AuthRepository.findPasswordResetToken(_client, tokenHash)](../../../server/src/modules/auth/auth.repository.ts#L138) — Tra dấu kiểm tra của token reset và loại token hết hạn. Gọi [redisGetJson](../../../server/src/modules/auth/auth.repository.ts#L27), [isExpired](../../../server/src/modules/auth/auth.repository.ts#L10). Được gọi từ [AuthService.resetPassword](../../../server/src/modules/auth/auth.service.ts#L205).

- [AuthRepository.markPasswordResetUsed(_client, id)](../../../server/src/modules/auth/auth.repository.ts#L144) — Xóa token reset sau khi dùng. Gọi [redisDelete](../../../server/src/modules/auth/auth.repository.ts#L34). Được gọi từ [AuthService.resetPassword](../../../server/src/modules/auth/auth.service.ts#L205).

- [AuthRepository.cleanupExpiredTokens()](../../../server/src/modules/auth/auth.repository.ts#L149) — Duyệt ba Map local và xóa bản ghi đã hết hạn; Redis có cơ chế thời hạn riêng. Gọi [isExpired](../../../server/src/modules/auth/auth.repository.ts#L10).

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

- [getRefreshTokenCookie(req)](../../../server/src/modules/auth/refreshCookie.ts#L41) — Đọc cookie fifb_refresh_token của request hoặc trả null. Gọi [parseCookieHeader](../../../server/src/modules/auth/refreshCookie.ts#L8). Được gọi từ [POST /auth/refresh](../../../server/src/modules/auth/auth.routes.ts), [POST /auth/logout](../../../server/src/modules/auth/auth.routes.ts).

- [setRefreshTokenCookie(res, refreshToken, expiresAt)](../../../server/src/modules/auth/refreshCookie.ts#L45) — Ghi refresh token lên response để trình duyệt lưu cookie. Gọi [refreshCookieOptions](../../../server/src/modules/auth/refreshCookie.ts#L24). Được gọi từ [POST /auth/login](../../../server/src/modules/auth/auth.routes.ts), [POST /auth/refresh](../../../server/src/modules/auth/auth.routes.ts).

- [clearRefreshTokenCookie(res)](../../../server/src/modules/auth/refreshCookie.ts#L49) — Yêu cầu trình duyệt xóa cookie theo đúng path và tùy chọn lúc cấp. Gọi [refreshCookieOptions](../../../server/src/modules/auth/refreshCookie.ts#L24). Được gọi từ [POST /auth/logout](../../../server/src/modules/auth/auth.routes.ts).

[Về mục lục dự án](../README.md)
