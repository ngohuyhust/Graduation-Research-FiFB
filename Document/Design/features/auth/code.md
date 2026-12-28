# Đăng ký, đăng nhập và khôi phục phiên: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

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

[auth_repository.dart](../../../../mobile/lib/auth/auth_repository.dart) · [auth](../../../../client/src/pages/auth) · [auth.routes.ts](../../../../server/src/modules/auth/auth.routes.ts) · [auth.service.ts](../../../../server/src/modules/auth/auth.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../../server/src/routes.ts) và [route Express](../../../../server/src/modules/auth/auth.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [auth.service.ts](../../../../server/src/modules/auth/auth.service.ts)

- [sanitizeEmail(email)](../../../../server/src/modules/auth/auth.service.ts#L18) — Chuẩn hóa email trước khi tra cứu để khác biệt chữ hoa/thường và khoảng trắng không làm sai kết quả. Được gọi từ [hashEmailOtp](../../../../server/src/modules/auth/auth.service.ts#L49), [AuthService.register](../../../../server/src/modules/auth/auth.service.ts#L75), [AuthService.login](../../../../server/src/modules/auth/auth.service.ts#L126), [AuthService.requestPasswordReset](../../../../server/src/modules/auth/auth.service.ts#L196).

- [maskEmail(email)](../../../../server/src/modules/auth/auth.service.ts#L22) — Che một phần email trước khi đưa vào log chẩn đoán. Được gọi từ [loginDebugContext](../../../../server/src/modules/auth/auth.service.ts#L30), [AuthService.login](../../../../server/src/modules/auth/auth.service.ts#L126).

- [loginDebugContext(email, user, passwordMatches)](../../../../server/src/modules/auth/auth.service.ts#L30) — Tập hợp thông tin chẩn đoán cho một lần đăng nhập. Gọi [maskEmail](../../../../server/src/modules/auth/auth.service.ts#L22). Được gọi từ [AuthService.login](../../../../server/src/modules/auth/auth.service.ts#L126).

- [logLoginDebug(reason, context)](../../../../server/src/modules/auth/auth.service.ts#L40) — Ghi nguyên nhân trong chế độ debug theo cấu hình. Được gọi từ [AuthService.login](../../../../server/src/modules/auth/auth.service.ts#L126).

- [createEmailOtp()](../../../../server/src/modules/auth/auth.service.ts#L45) — Sinh mã số ngẫu nhiên cho bước xác minh qua email. Được gọi từ [AuthService.register](../../../../server/src/modules/auth/auth.service.ts#L75).

- [hashEmailOtp(email, otp)](../../../../server/src/modules/auth/auth.service.ts#L49) — Băm tổ hợp email và OTP để kiểm tra mã đúng với tài khoản. Gọi [sanitizeEmail](../../../../server/src/modules/auth/auth.service.ts#L18). Được gọi từ [AuthService.register](../../../../server/src/modules/auth/auth.service.ts#L75), [AuthService.verifyEmail](../../../../server/src/modules/auth/auth.service.ts#L185).

- [hashPassword(password)](../../../../server/src/modules/auth/auth.service.ts#L53) — Dùng bcrypt tạo bản băm mật khẩu với chi phí cấu hình. Được gọi từ [AuthService.register](../../../../server/src/modules/auth/auth.service.ts#L75), [AuthService.resetPassword](../../../../server/src/modules/auth/auth.service.ts#L224), [AuthService.changePassword](../../../../server/src/modules/auth/auth.service.ts#L235).


- [AuthService.createTokenPair(client, user, reqMeta)](../../../../server/src/modules/auth/auth.service.ts#L57) — Tạo refresh token ngẫu nhiên, lưu bản băm và thông tin phiên, ký access token và trả cả cặp cùng thời điểm hết hạn. Gọi [AuthRepository.createSession](../../../../server/src/modules/auth/auth.repository.ts#L50), [JwtService.signAccessToken](../../../../server/src/modules/auth/jwt.service.ts#L11). Được gọi từ [AuthService.login](../../../../server/src/modules/auth/auth.service.ts#L126), [AuthService.refresh](../../../../server/src/modules/auth/auth.service.ts#L165).

- [AuthService.register(payload)](../../../../server/src/modules/auth/auth.service.ts#L75) — Trong giao dịch, kiểm tra email trùng, ghi người dùng chờ xác minh và lập OTP. Gửi thư trước khi commit: thư lỗi thì hủy giao dịch và trả 503. Hai đăng ký cùng email chạy đồng thời thì lượt sau nhận 409. Gọi [sanitizeEmail](../../../../server/src/modules/auth/auth.service.ts#L18), [UsersRepository.findByEmail](../../../../server/src/modules/users/users.repository.ts#L37), [UsersRepository.createUser](../../../../server/src/modules/users/users.repository.ts#L12), [hashPassword](../../../../server/src/modules/auth/auth.service.ts#L53), [createEmailOtp](../../../../server/src/modules/auth/auth.service.ts#L45), [AuthRepository.createVerificationToken](../../../../server/src/modules/auth/auth.repository.ts#L112), [hashEmailOtp](../../../../server/src/modules/auth/auth.service.ts#L49), [EmailDeliveriesRepository.sendEmail](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L44). Được gọi từ [POST /auth/register](../../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.login(payload, reqMeta)](../../../../server/src/modules/auth/auth.service.ts#L126) — So mật khẩu bằng bcrypt, kiểm tra active và email đã xác minh. Cập nhật lần đăng nhập cuối rồi cấp cặp token; sai thông tin trả 401. Gọi [sanitizeEmail](../../../../server/src/modules/auth/auth.service.ts#L18), [UsersRepository.findByEmail](../../../../server/src/modules/users/users.repository.ts#L37), [logLoginDebug](../../../../server/src/modules/auth/auth.service.ts#L40), [loginDebugContext](../../../../server/src/modules/auth/auth.service.ts#L30), [UsersRepository.touchLastLogin](../../../../server/src/modules/users/users.repository.ts#L107), [AuthService.createTokenPair](../../../../server/src/modules/auth/auth.service.ts#L57), [maskEmail](../../../../server/src/modules/auth/auth.service.ts#L22). Được gọi từ [POST /auth/login](../../../../server/src/modules/auth/auth.routes.ts), [POST /auth/mobile/login](../../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.refresh(refreshToken, reqMeta)](../../../../server/src/modules/auth/auth.service.ts#L165) — Băm refresh token đầu vào, kiểm tra phiên và trạng thái tài khoản, thu hồi phiên cũ rồi cấp cặp mới. Gọi [AuthRepository.findSessionByHash](../../../../server/src/modules/auth/auth.repository.ts#L76), [AuthRepository.revokeSessionByHash](../../../../server/src/modules/auth/auth.repository.ts#L93), [AuthService.createTokenPair](../../../../server/src/modules/auth/auth.service.ts#L57). Được gọi từ [POST /auth/refresh](../../../../server/src/modules/auth/auth.routes.ts), [POST /auth/mobile/refresh](../../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.logout(refreshToken)](../../../../server/src/modules/auth/auth.service.ts#L179) — Băm refresh token để thu hồi đúng phiên đó. Gọi [AuthRepository.revokeSessionByHash](../../../../server/src/modules/auth/auth.repository.ts#L93). Được gọi từ [POST /auth/logout](../../../../server/src/modules/auth/auth.routes.ts), [POST /auth/mobile/logout](../../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.verifyEmail(email, otp)](../../../../server/src/modules/auth/auth.service.ts#L185) — Tìm mã bằng email và OTP, xóa mã đã dùng rồi đánh dấu tài khoản đã xác minh. Gọi [AuthRepository.findVerificationToken](../../../../server/src/modules/auth/auth.repository.ts#L119), [hashEmailOtp](../../../../server/src/modules/auth/auth.service.ts#L49), [AuthRepository.markVerificationUsed](../../../../server/src/modules/auth/auth.repository.ts#L125), [UsersRepository.markVerified](../../../../server/src/modules/users/users.repository.ts#L97). Được gọi từ [POST /auth/verify-email](../../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.requestPasswordReset(email)](../../../../server/src/modules/auth/auth.service.ts#L196) — Tra email; nếu có người dùng thì lưu bản băm mã 6 số có hạn và gửi mã qua email. Gửi lỗi chỉ ghi log, response không đổi để không lộ email đã đăng ký. Gọi [UsersRepository.findByEmail](../../../../server/src/modules/users/users.repository.ts#L37), [sanitizeEmail](../../../../server/src/modules/auth/auth.service.ts#L18), [AuthRepository.createPasswordResetOtp](../../../../server/src/modules/auth/auth.repository.ts#L131), [EmailDeliveriesRepository.sendEmail](../../../../server/src/modules/emailDeliveries/emailDeliveries.repository.ts#L44). Được gọi từ [POST /auth/request-password-reset](../../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.resetPassword(email, otp, newPassword)](../../../../server/src/modules/auth/auth.service.ts#L224) — Tiêu thụ mã, cập nhật mật khẩu đã băm và thu hồi các phiên của tài khoản. Gọi [UsersRepository.findByEmail](../../../../server/src/modules/users/users.repository.ts#L37), [sanitizeEmail](../../../../server/src/modules/auth/auth.service.ts#L18), [AuthRepository.consumePasswordResetOtp](../../../../server/src/modules/auth/auth.repository.ts#L146), [UsersRepository.updatePassword](../../../../server/src/modules/users/users.repository.ts#L90), [hashPassword](../../../../server/src/modules/auth/auth.service.ts#L53), [AuthRepository.revokeUserSessions](../../../../server/src/modules/auth/auth.repository.ts#L99). Được gọi từ [POST /auth/reset-password](../../../../server/src/modules/auth/auth.routes.ts).

- [AuthService.changePassword(userId, currentPassword, newPassword)](../../../../server/src/modules/auth/auth.service.ts#L235) — Kiểm tra mật khẩu hiện tại trước khi băm mật khẩu mới và thu hồi các phiên. Gọi [UsersRepository.findAuthById](../../../../server/src/modules/users/users.repository.ts#L53), [UsersRepository.updatePassword](../../../../server/src/modules/users/users.repository.ts#L90), [hashPassword](../../../../server/src/modules/auth/auth.service.ts#L53), [AuthRepository.revokeUserSessions](../../../../server/src/modules/auth/auth.repository.ts#L99). Được gọi từ [POST /auth/change-password](../../../../server/src/modules/auth/auth.routes.ts).

### [jwt.service.ts](../../../../server/src/modules/auth/jwt.service.ts)

- [AccessTokenPayload](../../../../server/src/modules/auth/jwt.service.ts#L4) — Khai báo trong file: `export interface AccessTokenPayload { sub: string; role: string; status: string; iat: number; exp: number; }`.

- [JwtService.signAccessToken(user)](../../../../server/src/modules/auth/jwt.service.ts#L11) — Ký JWT mang dữ liệu nhận diện người dùng để client gọi API. Được gọi từ [AuthService.createTokenPair](../../../../server/src/modules/auth/auth.service.ts#L57).

- [JwtService.verifyAccessToken(token)](../../../../server/src/modules/auth/jwt.service.ts#L16) — Xác minh chữ ký và đọc danh tính từ access token đã nhận.

### [auth.repository.ts](../../../../server/src/modules/auth/auth.repository.ts)

- [secondsUntil(date)](../../../../server/src/modules/auth/auth.repository.ts#L8) — Đổi hạn chót thành số giây còn lại, tối thiểu một giây, cho thời hạn sống trong Redis. Được gọi từ [AuthRepository.createSession](../../../../server/src/modules/auth/auth.repository.ts#L50), [AuthRepository.createVerificationToken](../../../../server/src/modules/auth/auth.repository.ts#L112), [AuthRepository.createPasswordResetOtp](../../../../server/src/modules/auth/auth.repository.ts#L131).

- [isExpired(record)](../../../../server/src/modules/auth/auth.repository.ts#L12) — Bản ghi thiếu hoặc đã đến hạn được xem là hết hạn. Được gọi từ [AuthRepository.findSessionByHash](../../../../server/src/modules/auth/auth.repository.ts#L76), [AuthRepository.findVerificationToken](../../../../server/src/modules/auth/auth.repository.ts#L119), [AuthRepository.consumePasswordResetOtp](../../../../server/src/modules/auth/auth.repository.ts#L146), [AuthRepository.cleanupExpiredTokens](../../../../server/src/modules/auth/auth.repository.ts#L162).

- [assertMemoryAuthStoreAllowed()](../../../../server/src/modules/auth/auth.repository.ts#L16) — Chặn đường ghi vào bộ nhớ tiến trình khi chạy production. Được gọi từ [AuthRepository.createSession](../../../../server/src/modules/auth/auth.repository.ts#L50), [AuthRepository.createVerificationToken](../../../../server/src/modules/auth/auth.repository.ts#L112), [AuthRepository.createPasswordResetOtp](../../../../server/src/modules/auth/auth.repository.ts#L131).

- [redisSetJson(key, value, ttlSeconds)](../../../../server/src/modules/auth/auth.repository.ts#L22) — Tuần tự hóa bản ghi thành JSON và đặt khóa Redis có hạn dùng. Trả false nếu không có Redis. Được gọi từ [AuthRepository.createSession](../../../../server/src/modules/auth/auth.repository.ts#L50), [AuthRepository.createVerificationToken](../../../../server/src/modules/auth/auth.repository.ts#L112).

- [redisGetJson(key)](../../../../server/src/modules/auth/auth.repository.ts#L29) — Đọc chuỗi JSON theo khóa rồi giải mã, trả null khi thiếu. Được gọi từ [AuthRepository.findSessionByHash](../../../../server/src/modules/auth/auth.repository.ts#L76), [AuthRepository.findVerificationToken](../../../../server/src/modules/auth/auth.repository.ts#L119), [AuthRepository.consumePasswordResetOtp](../../../../server/src/modules/auth/auth.repository.ts#L146).

- [redisDelete(key)](../../../../server/src/modules/auth/auth.repository.ts#L36) — Xóa khóa, báo false nếu không có Redis để bên gọi xử lý bộ nhớ. Được gọi từ [AuthRepository.markVerificationUsed](../../../../server/src/modules/auth/auth.repository.ts#L125).


- [AuthRepository.createSession(_client, { userId, refreshTokenHash, expiresAt, ipAddress, userAgent })](../../../../server/src/modules/auth/auth.repository.ts#L50) — Lưu bản băm refresh token với hạn dùng và lập chỉ mục các phiên theo người. Nếu dùng bộ nhớ local, cập nhật cả hai Map. Gọi [redisSetJson](../../../../server/src/modules/auth/auth.repository.ts#L22), [secondsUntil](../../../../server/src/modules/auth/auth.repository.ts#L8), [assertMemoryAuthStoreAllowed](../../../../server/src/modules/auth/auth.repository.ts#L16). Được gọi từ [AuthService.createTokenPair](../../../../server/src/modules/auth/auth.service.ts#L57).

- [AuthRepository.findSessionByHash(_client, refreshTokenHash)](../../../../server/src/modules/auth/auth.repository.ts#L76) — Tìm phiên theo bản băm, bỏ phiên hết hạn hoặc đã thu hồi. Đọc tài khoản hiện tại từ PostgreSQL để lần refresh thấy cả thay đổi trạng thái. Gọi [redisGetJson](../../../../server/src/modules/auth/auth.repository.ts#L29), [isExpired](../../../../server/src/modules/auth/auth.repository.ts#L12). Được gọi từ [AuthService.refresh](../../../../server/src/modules/auth/auth.service.ts#L165).

- [AuthRepository.revokeSessionByHash(_client, refreshTokenHash)](../../../../server/src/modules/auth/auth.repository.ts#L93) — Xóa khóa phiên theo bản băm, trực tiếp bằng `redis.del` hoặc trong Map local khi không có Redis. Trả `true` nếu có phiên bị xóa. Được gọi từ [AuthService.refresh](../../../../server/src/modules/auth/auth.service.ts#L165), [AuthService.logout](../../../../server/src/modules/auth/auth.service.ts#L179).

- [AuthRepository.revokeUserSessions(_client, userId)](../../../../server/src/modules/auth/auth.repository.ts#L99) — Lấy toàn bộ mã phiên của người dùng, xóa từng phiên và chỉ mục. Hai thiết bị cùng tài khoản đều bị ảnh hưởng. Được gọi từ [AuthService.resetPassword](../../../../server/src/modules/auth/auth.service.ts#L224), [AuthService.changePassword](../../../../server/src/modules/auth/auth.service.ts#L235).

- [AuthRepository.createVerificationToken(_client, { userId, tokenHash, expiresAt })](../../../../server/src/modules/auth/auth.repository.ts#L112) — Lưu dấu kiểm tra mã xác minh và hạn dùng theo khóa email_verification. Gọi [redisSetJson](../../../../server/src/modules/auth/auth.repository.ts#L22), [secondsUntil](../../../../server/src/modules/auth/auth.repository.ts#L8), [assertMemoryAuthStoreAllowed](../../../../server/src/modules/auth/auth.repository.ts#L16). Được gọi từ [AuthService.register](../../../../server/src/modules/auth/auth.service.ts#L75).

- [AuthRepository.findVerificationToken(_client, tokenHash)](../../../../server/src/modules/auth/auth.repository.ts#L119) — Tìm bản ghi xác minh rồi kiểm tra hạn trước khi trả. Gọi [redisGetJson](../../../../server/src/modules/auth/auth.repository.ts#L29), [isExpired](../../../../server/src/modules/auth/auth.repository.ts#L12). Được gọi từ [AuthService.verifyEmail](../../../../server/src/modules/auth/auth.service.ts#L185).

- [AuthRepository.markVerificationUsed(_client, id)](../../../../server/src/modules/auth/auth.repository.ts#L125) — Xóa bản ghi mã xác minh đã dùng. Gọi [redisDelete](../../../../server/src/modules/auth/auth.repository.ts#L36). Được gọi từ [AuthService.verifyEmail](../../../../server/src/modules/auth/auth.service.ts#L185).

- [AuthRepository.createPasswordResetOtp(_client, { userId, tokenHash, expiresAt })](../../../../server/src/modules/auth/auth.repository.ts#L131) — Lưu bản băm mã đặt lại mật khẩu theo từng người dùng và đặt lại số lần thử; mã mới thay mã cũ. Gọi [secondsUntil](../../../../server/src/modules/auth/auth.repository.ts#L8), [assertMemoryAuthStoreAllowed](../../../../server/src/modules/auth/auth.repository.ts#L16). Được gọi từ [AuthService.requestPasswordReset](../../../../server/src/modules/auth/auth.service.ts#L196).

- [AuthRepository.consumePasswordResetOtp(_client, userId, tokenHash)](../../../../server/src/modules/auth/auth.repository.ts#L146) — Đếm lần thử rồi mới so mã, cho tối đa năm lần; mã đúng bị xóa nên chỉ dùng được một lần. Gọi [redisGetJson](../../../../server/src/modules/auth/auth.repository.ts#L29), [isExpired](../../../../server/src/modules/auth/auth.repository.ts#L12). Được gọi từ [AuthService.resetPassword](../../../../server/src/modules/auth/auth.service.ts#L224).

- [AuthRepository.cleanupExpiredTokens()](../../../../server/src/modules/auth/auth.repository.ts#L162) — Duyệt ba Map local và xóa bản ghi đã hết hạn; Redis có cơ chế thời hạn riêng. Gọi [isExpired](../../../../server/src/modules/auth/auth.repository.ts#L12).

### [auth.validation.ts](../../../../server/src/modules/auth/auth.validation.ts)

- [password](../../../../server/src/modules/auth/auth.validation.ts#L4) — Khai báo trong file: `password = z.string().min(8).max(128)`.

- [fitnessGoal](../../../../server/src/modules/auth/auth.validation.ts#L9) — Khai báo trong file: `fitnessGoal = z.enum(["lose_weight", "gain_muscle", "increase_strength"])`.

- [gender](../../../../server/src/modules/auth/auth.validation.ts#L10) — Khai báo trong file: `gender = z.enum(["male", "female"])`.

- [registerSchema](../../../../server/src/modules/auth/auth.validation.ts#L12) — Ràng buộc của từng trường bên dưới.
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

- [loginSchema](../../../../server/src/modules/auth/auth.validation.ts#L25) — Ràng buộc của từng trường bên dưới.
  - `email` — `z.string().email()`
  - `password` — `z.string().min(1)`

- [refreshSchema](../../../../server/src/modules/auth/auth.validation.ts#L30) — Ràng buộc của từng trường bên dưới.


- [mobileRefreshSchema](../../../../server/src/modules/auth/auth.validation.ts#L31) — Ràng buộc của từng trường bên dưới (khóa ngoài khai báo bị từ chối).
  - `refreshToken` — `z.string().min(20).max(512)`

- [MobileRefreshPayload](../../../../server/src/modules/auth/auth.validation.ts#L32) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `mobileRefreshSchema`.

- [logoutSchema](../../../../server/src/modules/auth/auth.validation.ts#L33) — Khai báo trong file: `logoutSchema = refreshSchema`.

- [verifyEmailSchema](../../../../server/src/modules/auth/auth.validation.ts#L34) — Ràng buộc của từng trường bên dưới.
  - `email` — `z.string().trim().email().max(320)`
  - `otp` — `z .string() .trim() .regex(/^\d{6}$/, "OTP must be 6 digits")`

- [requestPasswordResetSchema](../../../../server/src/modules/auth/auth.validation.ts#L38) — Ràng buộc của từng trường bên dưới.
  - `email` — `z.string().email()`

- [resetPasswordSchema](../../../../server/src/modules/auth/auth.validation.ts#L39) — Ràng buộc của từng trường bên dưới.
  - `email` — `z.string().trim().email().max(320)`
  - `otp` — `otp`
  - `newPassword` — `password`

- [changePasswordSchema](../../../../server/src/modules/auth/auth.validation.ts#L44) — Ràng buộc của từng trường bên dưới.
  - `currentPassword` — `z.string().min(1)`
  - `newPassword` — `password`

- [RegisterPayload](../../../../server/src/modules/auth/auth.validation.ts#L46) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `registerSchema`.

- [LoginPayload](../../../../server/src/modules/auth/auth.validation.ts#L47) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `loginSchema`.

- [VerifyEmailPayload](../../../../server/src/modules/auth/auth.validation.ts#L48) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `verifyEmailSchema`.

- [RequestPasswordResetPayload](../../../../server/src/modules/auth/auth.validation.ts#L49) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `requestPasswordResetSchema`.

- [ResetPasswordPayload](../../../../server/src/modules/auth/auth.validation.ts#L50) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `resetPasswordSchema`.

- [ChangePasswordPayload](../../../../server/src/modules/auth/auth.validation.ts#L51) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `changePasswordSchema`.

### [auth-persistence.types.ts](../../../../server/src/modules/auth/auth-persistence.types.ts)

- [StoredSession](../../../../server/src/modules/auth/auth-persistence.types.ts#L2) — Khai báo trong file: `export interface StoredSession { user_id: string; refresh_token_hash: string; expires_at: string; revoked_at: string | null; ip_address: string | null; user_agent: string | null; created_at: string; }`.

- [StoredToken](../../../../server/src/modules/auth/auth-persistence.types.ts#L11) — Khai báo trong file: `export interface StoredToken { id: string; user_id: string; token_hash: string; expires_at: string; }`.

- [SessionPayload](../../../../server/src/modules/auth/auth-persistence.types.ts#L17) — Khai báo trong file: `export interface SessionPayload extends RequestMeta { userId: string; refreshTokenHash: string; expiresAt: Date; }`.

- [TokenPayload](../../../../server/src/modules/auth/auth-persistence.types.ts#L22) — Khai báo trong file: `export interface TokenPayload { userId: string; tokenHash: string; expiresAt: Date; }`.

### [auth.types.ts](../../../../server/src/modules/auth/auth.types.ts)

- [RequestMeta](../../../../server/src/modules/auth/auth.types.ts#L1) — Khai báo trong file: `export interface RequestMeta { ipAddress?: string; userAgent?: string; }`.

- [TokenUser](../../../../server/src/modules/auth/auth.types.ts#L6) — Khai báo trong file: `export interface TokenUser { id: string; role: string; status: string; email_verified_at?: string | Date | null; }`.

### [refreshCookie.ts](../../../../server/src/modules/auth/refreshCookie.ts)

- [REFRESH_COOKIE_NAME](../../../../server/src/modules/auth/refreshCookie.ts#L5) — Khai báo trong file: `REFRESH_COOKIE_NAME = "fifb_refresh_token"`.

- [REFRESH_COOKIE_PATH](../../../../server/src/modules/auth/refreshCookie.ts#L6) — Khai báo trong file: `REFRESH_COOKIE_PATH = "/api/auth"`.

- [parseCookieHeader(header)](../../../../server/src/modules/auth/refreshCookie.ts#L8) — Tách từng cặp tên và giá trị từ header Cookie, giải mã giá trị và xử lý trường hợp chuỗi mã hóa lỗi. Được gọi từ [getRefreshTokenCookie](../../../../server/src/modules/auth/refreshCookie.ts#L41).

- [refreshCookieOptions(res, expiresAt)](../../../../server/src/modules/auth/refreshCookie.ts#L24) — Chọn path theo URL thường hoặc v1. Đặt HTTP-only, SameSite, Secure theo môi trường và thời hạn khi có. Được gọi từ [setRefreshTokenCookie](../../../../server/src/modules/auth/refreshCookie.ts#L45), [clearRefreshTokenCookie](../../../../server/src/modules/auth/refreshCookie.ts#L49).

- [getRefreshTokenCookie(req)](../../../../server/src/modules/auth/refreshCookie.ts#L41) — Đọc cookie fifb_refresh_token của request hoặc trả null. Gọi [parseCookieHeader](../../../../server/src/modules/auth/refreshCookie.ts#L8). Được gọi từ [POST /auth/refresh](../../../../server/src/modules/auth/auth.routes.ts), [POST /auth/logout](../../../../server/src/modules/auth/auth.routes.ts).

- [setRefreshTokenCookie(res, refreshToken, expiresAt)](../../../../server/src/modules/auth/refreshCookie.ts#L45) — Ghi refresh token lên response để trình duyệt lưu cookie. Gọi [refreshCookieOptions](../../../../server/src/modules/auth/refreshCookie.ts#L24). Được gọi từ [POST /auth/login](../../../../server/src/modules/auth/auth.routes.ts), [POST /auth/refresh](../../../../server/src/modules/auth/auth.routes.ts).

- [clearRefreshTokenCookie(res)](../../../../server/src/modules/auth/refreshCookie.ts#L49) — Yêu cầu trình duyệt xóa cookie theo đúng path và tùy chọn lúc cấp. Gọi [refreshCookieOptions](../../../../server/src/modules/auth/refreshCookie.ts#L24). Được gọi từ [POST /auth/logout](../../../../server/src/modules/auth/auth.routes.ts).
