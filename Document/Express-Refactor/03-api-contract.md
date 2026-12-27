# 03. API contract phải giữ nguyên

Bảng route và đầu vào dưới đây được trích từ metadata của ứng dụng Nest tại commit `08c81cd`, không chép tay, sau đó bỏ 19 route của các module trainer, certificate, review, connection và chat đã xóa khỏi server. Phần mô tả `data` lấy từ service và repository. Ý nghĩa nghiệp vụ chi tiết xem [API.md](../API.md).

**Quy tắc:** trong đợt refactor, client không được nhận ra khác biệt. Ngoại lệ duy nhất là mã lỗi 409, xem mục 5.

**Khi sửa route Express về sau:**

- Kiểm tra app Flutter vẫn gọi đúng qua `/api/v1`. Web client cũ không thuộc phạm vi nghiệm thu.
- Giữ các route chung ở `/api`; route chỉ có ở v1 thì để dưới `/api/v1`.
- Giữ nguyên khung response, tên field, kiểm tra quyền và luồng đăng nhập, trừ khi task yêu cầu đổi contract.
- Dùng lại schema Zod có sẵn. Khi sửa auth, phân biệt refresh token của app native (trong body) với cookie của web.

## 1. Đường dẫn và phiên bản

| Prefix | Client | Route |
|---|---|---|
| `/api/v1` | Flutter (iOS, Android, Web) | Tất cả 72 route |
| `/api` | Web client cũ. Giữ lại theo quyết định ngày 27/12/2026, xem P5 | 59 route có bản "cả hai" |

- 13 route **v1** phải trả 404 khi gọi qua `/api`.
- Phiên bản lạ như `/api/v2/...` trả 404.
- Chữ hoa/thường và dấu `/` cuối path được chấp nhận như hiện tại.
- Swagger UI ở `/api/docs`, OpenAPI ở `/api/openapi.json` và chỉ liệt kê path `/api/v1`.

### Route app Flutter đang gọi

Lấy từ `mobile/lib`. Đây là nhóm cần kiểm tra kỹ nhất.

| Nhóm | Route | Số lượng |
|---|---|---|
| Auth | `register`, `verify-email`, `request-password-reset`, `reset-password`, `me`, `mobile/login`, `mobile/refresh`, `mobile/logout` | 8 |
| Hồ sơ tập | `GET`, `PUT /users/me/training-profile` | 2 |
| Taxonomy | Tất cả route ở mục 4.4 | 8 |
| Exercises | `GET /exercises`, `GET /exercises/:id`, `GET /admin/exercises`, `PATCH /admin/exercises/:id/review` | 4 |
| Favorites | Tất cả route ở mục 4.6 | 4 |
| Plans | Tất cả route ở mục 4.7 | 6 |
| Sessions | Tất cả route ở mục 4.8, trừ `stats` và `progression` | 8 |
| Recommendations | Tất cả route ở mục 4.9, gồm admin templates | 10 |
| Admin | `GET /admin/users`, `PATCH /admin/users/:id/status`, `GET /admin/audit-logs` | 3 |
| **Tổng trên iOS** | | **53** |

Flutter Web gọi thêm `/auth/login`, `/auth/refresh`, `/auth/logout` thay cho nhóm `mobile/*`. App không gọi 16 route còn lại, gồm toàn bộ mục 4.10, và cũng không dùng Socket.IO.

### App dựa vào điều gì trong response

- **HTTP status.** Gặp 401, app refresh token một lần rồi gửi lại request. Khi mở app, 401 hoặc 403 lúc khôi phục phiên sẽ xóa phiên trong Keychain, nên trả nhầm hai mã này sẽ làm người dùng bị đăng xuất.
- **`success` và `error.message`.** Message được hiện thẳng cho người dùng. App không đọc `error.code`.
- **`data` phải là object** và mọi response khác 204 phải là JSON.
- **`mobile/login` và `mobile/refresh` phải trả `refreshToken` trong body.** App lưu token này vào Keychain.

