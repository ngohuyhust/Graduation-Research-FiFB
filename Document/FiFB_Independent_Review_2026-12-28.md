# FiFB — Review độc lập về ánh xạ API và logic nghiệp vụ

Ngày 28/12/2026 · Nhánh `fix/auth-service-failures` · Commit `edffab2e39b8f63885da77423ee008c53494ef28`

Tại thời điểm review, nhánh chưa merge và đi trước `origin/main` 4 commit. Báo cáo mô tả phiên bản này, chưa áp dụng bản sửa nào.

## Kết luận

Tài liệu khớp phần lớn với 72 route về đường dẫn, quyền và status thành công. OpenAPI còn thiếu lỗi thực tế và một số tài liệu tính năng mâu thuẫn nhau. Cần ưu tiên khắc phục nguy cơ kẹt tài khoản, thu hồi phiên không đầy đủ, cạn kết nối PostgreSQL và mất set offline. Khi viết lại recommendation, nên giữ kiểm tra chủ sở hữu, snapshot và cơ chế chống accept trùng.

## Phạm vi và kiểm chứng

Đối chiếu [thiết kế](Design/README.md), [contract](Design/03-api-contract.md), [transaction](Design/04-data-and-transactions.md), [mã lỗi](Design/05-error-mapping.md), các tài liệu tính năng còn hoạt động, [router](../server/src/routes.ts), [OpenAPI](../server/openapi.json), [migration](../server/flyway/sql) và [Flutter](../mobile/lib).

Kiểm thử trên bản sao tạm ngoài repo, PostgreSQL 17 và Redis 7 riêng trong Docker. Không dùng cấu hình database thật hoặc gửi email thật. Môi trường và script tạm đã được dọn sau review.

| Kiểm tra | Kết quả |
|---|---|
| npm run typecheck và npm run lint | Qua |
| npm test -- --ci | 715/715, 40 suite |
| npm test -- --ci tests/contract | 373/373, nằm trong bộ Jest trên |
| Flyway migrate → validate → migrate | 8 migration hợp lệ, lần hai không còn thay đổi |
| npm run test:integration | 15/15 |
| flutter analyze | Không có issue |
| flutter test | 80/80 |
| Ba test Flutter bổ sung ngoài repo | Cả ba tái hiện lỗi #4, #7, #8 |

Có 59 route dùng chung /api và /api/v1, 13 route chỉ có ở v1. Trong 71 route tính năng và một route health, không thấy thiếu method/path khi đối chiếu danh sách. Metadata của 24 bảng trong data.md khớp về danh sách cột, khả năng nhận NULL và sự hiện diện của giá trị mặc định. Việc kiểm tra này không bảo đảm mọi giá trị Zod nhận đều lưu được.

## Phát hiện theo mức độ

Đường dẫn rút gọn dùng S cho [server/src/modules](../server/src/modules), M cho [mobile/lib](../mobile/lib), D cho [Document/Design/features](Design/features). Số dòng theo commit đã review. “Đã tái hiện” có thể dùng mock hoặc chủ động gây lỗi như mô tả trong từng dòng. “Suy ra từ code” chưa được xác nhận bằng chạy thử tình huống đó.

