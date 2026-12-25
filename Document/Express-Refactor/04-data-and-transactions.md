# 04. Dữ liệu, transaction và trạng thái dùng chung

Database không đổi trong đợt này: **không thêm, không sửa file nào trong `server/flyway/sql/`**. File này liệt kê những chỗ mà việc bỏ class có thể làm sai dữ liệu.

## 1. Dữ liệu theo feature

| Feature | Bảng chính |
|---|---|
| Auth, users | `app_users`; session và token nằm ở Redis |
| Training profile | `user_training_profiles`, `user_available_equipments`, `user_priority_muscles`, `user_exercise_preferences` |
| Exercises, taxonomy | `exercises`, `body_parts`, `equipments`, `muscles` và 3 bảng nối |
| Favorites | `favorite_exercises` |
| Workout plans | `workout_plans`, `workout_plan_items` |
| Workout sessions | `workout_sessions`, `session_exercise_logs` |
| Recommendations | `recommendation_exercises`, `recommendation_templates`, `recommendation_runs`, `recommendation_feedback` |
| Trainer | `trainer_profiles`, chỉ được ghi khi đăng ký với role `trainer` |
| Vận hành | `notifications`, `audit_logs` |
| Giữ trong database, server không còn dùng | `trainer_certificates`, `trainer_reviews`, `trainer_connection_requests`, `user_trainer_connections`, `chat_messages` |

## 2. Danh sách transaction phải soát

Sau khi chuyển mỗi hàm, mở lại callback và đánh dấu: mọi câu SQL bên trong đều chạy bằng biến client của transaction.

| Feature | Hàm | Các bước phải cùng thành công hoặc cùng hủy |
|---|---|---|
| Auth | `register` | Kiểm tra email, tạo user, tạo trainer profile nếu có |
| Auth | `login`, `refresh`, `logout`, `verifyEmail`, `requestPasswordReset`, `resetPassword`, `changePassword` | Đọc/ghi user; phần session/token nằm ở Redis, xem mục 3 |
| Users | `updateUserStatus` | Đổi trạng thái, audit, notification |
| Training profile | `save` | Khóa user, kiểm tra ID, thay toàn bộ 4 bảng, đọc lại |
| Exercises | `createExercise`, `updateExercise`, `reviewExercise` | Exercise, bảng nối, audit, notification |
| Favorites | `addFavorite` | Kiểm tra bài active, thêm favorite |
| Workout plans | `create`, `update` | Plan, items, kiểm tra lịch |
| Workout sessions | `create`, `addLog`, `changeLog` | Khóa, kiểm tra gửi trùng, ghi |
| Recommendations | `reviewTemplate`, `preview`, `dismiss`, `accept` | Khóa run, tính lại, tạo plan, đánh dấu accepted |
| Điều chỉnh buổi tập | `substitution`, `feedback`, `suggestion`, `accept` | Khóa session, tính lại, ghi snapshot và run |

### Bốn chỗ rủi ro nhất

Các hàm này có client mặc định. Quên truyền client thì **không báo lỗi**, chỉ đọc sai dữ liệu hoặc bỏ qua khóa.

| Hàm được gọi | Nơi gọi trong transaction |
|---|---|
| `usersRepository.findByEmail(email, client)` | `authService.register` |
| `usersRepository.findAuthById(id, client)` | `authService.changePassword` |
| `trainingProfilesService.get(userId, client)` | `trainingProfilesService.save` |
| `trainingProfilesService.get(userId, client)` | `recommendationsService.inputs` |

`usersRepository.findById` cũng có client mặc định, nhưng hiện chỉ được gọi ngoài transaction.

## 3. Redis và bộ nhớ trong process

| Dữ liệu | Nơi lưu | Lưu ý khi chuyển |
|---|---|---|
| Session đăng nhập, OTP, token reset | Redis; `Map` trong process khi Redis tắt ngoài production | Bốn `Map` chuyển thành biến cấp module, chỉ khởi tạo một lần |
| Lịch sử gửi email | Mảng trong process | Chuyển thành biến cấp module; mất khi restart như hiện tại |
| Cache `exercises:`, `taxonomy:` | Redis | Giữ prefix để `invalidateByPrefix` vẫn xóa đúng |
| Cache `stats:<userId>` | Redis, 1800 giây | Xóa sau mỗi lần ghi session hoặc set |
| Rate limit | Redis, hoặc bộ nhớ khi không cấu hình Redis | Tạo limiter **một lần**, dùng chung cho hai prefix |

- **Redis không rollback cùng PostgreSQL.** `AuthRepository` nhận `client` nhưng không dùng. Khi chuyển, giữ nguyên thứ tự lệnh trong `auth.service.ts`.
- Trạng thái cấp module không tự làm sạch giữa các test như khi `new` class. Test tương ứng cần nạp lại module bằng `jest.isolateModules` hoặc `jest.resetModules`.

## 4. Chống gửi trùng

Flutter gửi lại nguyên request khi mất mạng, nên các bước sau không được đổi thứ tự:

1. **Tạo session:** `pg_advisory_xact_lock` theo `userId:clientOperationId` → tìm bản ghi cũ → so nội dung → tạo mới.
2. **Thêm set:** khóa session bằng `FOR UPDATE` → tìm `clientOperationId` cũ → **sau đó** mới kiểm tra session đã hoàn thành chưa. Nhờ vậy gửi lại một set cũ vẫn thành công sau khi buổi tập kết thúc.
3. **Accept recommendation:** khóa run bằng `FOR UPDATE` → nếu đã accept thì trả `planId` cũ → tính lại và so sánh → tạo plan.

## 5. Socket.IO

Socket chỉ còn đẩy `notification:new` và `notification:count`. `notifications.repository` gọi `emitters`, `emitters` lấy `io` từ `socket/index`. Sau khi chuyển, `socket/index` import `usersRepository` và hàm JWT; hai file này không được import ngược lại notifications để tránh vòng.
