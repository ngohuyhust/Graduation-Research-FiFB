# 06. Danh sách task

**Ký hiệu:** `C` là task code, `T` là task test. Mỗi task là một commit. Đường dẫn module tính từ `server/src/modules/`.

**Một task chỉ xong khi** lint, typecheck, contract test và toàn bộ `npm test` đều pass. Task test có chữ "Trước khi đổi" phải pass trên code Nest trước, rồi mới làm task code của feature đó.

## Tổng quan

```mermaid
flowchart LR
  P0[P0 Mốc an toàn] --> P1[P1 Khung Express]
  P1 --> F01[F01 Taxonomy] & F02[F02 Audit, notifications] & F03[F03 Email] & F06[F06 Training profile] & F08[F08 Sessions]
  F02 --> F04[F04 Exercises] & F11[F11 Users]
  F04 --> F05[F05 Favorites] & F07[F07 Plans]
  F06 & F07 & F08 --> F09[F09 Recommendations]
  F03 --> F10[F10 Auth]
  F11 --> F12[F12 Admin]
  F01 & F05 & F09 & F10 & F12 --> P3[P3 Gỡ Nest] --> P4[P4 Nghiệm thu]
```

Sơ đồ bỏ bớt vài mũi tên cho dễ đọc; cột "Phụ thuộc" ở từng feature là đầy đủ. Làm một mình thì đi theo thứ tự F01 → F12.

| Mốc | Kết quả | Có thể dừng ở đây? |
|---|---|---|
| P0 | Có lưới an toàn trên bản Nest | Có |
| P1 | Express và Nest chạy chung | Có |
| F09 | Toàn bộ luồng tập luyện của User đã chuyển, trừ auth và hồ sơ tài khoản | Có, nhưng chưa nên merge |
| F12 | Mọi route đã ở Express | Có, nhưng chưa nên merge |
| P4 | Đủ điều kiện merge | Hoàn thành |
| P5 | Chỉ còn `/api/v1`, làm sau khi đã merge | Hoàn thành |

---

## P0. Mốc an toàn

- [x] **P0-C0** Kiểm tra working tree sạch, gắn tag `pre-express` tại commit bắt đầu.
- [x] **P0-C2** Xóa module trainer, certificate, review, connection và chat khỏi server; giữ bảng dữ liệu, migration và role `trainer`.
- [x] **P0-C1** Sửa `api-exception.filter.ts` trên bản Nest: 409 trả mã `CONFLICT`.
- [x] **P0-T1** Thêm test cho P0-C1: `ConflictException` trả 409, `CONFLICT` và giữ nguyên message.
- [x] **P0-T2** Viết contract test cho 72 route qua `/api/v1` theo [05-testing-strategy.md](05-testing-strategy.md), ghi snapshot, commit.
- [x] **P0-T3** Xuất `/api/openapi.json` của bản Nest thành file `server/openapi.json`.
- [x] **P0-T4** Bật Docker, chạy 14 kịch bản integration để có mốc trước khi sửa.

**Xong khi:** contract test chạy hai lần liên tiếp đều khớp; integration pass trên bản Nest.

## P1. Khung Express

- [x] **P1-C1** Tạo `db/database.ts`. `DatabaseService` tạm gọi lại object `db`, để mock một chỗ có tác dụng cho cả hai phía.
- [x] **P1-C2** Chuyển `jwt.service.ts` và `users.repository.ts` thành hàm. Sửa `AuthGuard`, auth, users và socket để dùng hàm.
- [x] **P1-C3** Tạo `middlewares/auth.ts`, `middlewares/asyncHandler.ts`, `middlewares/responseCache.ts`; khai báo `req.auth`, `req.user` trong `types/express.d.ts`; cho `errorHandler` đổi `ZodError` thành 400.
- [x] **P1-C4** Tạo `routes.ts` với hai router `shared` và `v1Only`, gắn `mountRoutes` trước Nest trong `app.ts`. Chuyển route health.
- [x] **P1-C5** Phục vụ `openapi.json` bằng `swagger-ui-express`, bỏ `common/openapi.ts` và `zod-to-json-schema`; thêm `openapi.json` vào Dockerfile.
- [x] **P1-T1** Test `mountRoutes`: `/api/v1`, route v1 trả 404 ở `/api`, thứ tự middleware, lỗi async, route chưa chuyển vẫn tới Nest.
- [x] **P1-T2** Test `requireAuth` và `requireRole` cho đủ 6 trường hợp 401/403 trong contract, và test cache.
- [x] **P1-T3** Đổi mock `UsersRepository`, `DatabaseService`, `JwtService` trong mọi test sang mock hàm. Đổi `users.repository.test.ts`, `socket-auth.test.ts`.

