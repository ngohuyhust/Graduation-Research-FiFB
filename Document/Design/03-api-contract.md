# 03. API contract

Phần API dùng chung cho mọi tính năng: phiên bản, response, quyền và header. Route và đầu vào của từng tính năng nằm trong `features/<tính năng>/api.md`, xem [mục 4](#4-route-theo-tính-năng).

**Khi sửa route Express:**

- Kiểm tra app Flutter vẫn gọi đúng qua `/api/v1`. Web client cũ không thuộc phạm vi nghiệm thu.
- Giữ các route chung ở `/api`; route chỉ có ở v1 thì để dưới `/api/v1`.
- Giữ nguyên khung response, tên field, kiểm tra quyền và luồng đăng nhập, trừ khi task yêu cầu đổi contract.
- Dùng lại schema Zod có sẵn. Khi sửa auth, phân biệt refresh token của app native (trong body) với cookie của web.

## 1. Đường dẫn và phiên bản

| Prefix | Client | Route |
|---|---|---|
| `/api/v1` | Flutter (iOS, Android, Web) | Tất cả 72 route |
| `/api` | Web client cũ. | 59 route có bản "cả hai" |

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
| Taxonomy | Tất cả route ở [exerciseTaxonomy](features/exerciseTaxonomy/api.md) | 8 |
| Exercises | `GET /exercises`, `GET /exercises/:id`, `GET /admin/exercises`, `PATCH /admin/exercises/:id/review` | 4 |
| Favorites | Tất cả route ở [favorites](features/favorites/api.md) | 4 |
| Plans | Tất cả route ở [workoutPlans](features/workoutPlans/api.md) | 6 |
| Sessions | Tất cả route ở [workoutSessions](features/workoutSessions/api.md), trừ `stats` và `progression` | 8 |
| Recommendations | Tất cả route ở [recommendations](features/recommendations/api.md), gồm admin templates | 10 |
| Admin | `GET /admin/users`, `PATCH /admin/users/:id/status`, `GET /admin/audit-logs` | 3 |
| **Tổng trên iOS** | | **53** |

Flutter Web gọi thêm `/auth/login`, `/auth/refresh`, `/auth/logout` thay cho nhóm `mobile/*`. App không gọi 16 route còn lại, gồm toàn bộ [notifications](features/notifications/api.md), và cũng không dùng Socket.IO.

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
| `TrainingProfile` | Các field đầu vào ở [trainingProfiles](features/trainingProfiles/api.md), thêm `completedAt, updatedAt` |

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
| JSON sai cú pháp | 400 | `VALIDATION_ERROR` | Malformed JSON body |
| Body lớn hơn 1 MB | 413 | `PAYLOAD_TOO_LARGE` | Request body is too large |
| Charset hoặc kiểu nén không được hỗ trợ | 415 | `UNSUPPORTED_MEDIA_TYPE` | Nêu rõ giá trị không được hỗ trợ |
| Dữ liệu sai theo Zod | 400 | `VALIDATION_ERROR` | Request validation failed, `details` có `formErrors` và `fieldErrors` |
| ID sai ở 7 route recommendation/điều chỉnh buổi tập có `:id` | 400 | `VALIDATION_ERROR` | Validation failed (uuid is expected), `details: null` |
| Không có route | 404 | `NOT_FOUND` | Route not found: METHOD /path |
| Vượt rate limit | 429 | `RATE_LIMITED` | Tùy limiter |
| Lỗi ngoài dự kiến | 500 | `SERVER_ERROR` | Ở production là "Internal server error" |
| Đăng ký nhưng không gửi được email | 503 | `SERVICE_UNAVAILABLE` | Could not send the verification email. Please try again later. |

- Quyền được kiểm tra theo đúng thứ tự trong bảng, từ token tới role, rồi mới validate dữ liệu.
- **Quyền "đăng nhập"** nghĩa là mọi role, nhưng tài khoản phải active và đã xác minh email.
- **Cookie, chỉ dành cho Flutter Web:** `fifb_refresh_token`, HTTP-only, path `/api/auth` hoặc `/api/v1/auth` theo prefix đã gọi. Route `/auth/mobile/*` không đọc và không đặt cookie.
- **Rate limit auth** áp cho đúng 6 route ghi "limiter auth". `refresh`, `logout`, `change-password` và `mobile/refresh` không có.
- **Cache:** có `X-Cache: HIT` hoặc `MISS` khi Redis hoạt động, không có header này khi Redis tắt. Key là `prefix:` cộng `originalUrl`. Chỉ lưu response 2xx.

## 4. Route theo tính năng

Cột "OK" trong các file là status khi thành công. Chuỗi có thể còn được cắt khoảng trắng trước khi kiểm tra; file `*.validation.ts` là nguồn quyết định cuối cùng.

| Tính năng | Số route |
|---|---|
| [Đăng ký, đăng nhập và khôi phục phiên](features/auth/api.md) | 12 |
| [Tài khoản và thông tin cá nhân](features/users/api.md) | 5 |
| [Khai báo hồ sơ tập luyện](features/trainingProfiles/api.md) | 2 |
| [Danh mục dụng cụ, bộ phận và nhóm cơ](features/exerciseTaxonomy/api.md) | 8 |
| [Thư viện bài tập và duyệt bài](features/exercises/api.md) | 7 |
| [Đánh dấu bài tập yêu thích](features/favorites/api.md) | 4 |
| [Soạn lịch tập và xem buổi hôm nay](features/workoutPlans/api.md) | 6 |
| [Tập trực tiếp, lưu set, phục hồi và thống kê](features/workoutSessions/api.md) | 10 |
| [Gợi ý lịch, đổi bài và điều chỉnh mức tập](features/recommendations/api.md) | 10 |
| [Thông báo trong ứng dụng và số chưa đọc](features/notifications/api.md) | 3 |
| [Khu vực quản trị và phân quyền](features/admin/api.md) | 2 |
| [Nhật ký thao tác quản trị](features/audit/api.md) | 1 |
| [Gửi email và tra kết quả gửi](features/emailDeliveries/api.md) | 1 |
| Health (bên dưới) | 1 |
| **Tổng** | **72** |

| Method | Path | Bản | Quyền | OK | `data` khi thành công | `message` |
|---|---|---|---|---|---|---|
| GET | `/health` | cả hai | public | 200 | `{ status: "ok" }` | OK |

Socket.IO chỉ dùng cho [thông báo](features/notifications/api.md#socketio).
