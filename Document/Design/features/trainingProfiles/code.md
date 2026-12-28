# Khai báo hồ sơ tập luyện: mã nguồn

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · [Gửi gì, trả về gì](data-mapping.md) · **Mã nguồn** · [Mục lục](../../README.md)

## Tìm trong mã nguồn

Các đường dẫn dưới đây viết sau tiền tố API. Route này dùng riêng tiền tố `/api/v1`. Ký hiệu bắt đầu bằng `:` là mã thật được thay vào khi gọi.

- `GET /users/me/training-profile`
- `PUT /users/me/training-profile`

[training_profile_page.dart](../../../../mobile/lib/training/training_profile_page.dart) · [training_profile_test.dart](../../../../mobile/test/training_profile_test.dart) · [trainingProfiles.routes.ts](../../../../server/src/modules/trainingProfiles/trainingProfiles.routes.ts) · [trainingProfiles.service.ts](../../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts)

## Đọc từng file và hàm

Xem [cách gắn tiền tố](../../../../server/src/routes.ts) và [route Express](../../../../server/src/modules/trainingProfiles/trainingProfiles.routes.ts) để biết quyền, schema và hàm được gọi. Các tên service và repository bên dưới chỉ module xuất hàm.

### [trainingProfiles.service.ts](../../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts)


- [TrainingProfilesService.get(userId, client)](../../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L7) — Đọc hồ sơ và dùng các truy vấn con để gom ID dụng cụ, cơ ưu tiên và bài không thích thành mảng. Chưa khai báo thì trả null. Được gọi từ [RecommendationsService.inputs](../../../../server/src/modules/recommendations/recommendations.service.ts#L48), [GET /users/me/training-profile](../../../../server/src/modules/trainingProfiles/trainingProfiles.routes.ts), [TrainingProfilesService.save](../../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L21).

- [TrainingProfilesService.save(userId, profile)](../../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L21) — Khóa dòng chủ tài khoản để hai lần lưu không xen kẽ. Kiểm tra từng nhóm ID trước khi upsert hồ sơ. Thay các liên kết dụng cụ và nhóm cơ, thay nhóm disliked, rồi đọc lại trong cùng giao dịch. Gọi [TrainingProfilesService.get](../../../../server/src/modules/trainingProfiles/trainingProfiles.service.ts#L7). Được gọi từ [PUT /users/me/training-profile](../../../../server/src/modules/trainingProfiles/trainingProfiles.routes.ts).

### [trainingProfiles.validation.ts](../../../../server/src/modules/trainingProfiles/trainingProfiles.validation.ts)

- [ids](../../../../server/src/modules/trainingProfiles/trainingProfiles.validation.ts#L3) — Khai báo trong file: `ids = z .array(z.string().uuid()) .max(100) .refine((items) => new Set(items).size === items.length, "Duplicate IDs")`.

- [trainingProfileSchema](../../../../server/src/modules/trainingProfiles/trainingProfiles.validation.ts#L7) — Ràng buộc của từng trường bên dưới (khóa ngoài khai báo bị từ chối).
  - `goal` — `z.enum(["general_fitness", "build_muscle", "lose_fat", "strength"])`
  - `experienceLevel` — `z.enum(["beginner", "intermediate", "advanced"])`
  - `daysPerWeek` — `z.number().int().min(1).max(7)`
  - `sessionMinutes` — `z.number().int().min(15).max(180)`
  - `location` — `z.enum(["home", "gym", "both"])`
  - `equipmentIds` — `ids`
  - `priorityMuscleIds` — `ids`
  - `dislikedExerciseIds` — `ids`
  - `limitations` — `z.string().trim().max(1000)`

- [TrainingProfile](../../../../server/src/modules/trainingProfiles/trainingProfiles.validation.ts#L20) — TypeScript suy kiểu dữ liệu đã kiểm tra từ `trainingProfileSchema`.