| # | Mức | Loại | File:dòng | Tình huống cụ thể | Đang xảy ra | Nên là | Bằng chứng |
|---|---|---|---|---|---|---|---|
| 1 | Nghiêm trọng | Code | S/auth/auth.service.ts:185–192 | PostgreSQL rollback sau xác minh | OTP đã bị xóa, tài khoản vẫn pending | Cho phép phục hồi sau rollback | Đã tái hiện, gây lỗi sau markVerified rồi thử lại mã đúng, nhận 400 |
| 2 | Nghiêm trọng | Code | S/users/users.repository.ts:97–102,139–145 và M/admin/admin_records.dart:235 | Admin Activate tài khoản chưa xác minh | Active nhưng email_verified_at null, không thể tự xác minh | Chặn chuyển trạng thái này hoặc có quy trình xác minh riêng | Đã tái hiện, verify 400 và login 403 |
| 3 | Nghiêm trọng | Code | S/auth/auth.service.ts:165–175,224–242 và S/auth/auth.repository.ts:63–65,99–105 | Refresh xen giữa đổi mật khẩu | Phiên mới sống sót sau thu hồi | Kiểm tra phiên bản xác thực theo tài khoản | Đã tái hiện, dừng trước createSession, đổi mật khẩu rồi tiếp tục, token mới vẫn refresh được |
| 4 | Nghiêm trọng | Code | M/workouts/session_repository.dart:43–47,142–174 và M/shell/app_shell.dart:176–183 | Hai repository cùng ghi offline | Đọc cùng trạng thái cũ rồi ghi đè, mất một set | Tuần tự hóa theo user và session xuyên instance | Đã tái hiện, Future.wait hai lần queue dùng chung store, chỉ còn 1/2 set |
| 5 | Nghiêm trọng | Code | S/users/users.service.ts:39–47 và M/admin/admin_records.dart:235–242 | Admin cuối cùng tự khóa | Không thể tự mở lại qua API | Bảo vệ admin hoạt động cuối cùng | Đã tái hiện tự khóa 200, tự mở 403. Hậu quả mất quyền quản trị phụ thuộc số admin còn lại |
| 6 | Cao | Cả hai | S/auth/auth.repository.ts:76–89 và S/auth/auth.service.ts:166 | Nhiều refresh đồng thời | Transaction giữ connection rồi db.query chờ connection khác | Dùng client hiện có | Đã tái hiện, 10 refresh cho total=10, idle=0, waiting=10 |
| 7 | Cao | Code | M/workouts/live_workout_page.dart:222–229,440–449 | Sửa set chỉ có 20 kg rồi lưu | Reps null thành 8 theo mục tiêu | Giữ null khi sửa | Đã tái hiện bằng widget test, nhận 8 thay vì null |
| 8 | Cao | Code | M/workouts/session_repository.dart:197–232 và M/workouts/live_workout_page.dart:125–130 | PATCH hoàn tất thành công, GET sau đó mất mạng | Xóa pending nhưng cache vẫn hiện buổi mở. PUT và DELETE cũng không cập nhật cache | Cập nhật hoặc đánh dấu cache cũ | Đã tái hiện ở repository với PATCH, pending null và completed_at null |
| 9 | Cao | Code | S/exercises/exercises.service.ts:78–109 và S/exercises/exercises.repository.ts:137–139,195–205 | Hai admin duyệt đồng thời | Cùng đọc pending, cả hai ghi thành công | Khóa dòng hoặc UPDATE có điều kiện | Đã tái hiện, hai approve tạo hai notification exercise_active |
| 10 | Cao | Code | S/workoutSessions/workoutSessions.repository.ts:45–53,179–187 và S/recommendations/adaptive-session.service.ts:50–58 | Bài trong plan bị ngừng | Vẫn bắt đầu được nhưng không ghi set hoặc đổi được bài đó | Cho thay hoặc bỏ qua bài ngừng | Đã tái hiện, deactivate rồi start, thử ghi và đổi bài |
| 11 | Cao | Code | S/recommendations/adaptive-session.service.ts:139–170,189–202 | Bài bị ngừng sau preview tăng tạ | Accept vẫn applied=true | Kiểm tra lại active trước khi áp dụng | Đã tái hiện, deactivate giữa preview và accept |
| 12 | Cao | Code | S/workoutSessions/workoutSessions.service.ts:8–35 và workoutSessions.repository.ts:303 | Node ở múi giờ Việt Nam | Ngày từ PostgreSQL chuyển ISO bị lùi một ngày | Dùng ngày lịch theo múi giờ nghiệp vụ | Đã tái hiện với TZ=Asia/Ho_Chi_Minh, hôm qua cho currentStreak=0 |
| 13 | Cao | Code | S/exercises/exercises.service.ts:42–49 và server/src/utils/cache.ts:5–15 | Redis lỗi khi xóa cache sau commit | API báo 500 dù đã tạo bài, retry có thể tạo trùng | Tách kết quả ghi khỏi lỗi cache và có cơ chế làm mới lại | Đã tái hiện, giả lập redis.del lỗi, DB có một bài |
| 14 | Cao | Code | S/exercises/exercises.validation.ts:9,17 và exercises.repository.ts:173 | PATCH rejected thành active | Bỏ qua review, có thể giữ lý do từ chối cũ và thiếu thông báo | Dùng chung quy tắc chuyển trạng thái | Suy ra từ code |
| 15 | Cao | Code | M/workouts/live_workout_page.dart:569–580,794–798 và S/workoutPlans/workoutPlans.service.ts:10–20 | Hai vị trí cùng bài trong một ngày | Cả hai thẻ hiện chung set theo exercise_id | Gắn log với slot hoặc cấm lặp trong ngày | Suy ra từ code |
| 16 | Cao | Code | S/auth/auth.service.ts:75–123 và S/emailDeliveries/emailDeliveries.repository.ts:12–22 | Gửi thư thành công rồi COMMIT lỗi | OTP không có tài khoản tương ứng | Có trạng thái gửi và cơ chế phục hồi nhất quán | Đã tái hiện, mock một lần gửi rồi gây lỗi COMMIT, DB có 0 user tương ứng |
| 17 | Trung bình | Code | S/auth/auth.service.ts:224–242 và server/src/middlewares/auth.ts:17–33 | Đổi mật khẩu | Access token cũ còn dùng được tới hết hạn, mặc định 15 phút | Chốt chính sách thu hồi tức thì | Đã tái hiện, auth/me 200 trong khi refresh cũ bị từ chối |
| 18 | Trung bình | Code | S/auth/auth.repository.ts:133–153 | Tạo mã reset mới lúc đang dùng mã cũ | GET, INCR, DEL riêng biệt có thể xóa mã mới | Tiêu thụ nguyên tử đúng phiên bản mã | Suy ra từ code |
| 19 | Trung bình | Code | S/auth/auth.repository.ts:65,93–105,169–171 | Xoay phiên nhiều lần | Hash cũ lưu trong user_sessions không TTL | Dọn chỉ mục khi thu hồi và hết hạn | Suy ra từ code |
| 20 | Trung bình | Code | server/src/socket/index.ts:18–38 và S/users/users.service.ts:45–68 | Khóa người đang kết nối | Socket cũ còn ở phòng nhận thông báo | Ngắt kết nối hoặc kiểm tra lại quyền | Suy ra từ code |
| 21 | Trung bình | Code | S/workoutSessions/workoutSessions.repository.ts:274,290–303,318–326 | Buổi chưa xong | Top và progression tính set, tổng buổi và volume không tính | Thống nhất phạm vi hoặc ghi rõ số tạm | Đã tái hiện, totalSessions=0 nhưng top có 2 set |
| 22 | Trung bình | Code | S/workoutSessions/workoutSessions.repository.ts:321 | Tổng reps vượt integer | sum ép int gây 500 | Giữ kiểu tổng đủ lớn | Đã tái hiện, ghi 2147483647 và 1 đều 201, progression 500 |
| 23 | Trung bình | Code | S/users/users.validation.ts:14–15 và server/flyway/sql/V1__initial_schema.sql:48–49 | weight=1e-60 | Zod cho qua, PostgreSQL real từ chối | Giới hạn dưới hợp lý, trả 400 | Đã tái hiện, PATCH nhận 500 out of range |
| 24 | Trung bình | Code | S/users/users.validation.ts:8 và server/src/middlewares/errorHandler.ts:43–65 | fullName chứa U+0000 | PostgreSQL text từ chối, API 500 | Trả 400 khi validate | Đã tái hiện bằng PATCH profile |
| 25 | Trung bình | Cả hai | S/workoutSessions/workoutSessions.repository.ts:230–248 và D/workoutSessions/api.md:55–56 | PUT có restEndsAt hoặc clientOperationId | Schema nhận, SQL bỏ qua | Tách input PUT khỏi POST hoặc triển khai đúng hành vi | Đã tái hiện, PUT thành công nhưng rest_ends_at vẫn null |
| 26 | Trung bình | Code | S/exercises/exercises.service.ts:54–66 | Chỉ thay dụng cụ | Audit thiếu mapping cũ và mới | Ghi các nhóm liên kết thay đổi | Đã tái hiện, old/new chỉ khác updated_at |
| 27 | Trung bình | Code | S/users/users.repository.ts:139–145 và S/exercises/exercises.repository.ts:137–139 | Hai admin cùng sửa | oldValues có thể không phải giá trị ngay trước lần ghi | Khóa dòng trước khi đọc | Suy ra từ code |
| 28 | Trung bình | Code | M/workouts/session_repository.dart:83–117,224–229 | Start gặp 409 hoặc queue gặp lỗi cố định ngoài 400/404/409 | Có thể giữ pending không thể tự phục hồi | Phân loại retry và hỗ trợ xử lý thủ công | Suy ra từ code, chưa xác nhận tần suất |
| 29 | Trung bình | Cả hai | S/auth/refreshCookie.ts:29 và Design/03-api-contract.md:21 | Login qua /API/V1/auth/login | Express nhận nhưng cookie Path=/api/auth | Thống nhất URL và phạm vi cookie | Đã tái hiện, login 200 và kiểm tra Set-Cookie |
| 30 | Trung bình | Code | S/workoutSessions/workoutSessions.repository.ts:179–185 và S/recommendations/adaptive-session.service.ts:47–49,141 | UUID chữ hoa | So sánh chuỗi khác so sánh UUID của DB | Chuẩn hóa trước khi so | Suy ra từ code |
| 31 | Trung bình | Code | S/recommendations/adaptive-session.service.ts:62–70 | Nhiều slot cùng bài đã tập một phần | Trừ cùng số set nhiều lần, tính thiếu thời gian | Phân bổ theo slot | Suy ra từ code |
| 32 | Trung bình | Code | client/src/pages/admin/AdminEmailDeliveriesPage.jsx:27 và S/emailDeliveries/emailDeliveries.repository.ts:31–36 | Xem người nhận trên React | Đọc row.to thay vì recipient_email | Đọc đúng field | Suy ra từ code, spec đã ghi nhận |
| 33 | Thấp | Tài liệu | D/exercises/data.md:72 và api.md:66 | PATCH chỉ có equipmentIds rỗng | data.md nói xóa mọi nhóm, code giữ nhóm khác | Sửa data.md theo api.md | Đã tái hiện, số mapping từ 1,1,1,1 thành 1,0,1,1 |
| 34 | Thấp | Tài liệu | D/emailDeliveries/data.md:18 và S/auth/auth.service.ts:113,218 | Tra thời điểm gửi | Tài liệu nói luôn sau commit | Đăng ký trước commit, reset sau commit | Đã tái hiện nhánh đăng ký ở #16 |
| 35 | Thấp | Tài liệu | server/openapi.json:14892,15109,16664,16881 | Login và refresh | Thiếu 401, 403 | Khai báo lỗi xác thực | Đã tái hiện refresh thiếu cookie trả 401 UNAUTHENTICATED |
| 36 | Thấp | Tài liệu | server/openapi.json:4 và server/src/middlewares/errorHandler.ts:14–27 | Body quá lớn hoặc charset lạ | Thiếu 413, 415 | Thêm response chung | Đã tái hiện PAYLOAD_TOO_LARGE và UNSUPPORTED_MEDIA_TYPE |
| 37 | Thấp | Tài liệu | server/openapi.json:4 | GET health | Có 409 dù không có nhánh xung đột | Liệt kê lỗi có thể xảy ra theo route | Suy ra từ code |
| 38 | Thấp | Tài liệu | server/openapi.json:10210 và S/workoutSessions/workoutSessions.validation.ts:27–43 | Tạo set chỉ có exerciseId | OpenAPI thiếu yêu cầu có reps, weight hoặc duration | Mô tả điều kiện liên trường | Suy ra từ code |
| 39 | Thấp | Tài liệu | server/openapi.json:17291 và S/users/users.validation.ts:8–17 | PATCH chỉ có field lạ | OpenAPI cấm, Zod bỏ field và trả 200 | Phân biệt strict và bỏ field lạ | Đã tái hiện PATCH users/me trả 200 |
| 40 | Thấp | Tài liệu | D/recommendations/data-mapping.md:15 và S/recommendations/recommendations.service.ts:137–145 | Đổi hồ sơ nhưng plan giữ nguyên | Tài liệu nói phải preview lại, code vẫn accept | Ghi rõ điều kiện hết hiệu lực | Đã tái hiện đổi 45 thành 50 phút, accept hai lần cùng planId |
| 41 | Thấp | Tài liệu | Design/03-api-contract.md:47 và S/auth/auth.routes.ts:85–89 | Xin reset mật khẩu | Contract yêu cầu object, route trả data null | Ghi ngoại lệ | Suy ra từ code |
| 42 | Thấp | Tài liệu | D/auth/data.md:32,46 và Design/04-data-and-transactions.md:26 | Đọc quy tắc transaction | Quy tắc đúng nhưng refresh đang vi phạm | Sửa #6 và đối chiếu lại tài liệu | Đã tái hiện ở #6 |

