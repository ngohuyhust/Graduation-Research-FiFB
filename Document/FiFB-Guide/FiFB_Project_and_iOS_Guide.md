# FiFB · Hiểu dự án và đưa ứng dụng lên iPhone

Bản đọc mã nguồn ngày 30/11/2026, tại commit `4a182e2`. Hướng triển khai trong tài liệu là dùng **Flutter hiện có làm ứng dụng iOS**, giữ NestJS làm API và PostgreSQL làm nơi lưu dữ liệu. Repo đã có Xcode workspace, scheme Runner, màn hình và nghiệp vụ viết bằng Dart. Bạn có thể bắt đầu bằng việc chạy một buổi tập trên Simulator, sau đó kiểm tra khả năng khôi phục dữ liệu trên iPhone thật. TestFlight là mốc tiếp theo nếu bạn cần gửi bản cài cho giảng viên hoặc người thử.

| Bạn đang muốn làm gì? | Bắt đầu từ đâu |
| --- | --- |
| Hiểu đề tài để trình bày | Mục 1–3, đặc biệt là ví dụ chọn bài và luồng lưu set |
| Chạy demo trên Mac lần đầu | Mục 4 nếu cần dựng API, sau đó mục 5–6 |
| Đã có API thử nghiệm chạy HTTPS | Kiểm tra API đã migrate đến V8, chuyển thẳng đến mục 5 |
| Cài lên iPhone hoặc gửi bản beta | Mục 7–9 |
| Biết nên làm gì tiếp theo | Mục 10, với tiêu chí nghiệm thu từng mốc |

## 1. FiFB giải quyết bài toán gì?

Một người mới tập cần biết hôm nay tập gì, chọn bài phù hợp với dụng cụ, ghi lại từng hiệp (set), rồi xem lại kết quả để quyết định buổi sau. Trên Flutter, người dùng có thể đi từ đăng ký, xác minh email, khai báo hồ sơ tập, tìm bài, tạo hoặc nhận gợi ý lịch tập, đến mở buổi tập và lưu kết quả. Đây là luồng xuyên suốt phù hợp nhất cho một bản demo đồ án.

| Vai trò | Chức năng thể hiện trong mã nguồn |
| --- | --- |
| User | Flutter có onboarding, hồ sơ, thư viện và bài yêu thích, lịch tập, gợi ý, ghi set, nghỉ, tạm dừng, lịch sử và mở lại buổi tập. |
| Admin | Flutter đã phân quyền và có khu điều hướng riêng. Các màn nghiệp vụ như duyệt bài, quản lý tài khoản, chứng chỉ, nhật ký và email chủ yếu nằm ở React. |
| Trainer | Web có hồ sơ huấn luyện viên, yêu cầu kết nối, chứng chỉ, đánh giá và chat. Luồng đăng nhập Flutter hướng Trainer về web. |

Khi lên iOS, phần mang sang là các màn và luồng **đã có ở Flutter**. Phần việc riêng của Apple tập trung ở Runner, kết nối API, lưu trữ Keychain, vòng đời ứng dụng, ký và phân phối. Nếu bạn muốn giao diện viết hoàn toàn bằng SwiftUI, đó là một dự án client mới, cần triển khai lại các luồng trên.

## 2. Bản đồ repo và đường đi của dữ liệu