## 2. Response

```json
{ "success": true, "data": {}, "message": "OK" }
```

```json
{
  "success": false,
  "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed", "details": null },
  "requestId": "…"
}
```

- 204 không có body.
- Mọi response có header `X-Request-Id`. ID do client gửi được giữ lại nếu dài không quá 128 ký tự.
- **Kiểu tên field không đồng nhất và phải giữ nguyên.** `PublicUser` và `Exercise` dùng camelCase. Hàng lấy thẳng từ database, như plan, session, log, notification, dùng snake_case.
- `POST /exercises`, `PATCH /exercises/:id`, review và deactivate trả exercise dạng hàng DB snake_case, khác với `GET`.

| Kiểu | Field |
|---|---|
| `PublicUser` | `id, email, fullName, phone, avatarUrl, role, status, emailVerifiedAt, lastLoginAt, fitnessGoal, experienceLevel, gender, weight, height, createdAt, updatedAt` |
| `Exercise` | `id, externalId, source, name, gifUrl, instructions, status, createdBy, reviewedBy, reviewedAt, rejectionReason, bodyParts, equipments, targetMuscles, secondaryMuscles, createdAt, updatedAt` |
| `TrainingProfile` | Các field đầu vào ở mục 4.3, thêm `completedAt, updatedAt` |

## 3. Lỗi, quyền và header

| Tình huống | Status | `code` | `message` |
|---|---|---|---|
| Không có bearer token | 401 | `UNAUTHENTICATED` | Missing bearer token |
| Token sai hoặc hết hạn | 401 | `UNAUTHENTICATED` | Invalid or expired token |
| Token hợp lệ nhưng không còn user | 401 | `UNAUTHENTICATED` | Invalid token subject |
| Tài khoản không active | 403 | `FORBIDDEN` | Account is not active |
| Chưa xác minh email | 403 | `FORBIDDEN` | Email verification required |
| Sai role | 403 | `FORBIDDEN` | Insufficient role |
| Origin không được phép | 403 | `FORBIDDEN` | Origin is not allowed by CORS |
| Dữ liệu sai theo Zod | 400 | `VALIDATION_ERROR` | Request validation failed, `details` có `formErrors` và `fieldErrors` |
| ID sai ở 7 route recommendation/điều chỉnh buổi tập có `:id` | 400 | `VALIDATION_ERROR` | Validation failed (uuid is expected), `details: null` |
| Không có route | 404 | `NOT_FOUND` | Route not found: METHOD /path |
| Vượt rate limit | 429 | `RATE_LIMITED` | Tùy limiter |
| Lỗi ngoài dự kiến | 500 | `SERVER_ERROR` | Ở production là "Internal server error" |

- Quyền được kiểm tra theo đúng thứ tự trong bảng, từ token tới role, rồi mới validate dữ liệu.
- **Quyền "đăng nhập"** nghĩa là mọi role, nhưng tài khoản phải active và đã xác minh email.
- **Cookie, chỉ dành cho Flutter Web:** `fifb_refresh_token`, HTTP-only, path `/api/auth` hoặc `/api/v1/auth` theo prefix đã gọi. Route `/auth/mobile/*` không đọc và không đặt cookie.
- **Rate limit auth** áp cho đúng 6 route ghi "limiter auth". `refresh`, `logout`, `change-password` và `mobile/refresh` không có.
- **Cache:** có `X-Cache: HIT` hoặc `MISS` khi Redis hoạt động, không có header này khi Redis tắt. Key là `prefix:` cộng `originalUrl`. Chỉ lưu response 2xx.

## 4. Route theo feature

Cột "OK" là status khi thành công. Field không có chữ "bắt buộc" là tùy chọn. Chuỗi có thể còn được cắt khoảng trắng trước khi kiểm tra; file `*.validation.ts` là nguồn quyết định cuối cùng.