## Những phần đã hoạt động đúng và các giới hạn

- **Auth.** Hai đăng ký đồng thời cùng email cho một thành công, một 409 và một lần gọi gửi thư giả lập. Resend có timeout 10 giây nhưng giữ kết nối trong lúc chờ. Nếu nhà cung cấp nhận thư trước khi timeout, rollback vẫn có thể để lại thư không dùng được.
- **Quyền.** Chưa thấy truy cập chéo tài khoản trong plan, session, set, favorite, notification, recommendation và training profile đã kiểm tra. HTTP đọc lại tài khoản, còn Socket.IO cần xử lý #20.
- **Plan.** Kiểm tra thứ tự theo ngày, weekday trùng, lịch tham chiếu ngày rỗng và kiểm tra lại schedule trong transaction khi PATCH. Today lấy weekday địa phương và chỉ lấy plan active. Cần giải quyết #10 và #15.
- **Buổi tập.** Snapshot và khóa chống trùng hoạt động. Đã tạo set 2 reps, sửa thành 5, hoàn tất rồi gửi lại POST cũ. Kết quả vẫn chỉ có một set 5 reps. Xóa mềm và kiểm tra operation trước trạng thái hoàn tất nên được giữ. Đồng hồ dùng thời điểm kết thúc tuyệt đối.
- **Thông báo.** Đổi trạng thái user và review bài ghi notification trong transaction, phát sau commit. Cần xem xét trường hợp markAllRead phát 0 đúng lúc có thông báo mới. Tạo bài và thay đổi taxonomy chưa có audit riêng.
- **Flutter.** Các field chính của user, exercise, profile, Today, plan, session, log, recommendation và audit khớp cách đặt tên server. App nhận 200/201, chuyển 204 thành map rỗng, refresh một lần nếu request được bảo vệ gặp 401, xóa phiên khi restore gặp 401/403. Queue đánh dấu rejected với 400/404/409, giữ các lỗi khác. Start chỉ xóa pending khi 400/404. Lỗi Zod hiện message chung, chưa dùng fieldErrors.
- **OpenAPI.** Nhiều data schema thành công còn để trống. Nên bổ sung PublicUser, Exercise, WorkoutPlan, WorkoutSession, ExerciseLog và cấu trúc phân trang để kiểm tra được kiểu dữ liệu thực tế.