| Vị trí | Vai trò | Nên mở gì trước |
| --- | --- | --- |
| `mobile/` | App Flutter cho iOS, Android và web. `main.dart` chọn API và kho token, `app.dart` điều hướng theo trạng thái đăng nhập, shell chọn màn theo vai trò. | [Khởi động Flutter](../../mobile/lib/main.dart) · [Router](../../mobile/lib/app.dart) · [Shell](../../mobile/lib/shell/app_shell.dart) |
| `server/` | NestJS trên Express, kiểm tra JWT/quyền, xác thực đầu vào Zod, xử lý nghiệp vụ, SQL và giao tiếp thời gian thực. | [Khởi động server](../../server/src/server.ts) · [Cấu hình HTTP và version](../../server/src/app.ts) · [Các module](../../server/src/modules) |
| `client/` | Web React + Vite. Các route cho biết nhanh chức năng thực có ở User, Trainer, Admin. | [Bảng route React](../../client/src/routes/AppRoutes.jsx) · [Lớp API](../../client/src/api) |
| `server/flyway/` | Lịch sử schema và dữ liệu nền dùng khi dựng môi trường. | [SQL theo phiên bản](../../server/flyway/sql) |
| `server/scripts/` | Import dữ liệu ExerciseDB và các công cụ chất lượng dữ liệu. Danh mục lõi cho gợi ý đã được đưa vào V8. | [Các script](../../server/scripts) |
| Hạ tầng | Compose chạy Flyway, API, Redis và web. Render blueprint mô tả deploy API từ main. GitHub Actions định nghĩa các kiểm tra. | [Compose](../../docker-compose.yml) · [Render](../../render.yaml) · [CI](../../.github/workflows/ci.yml) |
| `Document/`, `Tools/` | Kế hoạch đồ án, báo cáo GR1/GR2, sơ đồ Astah, tài liệu API và script đồng bộ tài liệu từ Drive. Dùng kế hoạch để hiểu mục tiêu, dùng mã nguồn và migration để xác định hiện trạng. | [Kế hoạch](../../Document/FiFB_Final_Development_Plan.md) · [API](../../Document/API.md) · [Sơ đồ](../../Document/Diagram) · [Script đồng bộ](../../Tools/sync-gr.ps1) |

```mermaid
flowchart LR
    IOS[Flutter trên iPhone] -->|REST /api/v1| API[NestJS]
    IOS --> KC[Keychain trên iPhone]
    WEB[React trên trình duyệt] -->|REST /api| API
    WEB <-->|Socket.IO chat và thông báo| RT[Socket server]
    RT --> SVC[Service nghiệp vụ]
    API --> SVC
    SVC --> PG[(PostgreSQL)]
    SVC --> RD[(Redis hoặc Upstash)]
    SVC --> MAIL[SendGrid]
```

PostgreSQL giữ người dùng, bài tập, lịch, buổi tập và các set đã đồng bộ. Redis phục vụ phiên xác thực, cache và giới hạn tần suất. SendGrid phục vụ xác minh email và đặt lại mật khẩu. Điện thoại gọi API qua HTTP(S). Mọi cấu hình kết nối database, Redis, JWT secret và SendGrid thuộc về server.

### Các nhóm API cần biết

| Nhóm | Khi nào app dùng |
| --- | --- |
| Auth, users, trainingProfiles | Đăng ký/xác minh, đăng nhập, làm mới phiên, lấy tài khoản hiện tại, đọc/ghi hồ sơ tập qua `/api/v1/users/me/training-profile`. |
| Exercises, exerciseTaxonomy, favorites | Tìm kiếm có phân trang, lọc theo dụng cụ/nhóm cơ/bộ phận, xem hướng dẫn và lưu bài yêu thích. |
| WorkoutPlans, workoutSessions | Tách lịch dự kiến khỏi buổi thực tế. Có API bắt đầu buổi, đọc lại, thêm/sửa/xóa log, thống kê và tiến độ từng bài. |
| Recommendations | Tạo bản gợi ý, chấp nhận/bỏ qua, đổi bài, ghi feedback và gợi ý mức tập cho buổi đang mở. |
| Trainers, connections, certificates, reviews, chat, notifications | Các nghiệp vụ kết nối người tập với trainer, nhắn tin và thông báo trên web. |
| Admin, audit, emailDeliveries | Quản trị tài khoản/nội dung, theo dõi hoạt động và lịch sử gửi thư. Lịch sử gửi thư hiện được giữ trong tiến trình. |

Khi sửa API dùng chung, kiểm tra cả React ở `/api` và Flutter ở `/api/v1`. Controller dùng phiên bản mặc định có thể phục vụ cả hai, còn một số controller mới khai báo riêng version 1. Giữ tên field và cấu trúc phản hồi, ví dụ `{ "success": true, "data": ..., "message": "OK" }`. Xem endpoint và validator thực tế qua Swagger ở `http://localhost:4000/api/docs`; đối chiếu dữ liệu trả về với controller và test khi cần viết màn mới. [Cấu hình API](../../server/src/app.ts) · [Test backend](../../server/tests)

## 3. Ba luồng nên đọc kỹ trước khi sửa app

