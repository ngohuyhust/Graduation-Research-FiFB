# 04. Dữ liệu, transaction và trạng thái dùng chung

Phần dùng chung của tầng dữ liệu. Cột, ràng buộc và transaction của từng tính năng nằm trong `features/<tính năng>/data.md`.

## 1. Dữ liệu theo tính năng

| Tính năng | Bảng sở hữu |
|---|---|
| [Đăng ký, đăng nhập và khôi phục phiên](features/auth/data.md) | `trainer_profiles` |
| [Tài khoản và thông tin cá nhân](features/users/data.md) | `app_users` |
| [Khai báo hồ sơ tập luyện](features/trainingProfiles/data.md) | `user_training_profiles`, `user_available_equipments`, `user_priority_muscles`, `user_exercise_preferences` |
| [Danh mục dụng cụ, bộ phận và nhóm cơ](features/exerciseTaxonomy/data.md) | `body_parts`, `equipments`, `muscles` |
| [Thư viện bài tập và duyệt bài](features/exercises/data.md) | `exercises`, `exercise_body_parts`, `exercise_equipments`, `exercise_muscles` |
| [Đánh dấu bài tập yêu thích](features/favorites/data.md) | `favorite_exercises` |
| [Soạn lịch tập và xem buổi hôm nay](features/workoutPlans/data.md) | `workout_plans`, `workout_plan_items` |
| [Tập trực tiếp, lưu set, phục hồi và thống kê](features/workoutSessions/data.md) | `workout_sessions`, `session_exercise_logs` |
| [Gợi ý lịch, đổi bài và điều chỉnh mức tập](features/recommendations/data.md) | `recommendation_exercises`, `recommendation_templates`, `recommendation_runs`, `recommendation_feedback` |
| [Thông báo trong ứng dụng và số chưa đọc](features/notifications/data.md) | `notifications` |
| [Nhật ký thao tác quản trị](features/audit/data.md) | `audit_logs` |
| [Gửi email và tra kết quả gửi](features/emailDeliveries/data.md) | Không có; lưu trong process |
| [Admin](features/admin/spec.md) | Không có; dùng bảng của users, audit |
| Giữ trong database, server không còn dùng | `trainer_certificates`, `trainer_reviews`, `trainer_connection_requests`, `user_trainer_connections`, `chat_messages` |

## 2. Quy tắc transaction

Mọi câu SQL trong callback phải chạy bằng biến client của transaction.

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

| Dữ liệu | Nơi lưu | Lưu ý |
|---|---|---|
| Session đăng nhập, OTP xác minh email, OTP đặt lại mật khẩu | Redis; `Map` trong process khi Redis tắt ngoài production | Bốn `Map` là biến cấp module |
| Lịch sử gửi email | Mảng trong process | Biến cấp module; mất khi restart |
| Cache `exercises:`, `taxonomy:` | Redis | Giữ prefix để `invalidateByPrefix` vẫn xóa đúng |
| Cache `stats:<userId>` | Redis, 1800 giây | Xóa sau mỗi lần ghi session hoặc set |
| Rate limit | Redis, hoặc bộ nhớ khi không cấu hình Redis | Tạo limiter **một lần**, dùng chung cho hai prefix |

- **Redis không rollback cùng PostgreSQL.** `auth.repository` nhận `client` nhưng không dùng, nên thứ tự lệnh trong `auth.service.ts` rất quan trọng.
- Trạng thái cấp module không tự làm sạch giữa các test. Test tương ứng cần nạp lại module bằng `jest.isolateModules` hoặc `jest.resetModules`.

## 4. Chống gửi trùng

Flutter gửi lại nguyên request khi mất mạng. Thứ tự bước bắt buộc nằm ở [workoutSessions](features/workoutSessions/data.md#chống-gửi-trùng) và [recommendations](features/recommendations/data.md#chống-gửi-trùng).
