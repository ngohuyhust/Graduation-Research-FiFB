# 05. Chiến lược kiểm thử

Mục tiêu là chứng minh bản Express trả lời **giống hệt** bản Nest, không chỉ là "test vẫn xanh".

## 1. Các lớp test

| Lớp | Bắt được lỗi gì | Khi nào chạy |
|---|---|---|
| **Contract (mới)** | Sai path, phiên bản, quyền, thứ tự middleware, validation, OpenAPI | Sau mỗi task code |
| **HTTP + unit (234 test có sẵn)** | Sai nghiệp vụ, envelope, cache, cookie | Sau mỗi task |
| **Integration (14 kịch bản)** | SQL chạy ngoài transaction, khóa, gửi trùng, Redis TTL | Sau các feature có ghi dữ liệu quan trọng và ở P4 |
| **E2E Flutter** | Luồng User và Admin thật, chạy trên Flutter Web | P4, trên CI |
| **iPhone thật** | Keychain, HTTPS, mất mạng, app xuống nền | Sau F10 và ở P4, làm tay |

Test mock không phát hiện được câu SQL chạy nhầm ngoài transaction. Vì vậy **integration test là điều kiện bắt buộc để merge**. E2E chạy trên web nên dùng cookie, không đi qua `/auth/mobile/*` và Keychain; phần đó chỉ có HTTP test và iPhone thật kiểm tra được.

## 2. Contract test

Đặt ở `server/tests/contract/`, dùng Jest snapshot, gọi qua `/api/v1`. Snapshot được ghi **một lần trên bản Nest** rồi khóa lại.

| Trường hợp, chạy cho từng route | Ghi lại |
|---|---|
| Không có token | status, body |
| Token hợp lệ nhưng sai role, dữ liệu cũng sai | Phải là 403, chứng minh quyền chạy trước validation |
| Tài khoản bị khóa, chưa xác minh email | status, body |
| Đủ quyền nhưng params, query hoặc body sai | status, body |
| 13 route v1 gọi qua `/api` | 404. Với prefix `/api` chỉ cần thêm một lần gọi `/api/health` |
| OpenAPI | `/api/openapi.json` trả đúng file đã xuất từ bản Nest |

Cách làm:

- Danh sách 72 route kèm quyền nằm trong một bảng cố định của test. Code không ép khai báo quyền, nên bảng này là nơi phát hiện route quên `requireAuth` hoặc `requireRole`.
- Danh sách route trong `openapi.json` phải khớp với bảng này.
- Bỏ `requestId` khỏi body trước khi so sánh.
- Limiter auth chỉ cho 20 lần mỗi 15 phút kể cả trong test. Chia route auth ra file riêng và giữ dưới 20 request mỗi file; mỗi file test của Jest có bộ đếm riêng.
- Sau khi ghi, chạy bằng `--ci` và không dùng `-u`. Snapshot thay đổi nghĩa là contract thay đổi.

## 3. Route cần bổ sung test trước khi chuyển

11 route này chưa có response 2xx nào trong unit/HTTP test. Phần recommendation hiện chỉ được kiểm tra bằng integration test. Viết test **trên bản Nest trước**, sau đó mới chuyển code.

| Feature | Route |
|---|---|
| Taxonomy | `DELETE /exercise-taxonomy/:kind/:id` |
| Workout plans | `GET /workout-plans/:id` |
| Workout sessions | `GET /workout-sessions/:id` |
| Recommendations | `POST /recommendations`, `POST /recommendations/:id/accept`, `POST /recommendations/:id/dismiss` |
| Điều chỉnh buổi tập | `POST …/substitutions`, `POST …/substitutions/accept`, `PUT …/feedback`, `GET …/suggestion`, `POST …/suggestion/accept` |

## 4. Sửa test có sẵn

| Đang viết | Đổi thành |
|---|---|
| `jest.spyOn(app.locals.nest.get(UsersRepository), "findById")` | `jest.spyOn(usersRepository, "findById")` |
| `jest.spyOn(app.locals.nest.get(DatabaseService), "query")` | `jest.spyOn(db, "query")` |
| `jest.mock` với `class … extends actual.…` | `jest.spyOn` lên hàm của module |
| `new FavoritesService(repoGiả, …)` | Gọi hàm service, mock hàm repository |
| `await app.locals.nest.close()` | Bỏ sau khi gỡ Nest |