### Đăng nhập và mở lại app

iPhone gửi thông tin đăng nhập tới `/api/v1/auth/mobile/login`. Access token phục vụ request hiện tại và nằm trong bộ nhớ. Refresh token được ghi qua `flutter_secure_storage` với khóa `fifb.refreshToken`. Khi mở lại app, `auth.restore()` khôi phục phiên. Khi access token hết hạn, app dùng endpoint mobile refresh, lưu token đã xoay vòng và thử lại request. Trình duyệt dùng refresh cookie HTTP-only. Vì vậy kiểm thử đăng nhập thành công trên Chrome mới chỉ bao phủ một trong hai đường xác thực. [Khởi động](../../mobile/lib/main.dart) · [Kho token](../../mobile/lib/auth/token_store.dart) · [Xử lý auth](../../mobile/lib/auth/auth_repository.dart)

Trên iPhone, hãy thử cả tình huống mở app khi mất mạng và mở lại sau logout. Mất mạng lúc khởi động phải cho thử lại. Logout cần server thu hồi phiên thành công. Email reset hiện có luồng web và ô nhập token trong app. Nếu yêu cầu bấm liên kết trong Mail để mở thẳng FiFB, cần triển khai và kiểm thử Universal Links riêng. [Hướng dẫn auth hiện có](../../mobile/README.md)

### Từ hồ sơ đến gợi ý lịch tập

Ví dụ một người mới chỉ có tạ đơn, ưu tiên một nhóm cơ và đã đánh dấu một bài là không thích. Backend loại các bài thiếu dụng cụ, bị loại theo sở thích hoặc vượt trình độ. Trong các bài hợp lệ, luật chấm điểm theo mục tiêu, nhóm cơ ưu tiên, phản hồi và lịch tập gần đây. Bộ sinh lịch ghép ứng viên vào từng kiểu vận động của mẫu chương trình, xét thời lượng. Người dùng xem lý do trước khi chấp nhận lưu kế hoạch. Với bản demo, hãy thay đổi bộ dụng cụ và so sánh danh sách ứng viên hoặc lý do thiếu bài. [Luật xếp hạng và sinh lịch](../../server/src/modules/recommendations/recommendation.rules.ts) · [Controller](../../server/src/modules/recommendations/recommendations.controller.ts) · [Màn gợi ý](../../mobile/lib/workouts/recommendation_page.dart)

### Từ lịch tập đến một set đã lưu

1. **Plan** mô tả các bài, thứ tự, mục tiêu và lịch tuần. Home dùng lịch của plan đang hoạt động để hiển thị Today Workout. Tạo plan và chọn đúng ngày hiện tại để dễ bắt đầu demo. [Màn hình kế hoạch](../../mobile/lib/workouts/workout_pages.dart)
2. **Session** là lần thực hiện cụ thể. Khi bắt đầu, server lưu một bản chụp kế hoạch để sau này mở lại đúng nội dung của buổi. **Log** là kết quả từng set. Các số liệu thực tế nằm ở `session_exercise_logs`. [API buổi tập](../../server/src/modules/workoutSessions/workoutSessions.controller.ts) · [Migration V5](../../server/flyway/sql/V5__durable_workout_sessions.sql)
3. Khi đang nhập, form lưu bản nháp. Khi bấm lưu, app ghi yêu cầu xuống thiết bị trước khi gửi. Nếu mất phản hồi, app dùng lại cùng mã yêu cầu khi thử lại, nhờ đó server có thể nhận ra set đã lưu. Khi mở lại buổi, app lấy log đã xác nhận và xử lý hàng đợi theo thứ tự. [Kho dữ liệu session](../../mobile/lib/workouts/session_repository.dart) · [Giao diện ghi set](../../mobile/lib/workouts/live_workout_page.dart)
4. Một buổi đã có cache có thể nhận **nhiều set mới khi offline**. Mở buổi mới cần server. Sửa/xóa, đổi trạng thái nghỉ hoặc kết thúc phải chờ hàng đợi rỗng. Bản nháp gắn với tài khoản, buổi và bài. App hiện chưa hợp nhất chỉnh sửa đồng thời từ nhiều thiết bị. [Test live workout](../../mobile/test/live_workout_test.dart)