### 4.1. Health

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/health` | cả hai | public | 200 | `{ status: "ok" }` | OK |

### 4.2. Auth

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| POST | `/auth/register` | cả hai | public | 201 | `{ user: PublicUser }` · limiter auth | Registration created. Check email to verify account. |
| POST | `/auth/login` | cả hai | public | 200 | `{ accessToken, expiresAt }` + cookie refresh · limiter auth | Logged in |
| POST | `/auth/refresh` | cả hai | public | 200 | `{ accessToken, expiresAt }` + cookie mới | Token refreshed |
| POST | `/auth/logout` | cả hai | public | 204 | rỗng, xóa cookie | — |
| GET | `/auth/me` | cả hai | đăng nhập | 200 | `{ user: PublicUser }` | OK |
| POST | `/auth/verify-email` | cả hai | public | 200 | `{ user: PublicUser }` · limiter auth | Email verified |
| POST | `/auth/request-password-reset` | cả hai | public | 200 | `null` · limiter auth | If the email exists, a reset link has been sent |
| POST | `/auth/reset-password` | cả hai | public | 204 | rỗng · limiter auth | — |
| POST | `/auth/change-password` | cả hai | đăng nhập | 204 | rỗng | — |
| POST | `/auth/mobile/login` | **v1** | public | 200 | `{ accessToken, refreshToken, expiresAt }` · limiter auth · `Cache-Control: no-store` | Logged in |
| POST | `/auth/mobile/refresh` | **v1** | public | 200 | `{ accessToken, refreshToken, expiresAt }` · `Cache-Control: no-store` | Token refreshed |
| POST | `/auth/mobile/logout` | **v1** | public | 204 | rỗng | — |

**Đầu vào**

body của POST `/auth/register`:

- `email` **bắt buộc**: string (email, 0–320 ký tự)
- `password` **bắt buộc**: string (8–128 ký tự)
- `fullName`: string (1–120 ký tự)
- `phone` **bắt buộc**: string (1–40 ký tự)
- `role`: "user" \| "trainer" (mặc định "user")
- `fitnessGoal`: "lose_weight" \| "gain_muscle" \| "increase_strength"
- `gender`: "male" \| "female"
- `weight`: number (> 0, ≤ 500)
- `height`: number (> 0, ≤ 300)
- `experienceLevel`: "beginner" \| "intermediate" \| "advanced"

body của POST `/auth/login`, POST `/auth/mobile/login`:

- `email` **bắt buộc**: string (email)
- `password` **bắt buộc**: string (1–∞ ký tự)

body của POST `/auth/verify-email`:

- `email` **bắt buộc**: string (email, 0–320 ký tự)
- `otp` **bắt buộc**: string (^\d{6}$)

body của POST `/auth/request-password-reset`:

- `email` **bắt buộc**: string (email)

body của POST `/auth/reset-password`:

- `token` **bắt buộc**: string (20–∞ ký tự)
- `newPassword` **bắt buộc**: string (8–128 ký tự)

body của POST `/auth/change-password`:

- `currentPassword` **bắt buộc**: string (1–∞ ký tự)
- `newPassword` **bắt buộc**: string (8–128 ký tự)

body của POST `/auth/mobile/refresh`, POST `/auth/mobile/logout` (strict: field lạ bị từ chối):

- `refreshToken` **bắt buộc**: string (20–512 ký tự)

### 4.3. Users và hồ sơ tập

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/users/me/training-profile` | **v1** | user | 200 | `{ profile: TrainingProfile \| null }` · `Cache-Control: no-store` | OK |
| PUT | `/users/me/training-profile` | **v1** | user | 200 | `{ profile: TrainingProfile }` · `Cache-Control: no-store` | Training profile saved |
| GET | `/users/me` | cả hai | đăng nhập | 200 | `{ user: PublicUser }` | OK |
| PATCH | `/users/me` | cả hai | đăng nhập | 200 | `{ user: PublicUser }` | Profile updated |
| GET | `/users` | cả hai | admin | 200 | `{ items, page, limit, total, totalPages }` của PublicUser | OK |
| PATCH | `/users/:id/status` | cả hai | admin | 200 | `{ user: PublicUser }` | User status updated |
| GET | `/users/:id` | cả hai | admin | 200 | `{ user: PublicUser }` | OK |