**Xong khi:** `/api/health` chạy bằng Express, 71 route còn lại vẫn chạy bằng Nest, snapshot không đổi.

---

## P2. Chuyển từng feature

Mỗi feature đi theo cùng một trình tự: test bổ sung (nếu có) → repository → service → route → đổi test → xóa file Nest của feature.

### F01. Exercise taxonomy

**Phụ thuộc:** P1 · **Module:** `exerciseTaxonomy/` · **Contract:** mục 4.4

- [x] **F01-T1** **Trước khi đổi:** thêm test DELETE thành công trên bản Nest.
- [x] **F01-C1** Chuyển repository thành hàm `list`, `change`, `create`; giữ map tên bảng cố định.
- [x] **F01-C2** Chuyển service; giữ cách đổi lỗi PostgreSQL `23503`, `23505` thành 409 và việc xóa cache.
- [x] **F01-C3** Tạo `exerciseTaxonomy.routes.ts` với 8 route, 3 route GET dùng cache 900 giây. Xóa controller và module Nest.
- [x] **F01-T2** Đổi `exerciseTaxonomy.http.test.ts` sang mock hàm. Kiểm tra HIT, MISS và trường hợp không có Redis.

**Xong khi:** Feature đầu tiên chạy hoàn toàn bằng Express, dùng làm mẫu cho các feature sau.

### F02. Audit và notifications

**Phụ thuộc:** P1 · **Module:** `audit/`, `notifications/` · **Contract:** mục 4.10

- [x] **F02-C1** Chuyển audit repository và service thành hàm.
- [x] **F02-C2** Chuyển notifications repository và service.
- [x] **F02-C3** Sửa nơi dùng còn ở Nest: exercises, recommendations, users, admin. Chúng import hàm thay cho tham số constructor.
- [x] **F02-C4** Tạo route notifications, đặt `/read-all` trước `/:id/read`. Audit chưa có route riêng, xem F12.
- [x] **F02-T1** Đổi `audit.http.test.ts`, `notifications.http.test.ts`.
- [x] **F02-T2** Sửa phần khởi tạo trong các test đang truyền audit/notification giả: exercises, users transactions, users-admin.

**Xong khi:** Ghi audit và notification vẫn dùng client của transaction gọi nó.

### F03. Email deliveries

**Phụ thuộc:** P1 · **Module:** `emailDeliveries/` · **Contract:** mục 4.11

- [x] **F03-C1** Chuyển repository và service thành hàm; mảng lịch sử gửi thành biến cấp module.
- [x] **F03-C2** Sửa `auth.service.ts` và `admin.service.ts` để import hàm.
- [x] **F03-T1** Đổi `emailDeliveries.http.test.ts` và mock email trong hai test auth. Nạp lại module để lịch sử không dính giữa các test.

**Xong khi:** Danh sách email vẫn theo thứ tự mới nhất trước. Không gửi email thật khi test.

### F04. Exercises

**Phụ thuộc:** F02 · **Module:** `exercises/` · **Contract:** mục 4.5

- [x] **F04-C1** Chuyển repository, giữ `exerciseLibrarySelect`, `camelExercise` và mọi câu SQL.
- [x] **F04-C2** Chuyển service cùng 3 transaction và việc xóa cache.
- [x] **F04-C3** Tạo 2 nhóm route `/exercises` và `/admin/exercises`; GET danh sách dùng cache 300 giây.
- [x] **F04-C4** Sửa favorites và workout plans để import hàm repository.
- [x] **F04-T1** Đổi 3 file `exercises.*.test.ts`.
- [x] **F04-T2** Khẳng định Trainer tạo bài thì ở trạng thái pending, còn khách và User không thấy bài chưa active.

**Xong khi:** GET trả camelCase, còn POST/PATCH vẫn trả hàng DB snake_case.

### F05. Favorites

**Phụ thuộc:** F04 · **Module:** `favorites/` · **Contract:** mục 4.6

- [x] **F05-C1** Chuyển repository và service thành hàm.
- [x] **F05-C2** Tạo 4 route.
- [x] **F05-T1** Đổi `favorites.http.test.ts`, `favorites.service.test.ts`.

