# 05. Bảng ánh xạ lỗi API

Tài liệu cho người viết client Flutter và người sửa backend Express: **gửi gì thì nhận lỗi gì, và client nên làm gì tiếp theo**.

- File này giữ phần lỗi dùng chung. Lỗi riêng của từng route nằm trong `features/<tính năng>/data-mapping.md`.
- Response thành công nằm ở [03-api-contract.md](03-api-contract.md) và `api.md` của từng tính năng.
- Nội dung mô tả code ngày 2026-12-28. Khi tài liệu và code khác nhau, code đúng.
- Path viết tương đối với `/api/v1`. UUID và token trong ví dụ là giá trị giả.

**Tìm nhanh:** có `status` và `code` thì xem [mục 2](#2-danh-mục-mã-lỗi). Đang gọi một route thì xem [mục 5](#5-lỗi-theo-tính-năng). Gặp lỗi 500 lạ thì xem [mục 7](#7-hành-vi-cần-sửa).

## 1. Cấu trúc response lỗi

```json
{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "message": "Email is already registered",
    "details": null
  },
  "requestId": "3f0c1a52-6d1e-4c8e-9d53-0a7f4f1b2c3d"
}
```

| Field | Kiểu | Cách dùng |
|---|---|---|
| HTTP status | số | Quyết định luồng xử lý: refresh token, cho thử lại, báo lỗi. |
| `error.code` | string | Nhóm lỗi, một trong 8 giá trị ở mục 2. Không phân biệt được từng lỗi cụ thể. |
| `error.message` | string | Câu tiếng Anh cho người đọc. App Flutter đang hiện thẳng câu này. Không viết logic dựa vào nó. |
| `error.details` | object \| null | Có dữ liệu khi Zod từ chối đầu vào, và khi plan bị trùng thứ tự bài tập. Còn lại là `null`. |
| `requestId` | string | Trùng header `X-Request-Id`. Gửi kèm khi báo lỗi để tra log. |

Khi Zod từ chối, `details` có hai phần:

```json
{
  "formErrors": ["At least one field is required"],
  "fieldErrors": { "email": ["Invalid email"], "phone": ["Required"] }
}
```

- `fieldErrors`: lỗi của từng field; hiện cạnh ô nhập tương ứng. Lỗi trong mảng hoặc object lồng nhau được gộp vào field ngoài cùng, ví dụ `items`.
- `formErrors`: lỗi của cả request, như thiếu điều kiện chung hoặc có field lạ ở schema strict.

## 2. Danh mục mã lỗi

| Status | `code` | Ý nghĩa | Gửi lại y nguyên có ích không? | Client nên làm |
|---|---|---|---|---|
| 400 | `VALIDATION_ERROR` | Đầu vào sai định dạng, hoặc sai ở vài kiểm tra nghiệp vụ | Không | Hiện lỗi theo `details`, cho sửa |
| 400 | `BAD_REQUEST` | Đúng định dạng nhưng vi phạm nghiệp vụ, hoặc mã OTP sai | Không | Hiện `message`, cho sửa |
| 401 | `UNAUTHENTICATED` | Thiếu token, token hỏng, hoặc sai mật khẩu | Chỉ sau khi refresh | Route cần đăng nhập: refresh một lần rồi gửi lại. Route login: báo sai thông tin |
| 403 | `FORBIDDEN` | Biết là ai nhưng không được phép | Không | Hiện `message`; không refresh |
| 404 | `NOT_FOUND` | Không có route, không có dữ liệu, hoặc dữ liệu của người khác | Không | Quay lại danh sách hoặc tải lại |
| 409 | `CONFLICT` | Xung đột với trạng thái hiện tại | Không | Tải lại dữ liệu rồi để người dùng quyết định |
| 429 | `RATE_LIMITED` | Gửi quá nhiều | Có, sau khi chờ | Chờ số giây trong header `Retry-After` |
| 500 | `SERVER_ERROR` | Lỗi ngoài dự kiến | Có thể | Request đọc: thử lại, giãn dần. Request ghi: chỉ tự thử lại khi có `clientOperationId` |

Dữ liệu của người khác trả 404 chứ không phải 403, để không lộ việc nó tồn tại.

## 3. Thứ tự kiểm tra

Server trả lỗi **đầu tiên** gặp phải, nên một request có nhiều vấn đề chỉ nhận một lỗi:

```text
CORS (403) → đọc JSON (400) → rate limit chung (429) → rate limit auth (429)
→ token (401) → trạng thái tài khoản, email (403) → role (403)
→ validate body, query, path (400) → nghiệp vụ (400, 401, 403, 404, 409)
```

- JSON hỏng trả 400 kể cả khi chưa đăng nhập.
- Sai role trả 403 trước khi server xem dữ liệu.
- Body thường được kiểm tra trước ID trên path. Cả hai cùng sai thì chỉ thấy lỗi của body.

## 4. Lỗi dùng chung

Các lỗi này có thể xuất hiện ở nhiều route và **không lặp lại** trong file của từng tính năng.

### 4.1. Request và hạ tầng

| Gửi | Status | `code` | `message` |
|---|---|---|---|
| Header `Origin` không nằm trong `CORS_ORIGIN` | 403 | `FORBIDDEN` | Origin is not allowed by CORS |
| Body JSON sai cú pháp, ví dụ `{bad` | 400 | `VALIDATION_ERROR` | Malformed JSON body |
| Path mã hóa sai, ví dụ `/exercises/%E0%A4%A` | 400 | `VALIDATION_ERROR` | Failed to decode param '%E0%A4%A' |
| Path hoặc method không tồn tại, hoặc route chỉ có ở v1 mà gọi qua `/api` | 404 | `NOT_FOUND` | Route not found: GET /api/v1/nope |
| Quá 200 request/phút (trừ `/health`) | 429 | `RATE_LIMITED` | Too many requests. Try again later. |
| Quá 20 request/15 phút, tính chung 6 route có limiter auth | 429 | `RATE_LIMITED` | Too many auth attempts. Try again later. |
| Lỗi không được xử lý | 500 | `SERVER_ERROR` | Production: Internal server error. Môi trường khác: message gốc của lỗi |

Hai giới hạn tính theo IP. Sáu route có limiter auth: `register`, `login`, `mobile/login`, `verify-email`, `request-password-reset`, `reset-password`.

### 4.2. Đăng nhập và quyền

Áp dụng cho mọi route không ghi "public".

| Gửi | Status | `code` | `message` |
|---|---|---|---|
| Không có header `Authorization: Bearer …` | 401 | `UNAUTHENTICATED` | Missing bearer token |
| Token sai chữ ký, sai dạng hoặc hết hạn | 401 | `UNAUTHENTICATED` | Invalid or expired token |
| Token đúng nhưng tài khoản không còn | 401 | `UNAUTHENTICATED` | Invalid token subject |
| Tài khoản bị khóa, vô hiệu hóa hoặc chờ xác minh | 403 | `FORBIDDEN` | Account is not active |
| Tài khoản active nhưng chưa xác minh email | 403 | `FORBIDDEN` | Email verification required |
| Role không có quyền | 403 | `FORBIDDEN` | Insufficient role |

### 4.3. Validate đầu vào

| Gửi | Status | `code` | `message` | `details` |
|---|---|---|---|---|
| Thiếu field bắt buộc, sai kiểu hoặc sai khoảng giá trị | 400 | `VALIDATION_ERROR` | Request validation failed | `fieldErrors` |
| ID trên path không phải UUID | 400 | `VALIDATION_ERROR` | Request validation failed | `fieldErrors.id: ["Invalid uuid"]` |
| ID không phải UUID ở 7 route đánh dấu † của [recommendations](features/recommendations/data-mapping.md) | 400 | `VALIDATION_ERROR` | Validation failed (uuid is expected) | `null` |
| Field lạ ở schema strict | 400 | `VALIDATION_ERROR` | Request validation failed | `formErrors: ["Unrecognized key(s) in object: 'a'"]` |
| `limit=500` ở route có phân trang | 400 | `VALIDATION_ERROR` | Request validation failed | `fieldErrors.limit: ["Number must be less than or equal to 100"]` |

Schema không strict sẽ bỏ qua field lạ, không báo lỗi.

## 5. Lỗi theo tính năng

| Tính năng | Bảng lỗi |
|---|---|
| Đăng ký, đăng nhập và khôi phục phiên | [auth](features/auth/data-mapping.md) |
| Tài khoản và thông tin cá nhân | [users](features/users/data-mapping.md) |
| Khai báo hồ sơ tập luyện | [trainingProfiles](features/trainingProfiles/data-mapping.md) |
| Danh mục dụng cụ, bộ phận và nhóm cơ | [exerciseTaxonomy](features/exerciseTaxonomy/data-mapping.md) |
| Thư viện bài tập và duyệt bài | [exercises](features/exercises/data-mapping.md) |
| Đánh dấu bài tập yêu thích | [favorites](features/favorites/data-mapping.md) |
| Soạn lịch tập và xem buổi hôm nay | [workoutPlans](features/workoutPlans/data-mapping.md) |
| Tập trực tiếp, lưu set, phục hồi và thống kê | [workoutSessions](features/workoutSessions/data-mapping.md) |
| Gợi ý lịch, đổi bài và điều chỉnh mức tập | [recommendations](features/recommendations/data-mapping.md) |
| Thông báo trong ứng dụng và số chưa đọc | [notifications](features/notifications/data-mapping.md) |
| Khu vực quản trị và phân quyền | [admin](features/admin/data-mapping.md) |
| Nhật ký thao tác quản trị | [audit](features/audit/data-mapping.md) |
| Gửi email và tra kết quả gửi | [emailDeliveries](features/emailDeliveries/data-mapping.md) |

Một số route [recommendations](features/recommendations/data-mapping.md#thành-công-nhưng-không-có-kết-quả) trả 2xx nhưng `data.problem` báo không có kết quả.

## 6. Client xử lý lỗi

### 6.1. App Flutter hiện tại

| Tình huống | App làm gì | Nguồn |
|---|---|---|
| 401 ở request cần đăng nhập | Refresh một lần, gửi lại một lần. Các request đồng thời dùng chung một lần refresh | [auth_repository.dart](../../mobile/lib/auth/auth_repository.dart) |
| 401 hoặc 403 khi khôi phục phiên lúc mở app | Xóa phiên, về màn hình đăng nhập | [auth_repository.dart](../../mobile/lib/auth/auth_repository.dart) |
| Lỗi khác khi khôi phục phiên | Giữ phiên, hiện trạng thái không khả dụng | [auth_controller.dart](../../mobile/lib/auth/auth_controller.dart) |
| 400, 404 hoặc 409 khi đồng bộ hàng đợi buổi tập | Đánh dấu thao tác bị từ chối, dừng đồng bộ và chờ người dùng xử lý | [session_repository.dart](../../mobile/lib/workouts/session_repository.dart) |
| Lỗi khác khi đồng bộ | Giữ thao tác trong hàng đợi để gửi lại | [session_repository.dart](../../mobile/lib/workouts/session_repository.dart) |
| 400 hoặc 404 khi bắt đầu buổi tập | Xóa yêu cầu đang chờ. Lỗi khác thì giữ lại để gửi lại | [session_repository.dart](../../mobile/lib/workouts/session_repository.dart) |

Lỗi do app tự tạo, không đến từ server:

| Tình huống | Message |
|---|---|
| Quá 20 giây | Connection timed out. Please try again. |
| Không kết nối được | Cannot reach FiFB. Check your connection and try again. |
| Response không phải JSON object | The server returned an unexpected response. |

App hiện chỉ đọc status và `error.message`. Vì vậy khi Zod từ chối, người dùng thấy "Request validation failed" mà không biết field nào sai.

### 6.2. Socket.IO

Handshake lỗi phát event `connect_error`. Lỗi chỉ có `message`, không có `code` hay `requestId`.

| Gửi trong `auth.token` | `message` |
|---|---|
| Không có token | Authentication required |
| Token sai hoặc hết hạn | Invalid or expired token |
| Tài khoản không còn | Invalid token subject |
| Tài khoản không active | Account is not active |
| Chưa xác minh email | Email verification required |

## 7. Hành vi cần sửa

Đây là hành vi **hiện tại** của code, không phải thiết kế mong muốn. Cột "Nên trả" là đề xuất, chưa được làm.

| # | Gửi | Đang trả | Hậu quả | Nên trả |
|---|---|---|---|---|
| G1 | `POST /auth/register` khi dịch vụ email lỗi | 500, nhưng tài khoản **đã được tạo** | Đăng ký lại nhận 409. Không có route gửi lại mã xác minh, nên tài khoản bị kẹt | 201 và có route gửi lại mã |
| G2 | `POST /auth/request-password-reset` khi dịch vụ email lỗi | 500 nếu email tồn tại, 200 nếu không | Lộ email nào đã đăng ký | 200 cho cả hai, ghi lỗi vào log |
| G3 | `POST` hoặc `PATCH /exercises` với `externalId` trùng, hoặc ID taxonomy không tồn tại | 500 | Lỗi của người gửi bị báo thành lỗi server | 409 khi trùng, 400 khi ID không tồn tại |
| G4 | Body JSON lớn hơn 1 MB | 500 | Như G3 | 413 |
| G5 | Charset hoặc `Content-Encoding` không được hỗ trợ | 500 | Như G3 | 415 |
| G6 | Request cần đăng nhập khi database lỗi | 401 "Invalid or expired token" | Sự cố server bị hiểu là hết phiên. App có thể xóa phiên nếu gặp lúc khởi động | 500 hoặc 503 |
| G7 | Số nguyên vượt 2147483647 ở field không có giới hạn trên, như `reps`, `sortOrder`, `setNumber` | 500 | Như G3 | 400 |
| G8 | `POST /workout-sessions/:id/logs` với bài không active | `BAD_REQUEST` hoặc `VALIDATION_ERROR` tùy có `clientOperationId` | Một lỗi có hai mã | Một mã duy nhất |
| G9 | `POST /auth/change-password` với mật khẩu hiện tại sai | 401 | Web client cũ hiểu là hết phiên, refresh rồi gửi lại một lần thừa | 400 |

Ngoài ra, khi đã cấu hình Redis mà Redis lỗi, rate limiter trả 500 cho mọi route có giới hạn. `/health` không bị ảnh hưởng.

**Mức kiểm chứng:** G1–G6, G8 và G9 đã chạy trên app Express với database giả lập, trừ phần tài khoản bị kẹt ở G1, nhánh có `clientOperationId` ở G8 và cách client phản ứng, được suy ra từ code. G7 và trường hợp Redis lỗi cũng suy ra từ code, chưa chạy.

## 8. Khi thêm hoặc đổi lỗi

1. Ném `AppError(code, message, status, details?)` với mã trong [errorCodes.ts](../../server/src/utils/errors/errorCodes.ts). Không tự ghi response lỗi trong route. `RATE_LIMITED` là ngoại lệ, được trả trực tiếp trong [rateLimiters.ts](../../server/src/middlewares/rateLimiters.ts).
2. Dùng đúng cặp status và `code` ở mục 2.
3. Viết `message` cho người dùng cuối, vì app hiện thẳng câu này. Không đưa SQL, tên bảng hay thông tin nội bộ vào.
4. Bắt lỗi ràng buộc database có thể do người gửi gây ra: `23505` thành 409, `23503` thành 409 hoặc 400. Xem mẫu ở [exerciseTaxonomy.service.ts](../../server/src/modules/exerciseTaxonomy/exerciseTaxonomy.service.ts).
5. Không đổi 400, 404 hay 409 của route buổi tập sang status khác nếu chưa sửa hàng đợi đồng bộ của app.
6. Thêm test, chạy `npm test -- --ci tests/contract` trong `server/`, rồi cập nhật `data-mapping.md` của tính năng, và `api.md` nếu contract đổi.