## Recommendation khi viết lại

**Lỗi logic** nằm ở #10, #11, #15 và #31. Điều kiện preview cũ ở #40 cần thống nhất với tài liệu. Template lặp cùng kiểu vận động có thể chọn trùng bài vì chưa loại bài đã chọn trong ngày.

**Nên giữ** bộ lọc active và approved, đủ dụng cụ, trình độ, loại bài không thích, chừa thời gian tối thiểu cho các vị trí sau và trả problem nếu không có phương án. Giữ input/result/rule version, khóa run, tính lại khi accept, trả cùng planId khi lặp, chỉ đổi snapshot buổi hiện tại và chỉ nhận feedback cho bài đã ghi trong buổi hoàn tất.

**Nên đánh giá lại** trọng số mục tiêu +2, cơ ưu tiên +3, thích +4, quá khó −3 và tập gần đây −1. Xem lại cách gắn giảm mỡ với bài timed, mặc định 2×8 hoặc 30 giây, nghỉ 60 giây, nhận biết bodyweight bằng tên dụng cụ, phân hạng bằng ID, tính thời gian theo hai set và tăng tạ cố định 2,5%. Đây là đề xuất thiết kế, chưa phải lỗi đã xác nhận.

Đã thử lịch sử một set 12 reps ở 20 kg, đánh giá easy, buổi mới có mục tiêu ba set. Server đề xuất 20,5 kg × 8. Luật hiện không yêu cầu đủ số set mục tiêu trước khi tăng tạ.