**Đầu vào**

body của PUT `/users/me/training-profile` (strict: field lạ bị từ chối):

- `goal` **bắt buộc**: "general_fitness" \| "build_muscle" \| "lose_fat" \| "strength"
- `experienceLevel` **bắt buộc**: "beginner" \| "intermediate" \| "advanced"
- `daysPerWeek` **bắt buộc**: integer (≥ 1, ≤ 7)
- `sessionMinutes` **bắt buộc**: integer (≥ 15, ≤ 180)
- `location` **bắt buộc**: "home" \| "gym" \| "both"
- `equipmentIds` **bắt buộc**: array<string (uuid)> (tối đa 100 phần tử)
- `priorityMuscleIds` **bắt buộc**: array<string (uuid)> (tối đa 100 phần tử)
- `dislikedExerciseIds` **bắt buộc**: array<string (uuid)> (tối đa 100 phần tử)
- `limitations` **bắt buộc**: string (0–1000 ký tự)

body của PATCH `/users/me`:

- `fullName`: string (1–120 ký tự)
- `phone`: string (1–40 ký tự)
- `avatarUrl`: string (uri)
- `fitnessGoal`: "lose_weight" \| "gain_muscle" \| "increase_strength"
- `gender`: "male" \| "female"
- `weight`: number (> 0, ≤ 500)
- `height`: number (> 0, ≤ 300)
- `experienceLevel`: "beginner" \| "intermediate" \| "advanced"

query của GET `/users`:

- `page`: integer (> 0, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)
- `role`: "user" \| "trainer" \| "admin"
- `status`: "active" \| "locked" \| "disabled" \| "pending_verification"
- `keyword`: string (0–120 ký tự)

body của PATCH `/users/:id/status`:

- `status` **bắt buộc**: "active" \| "locked" \| "disabled" \| "pending_verification"

### 4.4. Exercise taxonomy

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/exercise-taxonomy/bodyParts` | cả hai | public | 200 | `{ items: [{ id, name, … }] }` · cache 900s `taxonomy:` | OK |
| GET | `/exercise-taxonomy/equipments` | cả hai | public | 200 | `{ items: [{ id, name, … }] }` · cache 900s `taxonomy:` | OK |
| GET | `/exercise-taxonomy/muscles` | cả hai | public | 200 | `{ items: [{ id, name, … }] }` · cache 900s `taxonomy:` | OK |
| POST | `/exercise-taxonomy/bodyParts` | cả hai | admin | 201 | `{ item }` | Taxonomy item saved |
| POST | `/exercise-taxonomy/equipments` | cả hai | admin | 201 | `{ item }` | Taxonomy item saved |
| POST | `/exercise-taxonomy/muscles` | cả hai | admin | 201 | `{ item }` | Taxonomy item saved |
| PATCH | `/exercise-taxonomy/:kind/:id` | cả hai | admin | 200 | `{ item }` | Taxonomy item renamed |
| DELETE | `/exercise-taxonomy/:kind/:id` | cả hai | admin | 200 | `{ item }` | Taxonomy item removed |

**Đầu vào**

body của POST `/exercise-taxonomy/bodyParts`, POST `/exercise-taxonomy/equipments`, POST `/exercise-taxonomy/muscles`, PATCH `/exercise-taxonomy/:kind/:id`:

- `name` **bắt buộc**: string (1–120 ký tự)

params của PATCH `/exercise-taxonomy/:kind/:id`, DELETE `/exercise-taxonomy/:kind/:id`:

- `kind` **bắt buộc**: "bodyParts" \| "equipments" \| "muscles"
- `id` **bắt buộc**: string (uuid)

### 4.5. Exercises

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/exercises` | cả hai | public | 200 | `{ items, page, limit, total, totalPages }` của Exercise · cache 300s `exercises:` | OK |
| GET | `/exercises/:id` | cả hai | public | 200 | `{ exercise: Exercise }` | OK |
| POST | `/exercises` | cả hai | admin, trainer | 201 | `{ exercise }` dạng hàng DB | Exercise created |
| PATCH | `/exercises/:id` | cả hai | admin | 200 | `{ exercise }` dạng hàng DB | Exercise updated |
| GET | `/admin/exercises` | cả hai | admin | 200 | `{ items, page, limit, total, totalPages }` của Exercise | OK |
| PATCH | `/admin/exercises/:id/review` | cả hai | admin | 200 | `{ exercise }` dạng hàng DB | Exercise reviewed |
| PATCH | `/admin/exercises/:id/deactivate` | cả hai | admin | 200 | `{ exercise }` dạng hàng DB | Exercise deactivated |

