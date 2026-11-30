# Tài khoản và thông tin cá nhân

Lan đổi số điện thoại. Đây là thông tin của tài khoản, còn dụng cụ và số buổi muốn tập thuộc hồ sơ tập luyện.

## Lần theo mã khi sửa thông tin cá nhân trên web

[ProfilePage.jsx · saveProfile](../../../client/src/pages/user/ProfilePage.jsx#L61) → [userApi.js · updateProfile](../../../client/src/api/userApi.js#L6) → [UsersController.updateMe](../../../server/src/modules/users/users.controller.ts#L19) → [UsersService.updateOwnProfile](../../../server/src/modules/users/users.service.ts#L27) → [UsersRepository.updateProfile](../../../server/src/modules/users/users.repository.ts#L67)

saveProfile chuyển dữ liệu từ form sang payload API, trong đó số đo cần đổi từ chuỗi nhập thành số. AuthGuard đặt danh tính lên request. Controller chuyển id và các trường đã qua kiểm tra xuống service. Repository chạy UPDATE, service kiểm tra kết quả rồi gọi publicUser để lọc và đổi tên field. Đây là lý do UI dùng fullName trong khi cơ sở dữ liệu dùng full_name.

```mermaid
sequenceDiagram
    autonumber
    participant UI as ProfilePage
    participant P0 as UsersController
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

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Các tuyến dùng chung có tiền tố `/api` trên React và `/api/v1` trên Flutter. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /users/me`
- `PATCH /users/me`
- `GET /users`
- `PATCH /users/:id/status`
- `GET /users/:id`

[ProfilePage.jsx](../../../client/src/pages/user/ProfilePage.jsx) · [app_shell.dart](../../../mobile/lib/shell/app_shell.dart) · [users.controller.ts](../../../server/src/modules/users/users.controller.ts) · [users.service.ts](../../../server/src/modules/users/users.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [users-persistence.module.ts](../../../server/src/modules/users/users-persistence.module.ts)

**UsersPersistenceModule**. Dùng module `DatabaseModule`. Nest khởi tạo `UsersRepository`. Cho module khác dùng `UsersRepository`.

### [users.module.ts](../../../server/src/modules/users/users.module.ts)

**UsersModule**. Dùng module `AuditModule`, `NotificationsModule`, `HttpModule`, `DatabaseModule`, `UsersPersistenceModule`. Nhận request qua `UsersController`. Nest khởi tạo `UsersService`. Cho module khác dùng `UsersService`, `UsersPersistenceModule`.

### [users.controller.ts](../../../server/src/modules/users/users.controller.ts)

**UsersController** · `@Controller("users")` `@UseGuards(AuthGuard)`

- [UsersController.constructor(service)](../../../server/src/modules/users/users.controller.ts#L12) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [UsersController.me(req)](../../../server/src/modules/users/users.controller.ts#L14) — Nest ánh xạ `@Get("me")` tới phương thức này. Đặt kết quả trong phản hồi thành công của API. Gọi [UsersService.getOwnProfile](../../../server/src/modules/users/users.service.ts#L23).

- [UsersController.updateMe(req, body)](../../../server/src/modules/users/users.controller.ts#L19) — Nest ánh xạ `@Patch("me")` tới phương thức này. Dữ liệu đi qua `updateProfileSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [UsersService.updateOwnProfile](../../../server/src/modules/users/users.service.ts#L27).

- [UsersController.list(query)](../../../server/src/modules/users/users.controller.ts#L31) — Nest ánh xạ `@Get()` tới phương thức này. Dữ liệu đi qua `usersQuerySchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [UsersService.listUsers](../../../server/src/modules/users/users.service.ts#L33).

- [UsersController.updateStatus(req, { id }, body)](../../../server/src/modules/users/users.controller.ts#L37) — Nest ánh xạ `@Patch(":id/status")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`, `statusSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [UsersService.updateUserStatus](../../../server/src/modules/users/users.service.ts#L49).

- [UsersController.getById({ id })](../../../server/src/modules/users/users.controller.ts#L54) — Nest ánh xạ `@Get(":id")` tới phương thức này. Dữ liệu đi qua `uuidParamSchema`. Đặt kết quả trong phản hồi thành công của API. Gọi [UsersService.getUserById](../../../server/src/modules/users/users.service.ts#L43).

### [users.service.ts](../../../server/src/modules/users/users.service.ts)

- [UsersService.constructor(auditRepository, notificationRepository, repository, database)](../../../server/src/modules/users/users.service.ts#L16) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `auditRepository`, `notificationRepository`, `repository`, `database`.

- [UsersService.getOwnProfile(user)](../../../server/src/modules/users/users.service.ts#L23) — Chuyển bản ghi người dùng đã xác thực sang dữ liệu công khai. Gọi [publicUser](../../../server/src/modules/users/users.presenter.ts#L2). Được gọi từ [UsersController.me](../../../server/src/modules/users/users.controller.ts#L14).

- [UsersService.updateOwnProfile(userId, payload)](../../../server/src/modules/users/users.service.ts#L27) — Lưu hồ sơ của chính chủ, kiểm tra có dòng kết quả và lọc dữ liệu trả ra. Gọi [UsersRepository.updateProfile](../../../server/src/modules/users/users.repository.ts#L67), [publicUser](../../../server/src/modules/users/users.presenter.ts#L2). Được gọi từ [UsersController.updateMe](../../../server/src/modules/users/users.controller.ts#L19).

- [UsersService.listUsers(query)](../../../server/src/modules/users/users.service.ts#L33) — Lọc trường công khai của từng dòng trước khi phân trang cho Admin. Gọi [UsersRepository.listUsers](../../../server/src/modules/users/users.repository.ts#L119). Được gọi từ [AdminService.listUsers](../../../server/src/modules/admin/admin.service.ts#L21), [UsersController.list](../../../server/src/modules/users/users.controller.ts#L31).

- [UsersService.getUserById(id)](../../../server/src/modules/users/users.service.ts#L43) — Đọc tài khoản theo ID, chặn kết quả rỗng rồi trình bày trường công khai. Gọi [UsersRepository.findById](../../../server/src/modules/users/users.repository.ts#L51), [publicUser](../../../server/src/modules/users/users.presenter.ts#L2). Được gọi từ [UsersController.getById](../../../server/src/modules/users/users.controller.ts#L54).

- [UsersService.updateUserStatus(actor, targetUserId, status, requestMeta)](../../../server/src/modules/users/users.service.ts#L49) — Đổi trạng thái trong giao dịch, ghi nhật ký trước/sau và tạo thông báo cho người chịu tác động. Gọi [UsersRepository.setStatus](../../../server/src/modules/users/users.repository.ts#L147), [AuditRepository.createAudit](../../../server/src/modules/audit/audit.repository.ts#L20), [NotificationsRepository.createNotification](../../../server/src/modules/notifications/notifications.repository.ts#L21), [publicUser](../../../server/src/modules/users/users.presenter.ts#L2). Được gọi từ [AdminService.updateUserStatus](../../../server/src/modules/admin/admin.service.ts#L25), [UsersController.updateStatus](../../../server/src/modules/users/users.controller.ts#L37).

### [users.repository.ts](../../../server/src/modules/users/users.repository.ts)

- [selectable](../../../server/src/modules/users/users.repository.ts#L8) — Khai báo trong file: `selectable = ` id, email, full_name, phone, avatar_url, role, status, email_verified_at, last_login_at, password_changed_at, fitness_goal, experience_level, gender, weight, height, created_at, updated_at ``.

- [UsersRepository.constructor(database)](../../../server/src/modules/users/users.repository.ts#L16) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `database`.

- [UsersRepository.createUser(client, user)](../../../server/src/modules/users/users.repository.ts#L18) — INSERT tài khoản với mật khẩu đã băm và các trường đăng ký. Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L86).

- [UsersRepository.findByEmail(email, client)](../../../server/src/modules/users/users.repository.ts#L43) — Tra theo email phục vụ đăng ký, đăng nhập và khôi phục. Được gọi từ [AuthService.register](../../../server/src/modules/auth/auth.service.ts#L86), [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L126), [AuthService.requestPasswordReset](../../../server/src/modules/auth/auth.service.ts#L193).

- [UsersRepository.findById(id, client)](../../../server/src/modules/users/users.repository.ts#L51) — Tra tài khoản theo mã để service đọc thông tin. Được gọi từ [UsersService.getUserById](../../../server/src/modules/users/users.service.ts#L43).

- [UsersRepository.findAuthById(id, client)](../../../server/src/modules/users/users.repository.ts#L59) — Lấy dữ liệu tài khoản cần cho kiểm tra xác thực. Được gọi từ [AuthService.changePassword](../../../server/src/modules/auth/auth.service.ts#L226).

- [UsersRepository.updateProfile(id, payload)](../../../server/src/modules/users/users.repository.ts#L67) — Ghi các trường hồ sơ theo ID người dùng. Được gọi từ [UsersService.updateOwnProfile](../../../server/src/modules/users/users.service.ts#L27).

- [UsersRepository.updatePassword(client, id, passwordHash)](../../../server/src/modules/users/users.repository.ts#L96) — Thay bản băm mật khẩu của đúng tài khoản. Được gọi từ [AuthService.resetPassword](../../../server/src/modules/auth/auth.service.ts#L216), [AuthService.changePassword](../../../server/src/modules/auth/auth.service.ts#L226).

- [UsersRepository.markVerified(client, id)](../../../server/src/modules/users/users.repository.ts#L103) — Ghi thời điểm xác minh email và cập nhật trạng thái tài khoản. Được gọi từ [AuthService.verifyEmail](../../../server/src/modules/auth/auth.service.ts#L183).

- [UsersRepository.touchLastLogin(id)](../../../server/src/modules/users/users.repository.ts#L113) — Ghi lại thời điểm đăng nhập thành công. Được gọi từ [AuthService.login](../../../server/src/modules/auth/auth.service.ts#L126).

- [UsersRepository.listUsers({ page, limit, role, status, keyword })](../../../server/src/modules/users/users.repository.ts#L119) — Ghép điều kiện lọc theo tham số, đếm và lấy một trang người dùng. Được gọi từ [UsersService.listUsers](../../../server/src/modules/users/users.service.ts#L33).

- [UsersRepository.setStatus(client, id, status)](../../../server/src/modules/users/users.repository.ts#L147) — Lấy trạng thái trước và sau khi đổi để service ghi audit. Được gọi từ [UsersService.updateUserStatus](../../../server/src/modules/users/users.service.ts#L49).

### [users.validation.ts](../../../server/src/modules/users/users.validation.ts)

- [fitnessGoal](../../../server/src/modules/users/users.validation.ts#L4) — Khai báo trong file: `fitnessGoal = z.enum(["lose_weight", "gain_muscle", "increase_strength"])`.

- [gender](../../../server/src/modules/users/users.validation.ts#L5) — Khai báo trong file: `gender = z.enum(["male", "female"])`.

- [updateProfileSchema](../../../server/src/modules/users/users.validation.ts#L7) — Ràng buộc của từng trường bên dưới.
  - `fullName` — `z.string().trim().min(1).max(120).optional()`
  - `phone` — `z.string().trim().min(1).max(40).optional()`
  - `avatarUrl` — `z.string().url().optional()`
  - `fitnessGoal` — `fitnessGoal.optional()`
  - `gender` — `gender.optional()`
  - `weight` — `z.number().positive().max(500).optional()`
  - `height` — `z.number().positive().max(300).optional()`
  - `experienceLevel` — `z.enum(["beginner", "intermediate", "advanced"]).optional()`

- [usersQuerySchema](../../../server/src/modules/users/users.validation.ts#L18) — Ràng buộc của từng trường bên dưới.
  - `page` — `z.coerce.number().int().positive().default(1)`
  - `limit` — `z.coerce.number().int().positive().max(100).default(20)`
  - `role` — `z.enum(["user", "trainer", "admin"]).optional()`
  - `status` — `z.enum(["active", "locked", "disabled", "pending_verification"]).optional()`
  - `keyword` — `z.string().trim().max(120).optional()`

- [statusSchema](../../../server/src/modules/users/users.validation.ts#L26) — Ràng buộc của từng trường bên dưới.
  - `status` — `z.enum(["active", "locked", "disabled", "pending_verification"])`

- [UpdateProfile](../../../server/src/modules/users/users.validation.ts#L28) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `updateProfileSchema`.

- [UsersQuery](../../../server/src/modules/users/users.validation.ts#L29) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `usersQuerySchema`.

- [UserStatus](../../../server/src/modules/users/users.validation.ts#L30) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `statusSchema`.

### [users.types.ts](../../../server/src/modules/users/users.types.ts)

- [Timestamp](../../../server/src/modules/users/users.types.ts#L3) — Khai báo trong file: `type Timestamp = Date | string`.

- [UserRole](../../../server/src/modules/users/users.types.ts#L4) — Khai báo trong file: `export type UserRole = "user" | "trainer" | "admin"`.

- [UserRow](../../../server/src/modules/users/users.types.ts#L6) — Các trường của cấu trúc gồm `id`, `email`, `full_name`, `phone`, `avatar_url`, `role`, `status`, `email_verified_at`, `last_login_at`, `password_changed_at`, `fitness_goal`, `experience_level`, `gender`, `weight`, `height`, `created_at`, `updated_at`.

- [PasswordUserRow](../../../server/src/modules/users/users.types.ts#L26) — Khai báo trong file: `export interface PasswordUserRow extends UserRow { password_hash: string; }`.

- [CreateUser](../../../server/src/modules/users/users.types.ts#L30) — Khai báo trong file: `export type CreateUser = UpdateProfile & { email: string; phone: string; passwordHash: string; role?: UserRole; status: UserStatus; }`.

### [users.presenter.ts](../../../server/src/modules/users/users.presenter.ts)

- [publicUser(user)](../../../server/src/modules/users/users.presenter.ts#L2) — Chọn trường được phép hiển thị và đổi tên cột sang tên thuộc tính API. Trả null nếu đầu vào thiếu, giữ password_hash ngoài phản hồi. Được gọi từ [AuthController.register](../../../server/src/modules/auth/auth.controller.ts#L36), [AuthController.me](../../../server/src/modules/auth/auth.controller.ts#L84), [AuthController.verifyEmail](../../../server/src/modules/auth/auth.controller.ts#L90), [UsersService.getOwnProfile](../../../server/src/modules/users/users.service.ts#L23), [UsersService.updateOwnProfile](../../../server/src/modules/users/users.service.ts#L27), [UsersService.getUserById](../../../server/src/modules/users/users.service.ts#L43), [UsersService.updateUserStatus](../../../server/src/modules/users/users.service.ts#L49).

[Về mục lục dự án](../README.md)