## Test cần bổ sung hoặc sửa

| File:dòng | Khoảng trống |
|---|---|
| server/tests/auth.repository.test.ts:23–27 | Đang yêu cầu gọi db.query, củng cố lỗi #6. Cần kiểm tra client.query |
| server/tests/contract/openapi.test.ts:18–32 | So danh sách, hash và file JSON không chứng minh response thực tế khớp schema |
| server/tests/schema-alignment.test.ts:13–42 | Regex và tài liệu SQL cũ không xác thực cột, FK, CHECK, Zod hay aggregate trên V1–V8 |
| server/tests/auth.service.test.ts:146,237,268 | Mock thứ tự gọi chưa kiểm tra refresh xen giữa thu hồi |
| server/tests/workoutSessions.service.test.ts:23–32 | Date tự tạo không mô phỏng PostgreSQL date tại nửa đêm địa phương |
| mobile/test/live_workout_test.dart:526–590 | Fixture reps thực bằng mục tiêu, bỏ sót trường hợp null. Bổ sung cả hai repository và lỗi GET sau ghi |
| server/tests/integration/backend.integration.ts:652–738 | Năm hồ sơ kiểm tra ràng buộc, chưa chứng minh hiệu quả tập luyện. Baseline chỉ dùng nhóm cơ nên thiếu nhiều bộ lọc |