### Đọc migration theo câu hỏi nghiệp vụ

| Phiên bản | Thay đổi có ý nghĩa với ứng dụng |
| --- | --- |
| V1–V2 | Schema ban đầu gồm người dùng, trainer, taxonomy, bài tập, kế hoạch, session, log và chat. V2 cho phép bỏ trống các số đo khi đăng ký. |
| V3–V4 | Hồ sơ tập và sở thích riêng của người dùng, sau đó là lịch theo ngày trong tuần của plan. |
| V5 | Snapshot, trạng thái nghỉ/tạm dừng, khóa thử lại và dấu vết set đã xóa để phục hồi buổi tập. |
| V6–V7 | Dữ liệu gợi ý gồm bài, template, lần chạy, feedback. V7 bổ sung ràng buộc chương trình và quyết định của người dùng. |
| V8 | Nạp danh mục bài tập lõi có hướng dẫn, nhóm vận động và dụng cụ để bộ luật có ứng viên trên database mới. |

Integration test đang mong đợi đủ phiên bản **1 đến 8**. Khi dựng lần đầu hãy chạy tất cả migration đang có. Khi đổi schema, thêm file phiên bản kế tiếp và kiểm tra trên database cô lập. [Flyway SQL](../../server/flyway/sql) · [Kiểm tra lịch sử migration](../../server/tests/integration/backend.integration.ts)

## 4. Dựng backend cho bản demo trên Mac

Nếu nhóm đã có API HTTPS cho môi trường thử, lấy URL kết thúc bằng `/api/v1`, tài khoản User đã xác minh và xác nhận database đã migrate đến V8. Bạn có thể dùng cùng môi trường đó cho Simulator và iPhone.

Để tự chạy local, đường đi dưới đây dùng **Node 22 như CI**, Docker Desktop đang chạy, API chạy trực tiếp trên Mac và PostgreSQL riêng. Chạy lệnh ở thư mục gốc chứa `docker-compose.yml`. File Compose của repo **không khai báo service PostgreSQL**. Ví dụ sau tạo database demo mới ở cổng 55432 để tránh đụng database mặc định. Mật khẩu minh họa chỉ dùng cho container local này.

```bash
docker run --name fifb-ios-pg -d -p 127.0.0.1:55432:5432 \
  -e POSTGRES_DB=fifb_ios -e POSTGRES_USER=fifb \
  -e POSTGRES_PASSWORD=fifb_local_demo postgres:17-alpine
docker exec fifb-ios-pg pg_isready -U fifb -d fifb_ios
```

Đợi kết quả `accepting connections`. Các lần dùng sau chạy `docker start fifb-ios-pg` nếu container đang dừng. Nếu bạn đã có PostgreSQL thử nghiệm, dùng database riêng của bạn và điều chỉnh cả hai URL dưới đây.

```bash
cp -n server/.env.example server/.env
cp -n server/flyway/.env.example server/flyway/.env
```

`cp -n` giữ file đã tồn tại. **Kiểm tra đích thực tế của cả hai file trước khi chạy Flyway** vì máy này đã có `server/.env`. Với ví dụ trên, chỉnh các dòng tương ứng trong `server/.env` như sau.

```dotenv
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://fifb:fifb_local_demo@127.0.0.1:55432/fifb_ios
DB_SSL=false
REDIS_DISABLED=true
```

Dùng hai chuỗi JWT khác nhau, mỗi chuỗi ít nhất 32 ký tự. Có thể chạy `openssl rand -hex 32` hai lần để tạo riêng `JWT_ACCESS_SECRET` và `JWT_REFRESH_SECRET`. Chế độ local này dùng kho phiên dự phòng trong bộ nhớ, nên giữ tiến trình API chạy khi thử khôi phục phiên. Muốn thử hành vi qua lần khởi động lại server, dùng Redis như CI. Để thử email đầu-cuối, cấu hình `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL` và `FRONTEND_URL` trỏ về trang người nhận mở được.

Trong `server/flyway/.env`, Flyway chạy **trong Docker**, nên kết nối tới cổng của Mac qua tên host sau.

```dotenv
FLYWAY_URL=jdbc:postgresql://host.docker.internal:55432/fifb_ios?sslmode=disable
FLYWAY_USER=fifb
FLYWAY_PASSWORD=fifb_local_demo
```