**Đầu vào**

query của GET `/exercises`, GET `/admin/exercises`:

- `page`: integer (> 0, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)
- `keyword`: string (0–120 ký tự)
- `bodyPart`: string (0–120 ký tự)
- `equipment`: string (0–120 ký tự)
- `targetMuscle`: string (0–120 ký tự)
- `secondaryMuscle`: string (0–120 ký tự)
- `status`: "pending" \| "active" \| "inactive" \| "rejected"

body của POST `/exercises`:

- `externalId`: string (0–120 ký tự)
- `name` **bắt buộc**: string (1–200 ký tự)
- `gifUrl`: string (uri)
- `instructions`: array<string (1–∞ ký tự)> (mặc định [])
- `status`: "pending" \| "active" \| "inactive" \| "rejected"
- `rawData`: object
- `bodyPartIds`: array<string (uuid)> (mặc định [])
- `equipmentIds`: array<string (uuid)> (mặc định [])
- `targetMuscleIds`: array<string (uuid)> (mặc định [])
- `secondaryMuscleIds`: array<string (uuid)> (mặc định [])

body của PATCH `/exercises/:id`:

- `externalId`: string (0–120 ký tự)
- `name`: string (1–200 ký tự)
- `gifUrl`: string (uri)
- `instructions`: array<string (1–∞ ký tự)> (mặc định [])
- `status`: "pending" \| "active" \| "inactive" \| "rejected"
- `rawData`: object
- `bodyPartIds`: array<string (uuid)> (mặc định [])
- `equipmentIds`: array<string (uuid)> (mặc định [])
- `targetMuscleIds`: array<string (uuid)> (mặc định [])
- `secondaryMuscleIds`: array<string (uuid)> (mặc định [])

body của PATCH `/admin/exercises/:id/review`:

- `status` **bắt buộc**: "approved" \| "rejected"
- `rejectionReason`: string (1–1000 ký tự)

### 4.6. Favorites

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/favorites` | cả hai | user, trainer | 200 | `{ items, page, limit, total, totalPages }` của Exercise | OK |
| POST | `/favorites` | cả hai | user, trainer | 201 | `{ favorite }` | Favorite added |
| GET | `/favorites/:id` | cả hai | user, trainer | 200 | `{ isFavorite: boolean }` | OK |
| DELETE | `/favorites/:id` | cả hai | user, trainer | 204 | rỗng | — |

**Đầu vào**

query của GET `/favorites`:

- `page`: integer (> 0, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)

body của POST `/favorites`:

- `exerciseId` **bắt buộc**: string (uuid)

### 4.7. Workout plans

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/workout-plans` | cả hai | user, trainer, admin | 200 | `{ items, page, limit, total, totalPages }` của hàng `workout_plans` | OK |
| POST | `/workout-plans` | cả hai | user, trainer, admin | 201 | `{ plan }` kèm `items` | Workout plan created |
| GET | `/workout-plans/today` | cả hai | user, trainer, admin | 200 | `{ items: [{ planId, title, dayNumber, items }] }` | OK |
| GET | `/workout-plans/:id` | cả hai | user, trainer, admin | 200 | `{ plan }` kèm `items` | OK |
| PATCH | `/workout-plans/:id` | cả hai | user, trainer, admin | 200 | `{ plan }` kèm `items` | Workout plan updated |
| DELETE | `/workout-plans/:id` | cả hai | user, trainer, admin | 200 | `{ plan }` | Workout plan archived |