**Nguyên tắc:** chỉ sửa phần chuẩn bị (mock, khởi tạo). Không sửa `expect` về status, body, SQL hoặc số lần gọi. Nếu buộc phải sửa `expect`, dừng lại và tìm nguyên nhân.

Được xóa: các kiểm tra riêng về DI của Nest, như test "users and auth resolve the same repository provider". Ghi rõ trong commit số test bị xóa.

## 5. Lệnh chạy

```bash
cd server

# Trong lúc làm một feature
npx jest --runInBand tests/favorites

# Trước mỗi commit
npm run lint && npm run format:check && npm run typecheck && npm run build && npm test
```

Integration cần Docker Desktop đang bật. Lệnh dưới phỏng theo `ci.yml` và chưa được chạy thử trên máy này. Cả hai container đều dùng một lần:

```bash
docker run -d --rm --name fifb-it-pg -e POSTGRES_DB=fifb_integration \
  -e POSTGRES_PASSWORD=postgres -p 127.0.0.1:5432:5432 postgres:17-alpine
docker run -d --rm --name fifb-it-redis -p 127.0.0.1:6379:6379 redis:7-alpine

# Chạy từ thư mục server, lần lượt với migrate rồi validate
docker run --rm -v "$PWD/flyway/sql:/flyway/sql:ro" \
  -v "$PWD/flyway/flyway.conf:/flyway/conf/flyway.conf:ro" \
  -e FLYWAY_URL=jdbc:postgresql://host.docker.internal:5432/fifb_integration \
  -e FLYWAY_USER=postgres -e FLYWAY_PASSWORD=postgres \
  redgate/flyway:13.10.0 migrate

FIFB_INTEGRATION_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/fifb_integration \
FIFB_INTEGRATION_REDIS_URL=redis://127.0.0.1:6379/15 npm run test:integration

docker stop fifb-it-pg fifb-it-redis
```

Bộ test từ chối database không phải local hoặc không tên `fifb_integration`.

## 6. Kiểm tra tay trước khi merge

Chạy trên **iPhone thật với bản đã ký**, trỏ tới bản Express qua HTTPS. Simulator chỉ dùng để thử nhanh trong lúc làm. Cách ký và cài đặt xem mục 5–7 của [FiFB-Guide](../FiFB-Guide/FiFB_Project_and_iOS_Guide.md).

```bash
cd mobile
flutter run --release -d ID_IPHONE --dart-define=API_BASE_URL=https://<api-thử>/api/v1
```

Ghi lại kiểu máy, phiên bản iOS, build number và commit của server.

**Kết nối và phiên đăng nhập**

- [ ] Safari trên iPhone mở được `https://<api-thử>/api/v1/health`.
- [ ] Đăng ký, nhận OTP, xác minh email, đăng nhập, đặt lại mật khẩu.
- [ ] Đóng hẳn app rồi mở lại: vẫn đăng nhập, tức là Keychain đọc và ghi được.
- [ ] Để access token hết hạn rồi thao tác tiếp: app tự refresh, không bị đăng xuất.
- [ ] Nhập sai mật khẩu: hiện đúng message của server.
- [ ] Đăng xuất rồi mở lại app: về màn hình đăng nhập.
- [ ] Cập nhật server từ Nest sang Express khi app đang đăng nhập: phiên vẫn dùng được.

**Luồng tập**

- [ ] Onboarding → nhận gợi ý → accept → Today Workout.
- [ ] Bắt đầu buổi, ghi hai set, bật chế độ máy bay, ghi thêm hai set, đóng/mở app, nối mạng và Retry sync: mỗi set xuất hiện đúng một lần.
- [ ] Đang đếm giờ nghỉ thì đưa app xuống nền rồi quay lại: thời gian còn lại đúng.
- [ ] Đổi bài, hoàn thành buổi, gửi feedback, nhận gợi ý tăng tải, xem lịch sử.
- [ ] Tìm bài tập, thêm và bỏ yêu thích.

**Admin trên app**

- [ ] Khóa rồi mở lại một tài khoản, duyệt bài tập, duyệt template, thêm/sửa/xóa taxonomy, xem audit.

**Server**

- [ ] Mở `/api/docs`, gọi thử một route có token.