```bash
docker compose run --rm flyway migrate
docker compose run --rm flyway validate
docker compose run --rm flyway info
cd server
npm ci
npm run dev
```

Kết quả mong đợi là Flyway báo V1–V8 thành công trên database demo, rồi API lắng nghe ở cổng 4000. Mở terminal khác và chạy `curl -fsS http://localhost:4000/api/v1/health`, kiểm tra `data.status` bằng `ok`. Health chỉ kiểm tra tuyến HTTP. Để xác nhận app đọc được database, tiếp tục vào Explore và mở chi tiết một bài trong danh mục. Nếu muốn chạy thêm web React, vào `client/`, chạy `npm ci`, rồi `npm run dev`. [Health controller](../../server/src/common/health.controller.ts) · [Cấu hình môi trường](../../server/.env.example) · [Compose](../../docker-compose.yml)

## 5. Chuẩn bị bộ công cụ iOS

**Tình trạng máy lúc review.** Mac dùng Apple Silicon, macOS 26.6.2. Terminal chưa tìm thấy `flutter`, `dart` hay `pod` trên PATH. `xcode-select -p` trả về `/Library/Developer/CommandLineTools`, `xcodebuild -version` báo cần Xcode đầy đủ. Đây là điểm cần xử lý trước khi thử build.

