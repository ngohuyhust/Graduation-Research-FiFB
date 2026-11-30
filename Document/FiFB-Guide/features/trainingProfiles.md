# Khai báo hồ sơ tập luyện

Lan mới tập, có tạ đơn và muốn tập ba buổi mỗi tuần. Bộ gợi ý cần biết các lựa chọn này trước khi chọn lịch.

## Lần theo mã khi hoàn tất form hồ sơ tập

[training_profile_page.dart · save](../../../mobile/lib/training/training_profile_page.dart#L118) → [auth_repository.dart · authorized](../../../mobile/lib/auth/auth_repository.dart#L83) → [TrainingProfilesController.save](../../../server/src/modules/trainingProfiles/trainingProfiles.controller.ts#L19) → [TrainingProfilesService.save](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L23)

save gom các lựa chọn hiện tại thành một đối tượng. authorized gắn access token, pipe kiểm tra toàn bộ form. Khóa FOR UPDATE trên tài khoản cũng xử lý được lần lưu đầu tiên khi chưa có dòng hồ sơ để khóa. Service đối chiếu số ID hợp lệ trước khi thay các liên kết rồi gọi get(userId, db) bằng chính kết nối đang ghi. Kết quả phản ánh trọn lần lưu; lỗi kiểm tra làm giao dịch dừng trước khi có hồ sơ nửa cũ nửa mới.

```mermaid
sequenceDiagram
    autonumber
    participant UI as training_profile_page
    participant P0 as TrainingProfilesController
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

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Controller này dùng riêng tiền tố `/api/v1`. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /users/me/training-profile`
- `PUT /users/me/training-profile`

[training_profile_page.dart](../../../mobile/lib/training/training_profile_page.dart) · [training_profile_test.dart](../../../mobile/test/training_profile_test.dart) · [trainingProfiles.controller.ts](../../../server/src/modules/trainingProfiles/trainingProfiles.controller.ts) · [trainingProfiles.service.ts](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts)

## Đọc từng file và hàm

Tên hàm dẫn tới dòng khai báo. Các liên kết trong mô tả dẫn sang phần được gọi; những nhánh có điều kiện được giải thích ở từng bước.

### [trainingProfiles.module.ts](../../../server/src/modules/trainingProfiles/trainingProfiles.module.ts)

**TrainingProfilesModule**. Dùng module `DatabaseModule`, `HttpModule`. Nhận request qua `TrainingProfilesController`. Nest khởi tạo `TrainingProfilesService`. Cho module khác dùng `TrainingProfilesService`.

### [trainingProfiles.controller.ts](../../../server/src/modules/trainingProfiles/trainingProfiles.controller.ts)

**TrainingProfilesController** · `@Controller({ path: "users/me/training-profile", version: "1" })` `@UseGuards(AuthGuard)` `@Roles("user")`

- [TrainingProfilesController.constructor(service)](../../../server/src/modules/trainingProfiles/trainingProfiles.controller.ts#L11) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `service`.

- [TrainingProfilesController.get(req)](../../../server/src/modules/trainingProfiles/trainingProfiles.controller.ts#L13) — Nest ánh xạ `@Get()` tới phương thức này. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainingProfilesService.get](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L9).

- [TrainingProfilesController.save(req, body)](../../../server/src/modules/trainingProfiles/trainingProfiles.controller.ts#L19) — Nest ánh xạ `@Put()` tới phương thức này. Dữ liệu đi qua `trainingProfileSchema`. Dùng ID trong phiên làm chủ thao tác. Đặt kết quả trong phản hồi thành công của API. Gọi [TrainingProfilesService.save](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L23).

### [trainingProfiles.service.ts](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts)

- [TrainingProfilesService.constructor(db)](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L7) — Nest truyền các phụ thuộc vào instance khi khởi tạo: `db`.

- [TrainingProfilesService.get(userId, db)](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L9) — Đọc hồ sơ và dùng các truy vấn con để gom ID dụng cụ, cơ ưu tiên và bài không thích thành mảng. Chưa khai báo thì trả null. Được gọi từ [RecommendationsService.inputs](../../../server/src/modules/recommendations/recommendations.service.ts#L16), [TrainingProfilesController.get](../../../server/src/modules/trainingProfiles/trainingProfiles.controller.ts#L13), [TrainingProfilesService.save](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L23).

- [TrainingProfilesService.save(userId, profile)](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L23) — Khóa dòng chủ tài khoản để hai lần lưu không xen kẽ. Kiểm tra từng nhóm ID trước khi upsert hồ sơ. Thay các liên kết dụng cụ và nhóm cơ, thay nhóm disliked, rồi đọc lại trong cùng giao dịch. Gọi [TrainingProfilesService.get](../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L9). Được gọi từ [TrainingProfilesController.save](../../../server/src/modules/trainingProfiles/trainingProfiles.controller.ts#L19).

### [trainingProfiles.validation.ts](../../../server/src/modules/trainingProfiles/trainingProfiles.validation.ts)

- [ids](../../../server/src/modules/trainingProfiles/trainingProfiles.validation.ts#L3) — Khai báo trong file: `ids = z .array(z.string().uuid()) .max(100) .refine((items) => new Set(items).size === items.length, "Duplicate IDs")`.

- [trainingProfileSchema](../../../server/src/modules/trainingProfiles/trainingProfiles.validation.ts#L7) — Ràng buộc của từng trường bên dưới (khóa ngoài khai báo bị từ chối).
  - `goal` — `z.enum(["general_fitness", "build_muscle", "lose_fat", "strength"])`
  - `experienceLevel` — `z.enum(["beginner", "intermediate", "advanced"])`
  - `daysPerWeek` — `z.number().int().min(1).max(7)`
  - `sessionMinutes` — `z.number().int().min(15).max(180)`
  - `location` — `z.enum(["home", "gym", "both"])`
  - `equipmentIds` — `ids`
  - `priorityMuscleIds` — `ids`
  - `dislikedExerciseIds` — `ids`
  - `limitations` — `z.string().trim().max(1000)`

- [TrainingProfile](../../../server/src/modules/trainingProfiles/trainingProfiles.validation.ts#L20) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `trainingProfileSchema`.

[Về mục lục dự án](../README.md)