## Quy tắc cần chủ dự án quyết định

1. Admin có được kích hoạt tài khoản chưa xác minh, tự khóa hoặc khóa admin cuối cùng không?
2. Đổi mật khẩu có thu hồi access token tức thì không? Mở khóa có khôi phục phiên cũ không?
3. Cho phép lặp bài trong một ngày hay bắt buộc định danh slot? Xử lý bài inactive trong plan cũ ra sao?
4. Buổi không set có tính streak không? Buổi chưa hoàn tất có tính thành tích không? Chọn ngày bắt đầu hay kết thúc và múi giờ nào?
5. Đổi hồ sơ nhưng kết quả giống nhau có cần preview mới không? Có cần đủ số set trước khi tăng tạ? Trường limitations tác động thế nào?
6. Có bắt buộc audit tạo bài và quản lý taxonomy không? Visibility public và trainer_visible là metadata hay quyền chia sẻ thực tế?

## Phần chưa kiểm tra được

Không gửi Resend thật, chưa kiểm tra Upstash, thiết bị iOS/Android thật, flutter drive toàn hành trình, nhiều thiết bị Socket.IO hoặc tải production. Chưa chạy mọi tổ hợp input và lỗi hạ tầng cho từng endpoint. Lỗi #4 đã tái hiện ở repository, chưa xác định tần suất qua điều hướng thật. React chỉ được xem ở phần API còn hoạt động. Chưa đánh giá chuyên môn hoặc hiệu quả tập luyện trên người dùng thật.

## Thứ tự sửa đề xuất

1. **P0** — Sửa #1–6. Kiểm tra rollback OTP, giới hạn admin cuối cùng, refresh đồng thời, đổi mật khẩu và ghi offline không mất set.
2. **P1** — Sửa sai dữ liệu khi edit, cache sau ghi, thống kê, múi giờ, vòng đời bài và duyệt đồng thời.
3. **P2** — Đồng bộ tài liệu, bổ sung kiểm thử contract theo response thực tế và viết lại recommendation sau khi chốt luật.