**Xong khi:** DELETE trả 204 không body. Người dùng chỉ thấy favorite của mình.

### F06. Training profiles

**Phụ thuộc:** P1 · **Module:** `trainingProfiles/` · **Contract:** mục 4.3

- [x] **F06-C1** Chuyển service; tham số mặc định đặt tên `client`, `save` gọi `get(userId, client)` bằng client của transaction. Đổi 1 chỗ ném `BadRequestException`.
- [x] **F06-C2** Tạo nhóm route **v1** với `Cache-Control: no-store`.
- [x] **F06-C3** Sửa `recommendations.service.ts` để import hàm.
- [x] **F06-T1** Đổi `trainingProfiles.http.test.ts`.
- [x] **F06-T2** Chạy integration kịch bản lưu training profile.

**Xong khi:** `/api/users/me/training-profile` trả 404, bản `/api/v1` hoạt động.

### F07. Workout plans

**Phụ thuộc:** F04 · **Module:** `workoutPlans/` · **Contract:** mục 4.7

- [x] **F07-T1** **Trước khi đổi:** thêm test GET chi tiết plan thành công.
- [x] **F07-C1** Chuyển repository thành hàm.
- [x] **F07-C2** Chuyển service. `createInTransaction` vẫn nhận client bắt buộc vì recommendation dùng nó.
- [x] **F07-C3** Tạo 6 route, `/today` đứng trước `/:id`.
- [x] **F07-C4** Sửa `recommendations.service.ts` để import hàm.
- [x] **F07-T2** Đổi `workoutPlans.http.test.ts`.
- [x] **F07-T3** Chạy integration kịch bản lịch tập, rollback và quyền sở hữu.

**Xong khi:** Sửa plan không hợp lệ thì rollback toàn bộ items và lịch.

### F08. Workout sessions

**Phụ thuộc:** P1 · **Module:** `workoutSessions/` · **Contract:** mục 4.8

- [x] **F08-T1** **Trước khi đổi:** thêm test GET chi tiết session thành công.
- [x] **F08-C1** Chuyển repository. Giữ nguyên thứ tự khóa và kiểm tra gửi trùng ở mục 4 của [tài liệu dữ liệu](04-data-and-transactions.md).
- [x] **F08-C2** Chuyển service, giữ `streaks` và việc xóa cache `stats:`.
- [x] **F08-C3** Đổi 6 chỗ ném exception Nest sang `AppError`.
- [x] **F08-C4** Tạo 10 route; `/stats` và `/progression/:exerciseId` đứng trước `/:id`.
- [x] **F08-T2** Đổi 3 file `workoutSessions.*.test.ts`.
- [x] **F08-T3** Chạy integration kịch bản snapshot, gửi lại, xóa và hoàn thành.

**Xong khi:** Mở lại buổi tập thấy đủ set đã lưu; gửi lại cùng `clientOperationId` không tạo set trùng.

### F09. Recommendations và điều chỉnh buổi tập

**Phụ thuộc:** F02, F06, F07, F08 · **Module:** `recommendations/` · **Contract:** mục 4.9

- [x] **F09-T1** **Trước khi đổi:** thêm `recommendations.http.test.ts` cho 8 route chưa có test thành công.
- [x] **F09-C1** Chuyển `recommendations.service.ts`. Không sửa `recommendation.rules.ts`.
- [x] **F09-C2** Chuyển `adaptive-session.service.ts`, thay `this.rec.*` bằng import module.
- [x] **F09-C3** Đổi 11 chỗ ném exception Nest sang `AppError`.
- [x] **F09-C4** Tạo 3 nhóm route: recommendations (v1), điều chỉnh buổi tập (v1), admin templates (cả hai).
- [x] **F09-C5** Thêm validator ID giữ nguyên thông báo "Validation failed (uuid is expected)" cho 7 route.
- [x] **F09-T2** Đổi phần test template trong `users-admin.http.test.ts`. `recommendation.rules.test.ts` phải pass mà không sửa.
- [x] **F09-T3** Chạy integration 4 kịch bản recommendation, gồm danh mục, ba lịch tập, thay bài và so với baseline.

**Xong khi:** Accept hai lần chỉ có một plan. Kết quả luật không thay đổi.

### F10. Auth