**Đầu vào**

query của GET `/workout-plans`:

- `page`: integer (> 0, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)

body của POST `/workout-plans`:

- `title` **bắt buộc**: string (1–200 ký tự)
- `description`: string (0–2000 ký tự)
- `visibility`: "private" \| "trainer_visible" \| "public" (mặc định "private")
- `items`: array<{ exerciseId: string (uuid); dayNumber?: integer (> 0, mặc định 1); sortOrder?: integer (> 0, mặc định 1); sets?: integer (> 0); reps?: integer (> 0); durationSeconds?: integer (> 0); restSeconds?: integer (≥ 0); note?: string (1–1000 ký tự) }> (mặc định [])
- `schedule`: array<{ weekday: integer (≥ 1, ≤ 7); dayNumber: integer (> 0) }> (tối đa 7 phần tử, mặc định [])

query của GET `/workout-plans/today`:

- `weekday` **bắt buộc**: integer (≥ 1, ≤ 7)

body của PATCH `/workout-plans/:id`:

- `title`: string (1–200 ký tự)
- `description`: string (0–2000 ký tự)
- `visibility`: "private" \| "trainer_visible" \| "public" (mặc định "private")
- `items`: array<{ exerciseId: string (uuid); dayNumber?: integer (> 0, mặc định 1); sortOrder?: integer (> 0, mặc định 1); sets?: integer (> 0); reps?: integer (> 0); durationSeconds?: integer (> 0); restSeconds?: integer (≥ 0); note?: string (1–1000 ký tự) }>
- `schedule`: array<{ weekday: integer (≥ 1, ≤ 7); dayNumber: integer (> 0) }> (tối đa 7 phần tử, mặc định [])
- `status`: "active" \| "archived"