1. Cài Flutter SDK cho macOS Apple Silicon. Chọn bản **3.47.7** mà CI đang ghim, giải nén và thêm thư mục `bin` của SDK vào PATH trong cấu hình zsh. Mở terminal mới, chạy `flutter --version`. Repo có `pubspec.lock` để khôi phục phụ thuộc. [Kho bản phát hành Flutter](https://docs.flutter.dev/install/archive) · [Phiên bản trong CI](../../.github/workflows/ci.yml)
2. Cài Xcode đầy đủ tương thích với macOS, mở Xcode lần đầu và hoàn tất phần cài component/license. Nếu cài tại vị trí mặc định, chạy các lệnh dưới đây. Nếu Xcode nằm ở vị trí khác, sửa đường dẫn cho khớp. [Thiết lập iOS của Flutter](https://docs.flutter.dev/platform-integration/ios/setup)

```bash
sudo xcode-select --switch /Applications/Xcode.app/Contents/Developer
sudo xcodebuild -runFirstLaunch
xcodebuild -version
xcodebuild -downloadPlatform iOS
open -a Simulator
flutter doctor -v
xcrun simctl list devices available
flutter devices
```

3. Chờ một iPhone Simulator khởi động và xuất hiện trong `flutter devices`. Nếu chưa có thiết bị, vào Xcode Settings → Components để cài iOS runtime, sau đó tạo iPhone trong Devices and Simulators. Tập trung xử lý mục Flutter/Xcode/iOS trong kết quả doctor.
4. Từ gốc repo chạy các lệnh sau. Runner dùng **Swift Package Manager** và tham chiếu `FlutterGeneratedPluginSwiftPackage` dưới `Flutter/ephemeral/Packages`. Cứ để Flutter chuẩn bị dependency bằng đường build thông thường. Chỉ xử lý CocoaPods nếu công cụ báo một plugin cụ thể cần nó. [Xcode project](../../mobile/ios/Runner.xcodeproj/project.pbxproj) · [Scheme Runner](../../mobile/ios/Runner.xcodeproj/xcshareddata/xcschemes/Runner.xcscheme)

```bash
cd mobile
flutter pub get
flutter analyze
flutter test
flutter build ios --simulator --debug
```

Mốc đạt là có bản `Runner.app` cho Simulator trong `build/ios/iphonesimulator/`. Đây là phép thử biên dịch native đầu tiên, độc lập với việc đăng nhập vào API.

## 6. Chạy app và chọn đúng địa chỉ API

| Nơi đang chạy app | URL dùng cho FiFB | Cách tự xác nhận |
| --- | --- | --- |
| iOS Simulator, API trên cùng Mac | `http://localhost:4000/api/v1` là giá trị mặc định của code cho iOS. HTTPS staging cũng dùng được. | Mở Safari trong Simulator, truy cập URL đó thêm `/health`. Sau đó thử đăng nhập trong app. |
| iPhone thật, TestFlight | Ưu tiên `https://<tên-miền-API-thử>/api/v1`, chứng chỉ hợp lệ và truy cập được từ điện thoại. | Mở Safari trên **iPhone** thử `/api/v1/health`. `localhost` trên điện thoại trỏ về chính điện thoại. |
| iPhone thử qua LAN | Dùng hostname hoặc IP LAN của Mac và cổng thực tế. Máy và điện thoại cùng mạng, API lắng nghe trên giao diện truy cập được. | Kiểm tra firewall, quyền Local Network khi được hỏi và lỗi ATS nếu dùng HTTP. Nếu HTTP bị chặn, dùng endpoint HTTPS thử nghiệm. |
| Android Emulator | `10.0.2.2` là lựa chọn mặc định riêng của Android Emulator. | Khi chuyển thiết bị, xem lại `API_BASE_URL` của lệnh build. |

Chạy trong `mobile/`. Thay `ID_SIMULATOR` bằng ID lấy từ `flutter devices`.

```bash
flutter run -d ID_SIMULATOR --dart-define=API_BASE_URL=http://localhost:4000/api/v1
```

`API_BASE_URL` phía Flutter được đọc bằng `String.fromEnvironment`. Khi đổi môi trường, dừng rồi chạy lại với `--dart-define`; khi xuất IPA, truyền lại đúng giá trị vào lệnh build. Giá trị trong `server/.env` không tự truyền vào app. Nếu Safari gọi được API nhưng app báo lỗi transport security, đọc log Xcode và thử URL HTTPS. CORS có tác dụng với phiên bản chạy trong trình duyệt. [Chọn URL khi khởi động](../../mobile/lib/main.dart) · [HTTP client](../../mobile/lib/core/api_client.dart)

## 7. Đưa lên iPhone thật và kiểm tra phần riêng của iOS

| Cấu hình Runner hiện tại | Ý nghĩa |
| --- | --- |
| Display Name `FiFB`, Bundle ID `com.fifb.fifb` | Xác nhận Team của bạn sở hữu hoặc có thể đăng ký ID này. Nếu cần đổi, chọn ID ổn định trước khi tạo record trên App Store Connect. |
| Deployment target `15.0` | Đây là phiên bản iOS tối thiểu đặt trong project. SDK dùng để nộp App Store là một yêu cầu riêng của Apple. |
| `version: 0.1.0+1` | Tương ứng phiên bản hiển thị 0.1.0 và build số 1. Mỗi bản upload mới trong cùng phiên bản cần build number mới. |
| `Runner/Runner.entitlements` | Debug/Profile/Release đều tham chiếu file này. Khóa `keychain-access-groups` hiện là mảng rỗng. Cần thử ghi/đọc thật với bản đã ký. |
| Signing | Project chưa ghi `DEVELOPMENT_TEAM`. Chọn Team phù hợp trong Xcode để ký cho thiết bị. |

Nguồn cấu hình tại [Runner project](../../mobile/ios/Runner.xcodeproj/project.pbxproj), [Info.plist](../../mobile/ios/Runner/Info.plist), [entitlements](../../mobile/ios/Runner/Runner.entitlements) và [pubspec](../../mobile/pubspec.yaml).

1. Kết nối iPhone với Mac, mở khóa, xác nhận Trust. Thêm Apple Account trong Xcode Settings → Accounts. Bật Developer Mode trên iPhone nếu hệ thống yêu cầu, khởi động lại và xác nhận. Tài khoản cá nhân có thể dùng cho thử trên thiết bị theo giới hạn cấp quyền của Apple. [Thiết lập thiết bị thật](https://docs.flutter.dev/platform-integration/ios/setup)
2. Trong `mobile/`, chạy `open ios/Runner.xcworkspace`. Chọn project Runner → **TARGETS → Runner → Signing & Capabilities**. Chọn Automatically manage signing, Team và Bundle Identifier hợp lệ. Kiểm tra cả Debug và Release nếu chuẩn bị TestFlight.
3. Chạy `flutter devices` để lấy ID iPhone. Với lệnh dưới đây, thay domain ví dụ bằng API HTTPS đã thử được từ Safari và thay ID bằng ID thật.

```bash
flutter run -d ID_IPHONE --dart-define=API_BASE_URL=https://api.example.com/api/v1
```

4. Thực hiện bảng kiểm dưới đây. Ghi lại iOS version, kiểu máy, build number và môi trường API cùng kết quả để tái hiện được khi có lỗi.

| Phép thử trên iPhone | Tiêu chí đạt |
| --- | --- |
| Đăng nhập User, đóng hẳn app và mở lại | Vào đúng tài khoản, đọc được hồ sơ. Logout online rồi mở lại phải quay về đăng nhập. |
| Email và quyền | Nhận được OTP từ môi trường thử. Admin vào đúng shell, Trainer được hướng dẫn về web. |
| Hồ sơ và gợi ý | Lưu dụng cụ/trình độ, mở lại vẫn thấy. Xem lý do gợi ý, chấp nhận rồi tìm được plan vừa tạo. |
| Ghi một buổi thực tế | Tạo plan có lịch hôm nay, bắt đầu, ghi hai set với số rep khác nhau. Mở lại từ lịch sử thấy đúng bài, đúng hai kết quả. |
| Mất mạng và thử lại | Trong buổi đã có cache, ngắt mạng, thêm hai set mới, đóng/mở app rồi nối mạng và Retry sync. Chờ hết Pending, mở lại từ lịch sử. Mỗi set xuất hiện đúng một lần, hai set cũ vẫn đủ. |
| Nháp và đồng hồ nghỉ | Nhập dở một set, giữ nháp rồi mở lại. Cho app xuống nền khi đếm nghỉ, quay lại và đối chiếu thời gian còn lại với thời gian thực. |
| Màn hình và media | Thử iPhone màn nhỏ, bàn phím khi nhập set và ảnh bài tập không tải được. Nút lưu và hướng dẫn vẫn truy cập được. |

## 8. Từ bản chạy trên máy sang TestFlight

Bạn cần Apple Developer Program và quyền phù hợp trong App Store Connect để phân phối. Tạo App ID và app record cho iOS với Bundle ID khớp Runner. Kiểm tra icon, tên FiFB, version, dữ liệu khai báo quyền riêng tư, backend HTTPS và tài khoản demo có thể đăng nhập. Trước khi upload, tra yêu cầu Xcode/SDK đang áp dụng. [Flutter phát hành cho iOS](https://docs.flutter.dev/deployment/ios) · [Yêu cầu nộp bản của Apple](https://developer.apple.com/news/upcoming-requirements/)

Từ `mobile/`, thay domain ví dụ bằng backend thực và chọn build number chưa sử dụng.

```bash
flutter build ipa --release --build-name=0.1.0 --build-number=2 \
  --dart-define=API_BASE_URL=https://api.example.com/api/v1
```

Archive ở `build/ios/archive/`, IPA khi export thành công ở `build/ios/ipa/`. Mở archive bằng Xcode Organizer, chọn Distribute App → App Store Connect và upload, hoặc dùng Transporter với IPA. Khi build xử lý xong trong App Store Connect, mở TestFlight, chọn build và nhóm người thử. Thử nội bộ trước, nhóm bên ngoài có thể cần TestFlight App Review. Dùng bản cài từ TestFlight để kiểm tra lại Keychain và hàng đợi workout trong điều kiện release. [Hướng dẫn đóng gói](https://docs.flutter.dev/deployment/ios) · [Quy trình TestFlight của Apple](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/)

Nếu mục tiêu là phát hành công khai, dành riêng một mốc cho ảnh màn hình, mô tả, thông tin quyền riêng tư, chính sách dữ liệu và quy trình xóa tài khoản cho app có đăng ký. Kiểm tra các yêu cầu với chức năng thực tế trước khi gửi App Review. [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

## 9. Chẩn đoán theo triệu chứng

| Triệu chứng | Kiểm tra đầu tiên |
| --- | --- |
| `xcodebuild requires Xcode` | Chạy `xcode-select -p`. Chọn lại thư mục Developer trong Xcode đầy đủ theo mục 5. |
| Flutter không liệt kê iPhone Simulator | Kiểm tra runtime bằng `xcrun simctl list devices available`, mở Simulator, chờ boot và chạy lại `flutter devices`. |
| Xcode báo thiếu Generated.xcconfig hoặc FlutterGeneratedPluginSwiftPackage | Trong `mobile/` chạy `flutter pub get` và `flutter build ios --simulator --debug`, xem lỗi đầu tiên trong terminal, rồi mở đúng Runner.xcworkspace. |
| Simulator chạy nhưng iPhone báo provisioning/profile | Kiểm tra Trust, Developer Mode, Team, Bundle ID, thiết bị đã chọn và trạng thái signing của Runner. |
| Mở được app, đăng nhập báo lỗi kết nối hoặc 404 | Xem URL đã biên dịch vào app, hậu tố `/api/v1`, HTTPS và kết quả health trên chính thiết bị. Xem HTTP status của login trong log API. |
| Health OK nhưng Explore/gợi ý lỗi | Kiểm tra `flyway info`, hai kết nối API/Flyway có cùng DB, hồ sơ tập và dụng cụ đã lưu. Health trả về giá trị cố định. |
| Đăng nhập được nhưng mở lại mất phiên | Đối chiếu lỗi secure storage, Bundle ID/Team/entitlements của bản đã ký và phản hồi refresh trên server. Kiểm tra server local có vừa khởi động lại khi dùng kho phiên trong bộ nhớ hay không. |
| Email xác minh không đến hoặc link mở sai nơi | Kiểm tra cấu hình người gửi SendGrid và `FRONTEND_URL` trên API. Dùng OTP hoặc form nhập token phù hợp với luồng hiện tại. |

## 10. Kết luận review và thứ tự triển khai

| Ưu tiên | Phát hiện từ repo | Mốc nghiệm thu đề xuất |
| --- | --- | --- |
| 1 · Biên dịch | Runner đã có sẵn. CI Flutter chạy trên Ubuntu, kiểm tra Dart/Flutter, build web và APK debug. XCTest của Runner hiện chỉ có test mẫu. | Trên Mac, `flutter analyze`, `flutter test` và build Simulator thành công. Sau lần build tay đầu tiên, có thể bổ sung job macOS build Simulator để phát hiện sớm lỗi native. |
| 2 · Dữ liệu demo | README gốc còn mô tả recommendation là kế hoạch và hướng dẫn Flutter dừng ở V5. Mã nguồn, V6–V8 và test đã có gợi ý thực. | Database demo mới migrate đủ V1–V8. Một User tạo hồ sơ, nhận gợi ý và mở được plan đã chấp nhận. |
| 3 · Độ tin cậy khi tập | Phần đầu README mobile nói một thay đổi chờ gửi. Phần cuối tài liệu, repository và test đã hỗ trợ hàng đợi nhiều set mới. | Trên iPhone, mở lại buổi thấy đủ set, gửi lại không nhân đôi và trạng thái Pending biến mất sau đồng bộ. |
| 4 · Phân phối | Bundle ID, Team, API dùng cho release và tài khoản App Store Connect cần được xác nhận cho nhóm của bạn. | Một người thử cài từ TestFlight trên iPhone của họ và hoàn tất luồng User mà không cần kết nối với Mac của bạn. |

Khi sửa **Dart**, chạy `flutter analyze` và `flutter test` trong `mobile/`. Khi sửa **NestJS**, chạy `npm run typecheck` cùng bộ Jest liên quan trong `server/`. Khi sửa **schema**, thêm migration mới và chạy Flyway migrate/validate trên DB cô lập. Nếu đổi logic lưu buổi, chạy cả test repository lẫn bài thử mất mạng trên iPhone ở mục 7. [CI hiện có](../../.github/workflows/ci.yml) · [Test Flutter](../../mobile/test) · [Hướng dẫn integration PostgreSQL/Redis](../../README.md)

**Phạm vi xác minh của bản review.** Đã đối chiếu mã nguồn, cấu hình Runner, migration, định nghĩa CI và các kịch bản test. `plutil -lint` đọc thành công Info.plist, Runner.entitlements và project.pbxproj. Chưa chạy Flutter/Jest, migrate database, biên dịch iOS, ký hay upload TestFlight trong lần review này. Kết quả trên thiết bị và trạng thái deployment thực tế cần được xác nhận theo các mốc ở trên.