**Phụ thuộc:** F03 · **Module:** `auth/` · **Contract:** mục 4.2

- [x] **F10-C1** Chuyển `auth.repository.ts`; 4 `Map` thành biến cấp module.
- [x] **F10-C2** Chuyển `auth.service.ts`, giữ thứ tự lệnh PostgreSQL và Redis.
- [x] **F10-C3** Tạo nhóm `/auth` (cả hai) và `/auth/mobile` (v1). Gắn `authRateLimiter` cho đúng 6 route.
- [x] **F10-T1** Đổi `auth.http`, `auth.service`, `auth.repository` test.
- [x] **F10-T2** Kiểm tra `/auth/mobile/*`: refresh token nằm trong body, không đặt cookie, token cũ bị từ chối sau khi xoay vòng. Kiểm tra cookie của Flutter Web ở `/api/v1/auth` và bộ đếm rate limit.
- [x] **F10-T3** Chạy integration kịch bản xoay vòng, thu hồi và TTL của session.
- [ ] **F10-T4** Thử trên iPhone thật phần "Kết nối và phiên đăng nhập" trong [05-testing-strategy.md](05-testing-strategy.md).

**Xong khi:** Refresh token cũ không dùng lại được. Phiên tạo từ bản Nest vẫn dùng được.

### F11. Users

**Phụ thuộc:** F02 · **Module:** `users/` · **Contract:** mục 4.3

- [x] **F11-C1** Chuyển `users.service.ts`; repository đã chuyển ở P1.
- [x] **F11-C2** Tạo 5 route, `/me` đứng trước `/:id`.
- [x] **F11-C3** Sửa `admin.service.ts` để import hàm.
- [x] **F11-T1** Đổi `users.transactions.test.ts` và phần users trong `users-admin.http.test.ts`.
- [x] **F11-T2** Khẳng định response không bao giờ có `password_hash`.

**Xong khi:** Khóa tài khoản có hiệu lực ở request kế tiếp dù token cũ còn hạn.

### F12. Admin

**Phụ thuộc:** F02, F03, F11 · **Module:** `admin/` · **Contract:** mục 4.11

- [x] **F12-C1** Tạo `admin.routes.ts` gồm 4 route: users (2), audit, email. Gọi thẳng service của từng module.
- [x] **F12-C2** Xóa `admin.service.ts` vì chỉ chuyển tiếp lời gọi.
- [x] **F12-T1** Đổi `users-admin.http.test.ts`, phần admin trong audit và email test. Xóa kiểm tra DI của Nest.

**Xong khi:** Mọi route `/admin` từ chối User và Trainer. Không còn controller Nest nào.

---

## P3. Gỡ Nest

- [x] **P3-C1** Viết lại phần cuối `app.ts`: route → docs → 404 → `errorHandler`. Bỏ `NestFactory`.
- [x] **P3-C2** Viết lại `server.ts`, giữ thứ tự tắt HTTP → socket → Redis → PostgreSQL.
- [x] **P3-C3** Xóa `utils/validators/validate.ts` nếu không còn nơi dùng.
- [x] **P3-C4** Xóa `app.module.ts`, `database.service.ts`, các module còn lại và file Nest trong `common/`.
- [x] **P3-C5** Gỡ `@nestjs/*`, `rxjs`, `reflect-metadata`, mục `overrides` của swagger; tắt `experimentalDecorators` và `emitDecoratorMetadata` ở cả hai tsconfig.
- [x] **P3-T1** Bỏ `app.locals.nest` trong mọi test và trong `backend.integration.ts`; đổi tên các `describe` còn chữ Nest.
- [x] **P3-T2** Test 404 cho path lạ, sai method và `/api/v2`; JSON sai cú pháp vẫn cho kết quả như baseline.
- [x] **P3-T3** Chạy `npm ci` từ đầu rồi build, để chắc không còn phụ thuộc ngầm vào package Nest.

**Xong khi:** lệnh sau không trả về dòng nào, và snapshot vẫn không đổi.

```bash
grep -rnE "@nestjs|rxjs|reflect-metadata" server/src server/tests server/scripts server/package.json
```

## P4. Nghiệm thu và tài liệu

Ngày 26/12/2026, `pre-express` (`6161487`) và Express (`0510e08`) đều đạt 14/14 integration test. Mỗi bản dùng riêng PostgreSQL 17, Redis 7 và `node_modules`. Flyway 13.10.0 đã migrate và validate đủ V1–V8 trên cả hai database. Với Redis hoạt động, image `fifb-p4:0510e08` trả 200 tại cả hai đường dẫn health và thoát với mã 0 khi chạy `docker stop`.