### 4.8. Workout sessions

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/workout-sessions` | cả hai | user, trainer | 200 | `{ items, page, limit, total, totalPages }`, mỗi hàng có `logged_sets` | OK |
| POST | `/workout-sessions` | cả hai | user, trainer | 201 | `{ session }` | Workout session started |
| GET | `/workout-sessions/stats` | cả hai | user, trainer | 200 | `{ totalSessions, thisWeekSessions, totalVolumeKg, currentStreak, longestStreak, weeklyVolume, topExercises }` | OK |
| GET | `/workout-sessions/progression/:exerciseId` | cả hai | user, trainer | 200 | `{ exerciseId, exerciseName, progression, personalRecord }` | OK |
| GET | `/workout-sessions/:id` | cả hai | user, trainer | 200 | `{ session }` kèm `logs`, `planned_exercises` | OK |
| PATCH | `/workout-sessions/:id` | cả hai | user, trainer | 200 | `{ session }` | Workout session updated |
| POST | `/workout-sessions/:id/logs` | cả hai | user, trainer | 201 | `{ log }` | Exercise log added |
| PUT | `/workout-sessions/:id/logs/:logId` | cả hai | user, trainer | 200 | `{ log }` | Set updated |
| DELETE | `/workout-sessions/:id/logs/:logId` | cả hai | user, trainer | 200 | `{ log: { deleted: true } }` | Set removed |
| GET | `/workout-sessions/:id/previous` | cả hai | user, trainer | 200 | `{ items }` | OK |

**Đầu vào**

query của GET `/workout-sessions`:

- `page`: integer (> 0, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)

body của POST `/workout-sessions`:

- `workoutPlanId`: string (uuid)
- `title` **bắt buộc**: string (1–200 ký tự)
- `notes`: string (0–2000 ký tự)
- `clientOperationId`: string (uuid)
- `dayNumber`: integer (> 0, ≤ 2147483647)

body của PATCH `/workout-sessions/:id`:

- `title`: string (1–200 ký tự)
- `notes`: string (0–2000 ký tự, nullable)
- `completed`: boolean
- `paused`: boolean
- `restEndsAt`: string (date-time, nullable)

body của POST `/workout-sessions/:id/logs`, PUT `/workout-sessions/:id/logs/:logId`:

- `exerciseId` **bắt buộc**: string (uuid)
- `setNumber`: integer (> 0, mặc định 1)
- `actualReps`: integer (> 0)
- `actualWeightKg`: number (≥ 0, ≤ 100000)
- `durationSeconds`: integer (> 0)
- `note`: string (0–1000 ký tự)
- `clientOperationId`: string (uuid)
- `restEndsAt`: string (date-time, nullable)

query của GET `/workout-sessions/:id/previous`:

- `exerciseId` **bắt buộc**: string (uuid)

### 4.9. Recommendations và điều chỉnh buổi tập

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| POST | `/recommendations` | **v1** | user | 201 | `{ runId, plan, selections, exclusions }` hoặc `{ runId, problem }` | OK |
| POST | `/recommendations/:id/accept` | **v1** | user | 201 | `{ planId }` | OK |
| POST | `/recommendations/:id/dismiss` | **v1** | user | 201 | `{ decision: "dismissed" }` | OK |
| POST | `/workout-sessions/:id/substitutions` | **v1** | user | 201 | `{ runId, replacement, reason, minutes }` hoặc `{ runId, problem }` | OK |
| POST | `/workout-sessions/:id/substitutions/accept` | **v1** | user | 201 | `{ applied, planned_exercises }` | OK |
| PUT | `/workout-sessions/:id/exercises/:exerciseId/feedback` | **v1** | user | 200 | `{ saved: true }` | OK |
| GET | `/workout-sessions/:id/exercises/:exerciseId/suggestion` | **v1** | user | 200 | `{ runId, action, reason, target }` hoặc `{ runId, problem }` · `Cache-Control: private, no-store` | OK |
| POST | `/workout-sessions/:id/exercises/:exerciseId/suggestion/accept` | **v1** | user | 201 | `{ applied, planned_exercises }` | OK |
| GET | `/admin/recommendation-templates` | cả hai | admin | 200 | `{ ruleVersion, items }` | OK |
| PATCH | `/admin/recommendation-templates/:id/review` | cả hai | admin | 200 | `{ template }` | OK |

**Đầu vào**

body của POST `/workout-sessions/:id/substitutions` (strict: field lạ bị từ chối):

- `slotId` **bắt buộc**: string (uuid)
- `expectedExerciseId` **bắt buộc**: string (uuid)
- `reason` **bắt buộc**: "equipment_busy" \| "at_home" \| "short_on_time" \| "disliked" \| "too_hard"
- `equipmentIds`: array<string (uuid)> (tối đa 100 phần tử)
- `remainingMinutes`: integer (> 0, ≤ 180)

body của POST `/workout-sessions/:id/substitutions/accept`, POST `/workout-sessions/:id/exercises/:exerciseId/suggestion/accept` (strict: field lạ bị từ chối):

- `runId` **bắt buộc**: string (uuid)

body của PUT `/workout-sessions/:id/exercises/:exerciseId/feedback` (strict: field lạ bị từ chối):

- `difficulty` **bắt buộc**: "easy" \| "right" \| "hard"
- `preference`: "liked" \| "disliked"

body của PATCH `/admin/recommendation-templates/:id/review` (strict: field lạ bị từ chối):

- `approved` **bắt buộc**: boolean

### 4.10. Notifications

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/notifications` | cả hai | đăng nhập | 200 | `{ items, page, limit, total, totalPages }` | OK |
| PATCH | `/notifications/read-all` | cả hai | đăng nhập | 204 | rỗng | — |
| PATCH | `/notifications/:id/read` | cả hai | đăng nhập | 200 | `{ notification \| null }` | Notification marked read |