- [x] **P4-T1** Chạy đủ 14 kịch bản integration và Flyway `validate`.
- [x] **P4-T2** Build Docker image, chạy thử và gọi health.
- [x] **P4-T3** Mở draft PR để chạy CI, gồm E2E Flutter.
- [ ] **P4-T4** Chạy toàn bộ bảng kiểm trên iPhone thật theo mục 6 của [05-testing-strategy.md](05-testing-strategy.md). Ngày 27/12/2026 mới thử trên Simulator với server Render: mở lại app vẫn đăng nhập, ghi hai set rồi mở lại buổi tập vẫn đủ hai set. Chưa thử đăng ký và OTP.
- [x] **P4-C1** Reviewer đã kiểm tra 27/27 chỗ dùng `withTransaction` trên PostgreSQL thật. Chỉ lệnh đọc user trong `findSessionByHash` khi refresh chạy ngoài transaction, giống bản Nest. Cả 16 route public đều khớp contract.
- [x] **P4-C2** Cập nhật `README.md`, `AGENTS.md` (gồm bỏ yêu cầu kiểm tra web client cũ), `API.md`, plan phát triển, spec recommendation và FiFB-Guide.
- **P4-C3 — Bỏ.** Không sửa report GR2. Người dùng sẽ viết báo cáo mới từ đầu.
- [x] **P4-C4** Đã tạo [bốn task sau khi merge](#sau-khi-merge) cho các điểm "sửa sau" trong mục 5 của [03-api-contract.md](03-api-contract.md).

**Xong khi:** đạt toàn bộ điều kiện merge trong [07-release-and-rollback.md](07-release-and-rollback.md).

## Sau khi merge

- [x] **FIX-01** Trả HTTP 400 cho JSON sai cú pháp. Hiện server trả 500.
- [x] **FIX-02** Chỉ phát thông báo qua Socket.IO sau khi transaction commit thành công. Nếu rollback, không phát thông báo.
- [x] **FIX-03** Khi hai yêu cầu refresh đồng thời dùng cùng một token, chỉ cho phép một yêu cầu thành công.
- [x] **FIX-04** Khi đã cấu hình `REDIS_URL` nhưng không kết nối được Redis lúc khởi động, bảo đảm `/api/health` không bị treo và `SIGTERM` vẫn tắt được server.
- [x] **FIX-05** Đọc được OTP, token đặt lại mật khẩu và phiên đăng nhập khi dùng Upstash. Trước đó Upstash tự giải mã JSON rồi `auth.repository.ts` giải mã lần nữa nên trả 500. Bản Nest cũng gặp lỗi này.
- [ ] **FIX-06** Đổi dịch vụ gửi email từ SendGrid (hết hạn dùng thử) sang Resend. Code đã xong; còn thử gửi thật từ Render.

## P5. Bỏ prefix `/api` cũ

**Chỉ bắt đầu khi** bản Express đã merge và chạy ổn định. Không gộp vào đợt refactor, vì P0 đến P4 phải giữ nguyên API. Làm trên nhánh riêng, theo đúng thứ tự dưới đây.

- [x] **P5-T1** Đổi các lời gọi `/api/...` trong test sang `/api/v1/...`. Test phải pass khi server vẫn còn cả hai prefix.
- [ ] **P5-C1** Đổi `healthCheckPath` trong `render.yaml` sang `/api/v1/health`, deploy và xác nhận Render báo healthy.
- [x] **P5-C2** Gộp `shared` và `v1Only` trong `routes.ts` thành một router, chỉ gắn vào `/api/v1`. Giữ `/api/docs` và `/api/openapi.json`.
- [x] **P5-T2** Test đường dẫn `/api/...` cũ trả 404 và `/api/v1` vẫn đủ 72 route. Sửa phần contract test về prefix `/api`.
- [x] **P5-C3** Cập nhật `README.md`, `API.md` và [03-api-contract.md](03-api-contract.md).

**Xong khi:** app trên iPhone vẫn đăng nhập và ghi set được, Render healthy, và không còn route nghiệp vụ nào ở `/api`. Web client cũ sẽ ngừng hoạt động hoàn toàn từ bước này.