**Đầu vào**

query của GET `/notifications`:

- `page`: integer (> 0, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)

### 4.11. Admin

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/admin/users` | cả hai | admin | 200 | `{ items, page, limit, total, totalPages }` của PublicUser | OK |
| PATCH | `/admin/users/:id/status` | cả hai | admin | 200 | `{ user: PublicUser }` | User status updated |
| GET | `/admin/audit-logs` | cả hai | admin | 200 | `{ items, page, limit, total, totalPages }`, mỗi hàng có `actor_email` | OK |
| GET | `/admin/email-deliveries` | cả hai | admin | 200 | `{ items, page, limit, total, totalPages }` | OK |

**Đầu vào**

query của GET `/admin/users`:

- `page`: integer (> 0, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)
- `role`: "user" \| "trainer" \| "admin"
- `status`: "active" \| "locked" \| "disabled" \| "pending_verification"
- `keyword`: string (0–120 ký tự)

body của PATCH `/admin/users/:id/status`:

- `status` **bắt buộc**: "active" \| "locked" \| "disabled" \| "pending_verification"

query của GET `/admin/audit-logs`:

- `page`: integer (> 0, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)
- `action`: string
- `entityType`: string
- `actorId`: string (uuid)

query của GET `/admin/email-deliveries`:

- `page`: integer (> 0, mặc định 1)
- `limit`: integer (> 0, ≤ 100, mặc định 20)

### 4.12. Ràng buộc không thể hiện trong bảng

- **Session:** `dayNumber` cần có `workoutPlanId`. PATCH phải có ít nhất một field.
- **Set log:** cần ít nhất một trong `actualReps`, `actualWeightKg`, `durationSeconds`.
- **Plan:** mỗi `weekday` chỉ xuất hiện một lần trong `schedule`; ngày được xếp lịch phải có bài tập.
- **Training profile:** các mảng ID không được trùng phần tử.
- **Duyệt exercise:** `rejected` bắt buộc có `rejectionReason`.
- **Chống gửi trùng:** cùng `clientOperationId` và cùng nội dung thì trả bản ghi cũ; khác nội dung thì 409.
- **Accept recommendation:** gọi lại với run đã accept thì trả cùng `planId`.

### 4.13. Socket.IO

Handshake gửi access token trong `auth.token`. Server kiểm tra token, trạng thái và email như HTTP, rồi đưa socket vào phòng `user:<id>`.

| Hướng | Event | Payload |
|---|---|---|
| Server → user | `notification:new`, `notification:count` | Thông báo, số chưa đọc |

## 5. Điểm bất thường có sẵn

| Hiện tượng | Xử lý |
|---|---|
| `ConflictException` trả 409 nhưng `code` là `SERVER_ERROR` | **Sửa trước khi ghi baseline**, task P0-C1 |
| JSON sai cú pháp trả 500 thay vì 400 | Đã sửa sau khi merge (FIX-01): trả 400 `VALIDATION_ERROR` |
| Socket `notification:*` được phát trước khi transaction commit | Đã sửa sau khi merge (FIX-02) |
| Accept và dismiss recommendation trả 201 thay vì 200 | Giữ nguyên |
| Hai yêu cầu refresh đồng thời dùng cùng một token có thể cùng thành công vì việc đọc và thu hồi token là hai thao tác riêng trên bản Nest | Đã sửa sau khi merge (FIX-03): yêu cầu thứ hai nhận 401 |
| Khi có cấu hình `REDIS_URL` nhưng không kết nối được Redis ngay từ lúc khởi động, `/api/health` bị treo và `SIGTERM` không tắt được server. Bản Nest cũng gặp lỗi này. | Đã sửa sau khi merge (FIX-04) |
