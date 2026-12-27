# 01. Kiến trúc

## 1. Tổng quan

```mermaid
flowchart LR
  F[Flutter iOS] -->|/api/v1| M
  subgraph Server[Express + TypeScript]
    M[Middleware chung] --> T[Express Router]
    T --> S[Service]
    S --> D[Repository]
  end
  D --> P[(PostgreSQL)]
  D --> C[(Redis / Upstash)]
  S --> C
  D --> E[Resend]
```

Module `socket/` chỉ còn đẩy thông báo; app Flutter chưa dùng nên không có trong sơ đồ. Flutter Web gọi cùng `/api/v1` và được CI dùng để chạy E2E.

Đây là một ứng dụng duy nhất (modular monolith), chia theo feature. Không có microservice, queue hay thư viện DI.

## 2. Các lớp

| Lớp | Được làm | Không được làm |
|---|---|---|
| `*.routes.ts` | Khai báo route Express, gắn middleware quyền, `parse` đầu vào, gọi service, trả envelope | Viết SQL, viết quy tắc nghiệp vụ |
| `*.service.ts` | Quy tắc nghiệp vụ, mở transaction, xóa cache | Dùng `req`, `res` |
| `*.repository.ts` | SQL, đọc/ghi Redis của auth, đổi tên cột | Gọi service |
| `*.validation.ts` | Zod schema và type suy ra từ schema | Truy cập database |
| `recommendation.rules.ts` | Hàm thuần, cùng đầu vào cho cùng kết quả | Truy cập database, HTTP |

Hai module giữ nguyên hình dạng hiện có: `trainingProfiles` và `recommendations` viết SQL ngay trong service. Đợt này không tách thêm repository cho chúng.

## 3. Cây thư mục đích

```text
server/src/
├── server.ts               Mở cổng, gắn Socket.IO, tắt an toàn
├── app.ts                  Ghép middleware, route và error handler
├── routes.ts               Gắn router của mọi feature vào /api và /api/v1
├── db/
│   ├── pool.ts             Giữ nguyên
│   └── database.ts         Object db và type QueryExecutor
├── socket/
│   ├── index.ts            Khởi tạo và xác thực socket
│   └── emitters.ts
├── middlewares/            requestId, rateLimiters, errorHandler, auth, asyncHandler, responseCache
├── modules/<feature>/      routes, service, repository, validation, types
├── redis/  config/  utils/  types/
```

`server/openapi.json` là file tĩnh nằm ngoài `src/`, phục vụ cho Swagger UI.

Sẽ bị xóa: `app.module.ts`, 17 file module còn lại, mọi `*.controller.ts`, `db/database.service.ts` và các file Nest trong `common/`.

## 4. Đường đi của một request

```mermaid
sequenceDiagram
  participant C as Client
  participant G as Middleware chung
  participant R as Chuỗi middleware của route
  participant S as Service
  participant D as Repository
  C->>G: Request
  G->>G: requestId, helmet, compression, CORS, JSON, log, rate limit API
  G->>R: Route khớp
  R->>R: 1. rate limit auth (nếu có)
  R->>R: 2. kiểm tra quyền
  R->>R: 3. đọc cache (nếu có)
  R->>R: 4. handler parse body → query → params
  R->>S: gọi service
  S->>D: Đọc/ghi dữ liệu
  D-->>S: Kết quả
  S-->>C: { success, data, message }
  Note over G,R: Lỗi ở bất kỳ bước nào đều đi về errorHandler
```

**Thứ tự 1 → 4 là một phần của contract.** Ví dụ: ID sai mà không có token phải trả 401, không phải 400.

## 5. Lớp HTTP

Dùng Express Router như một dự án Node bình thường. TypeScript chỉ kiểm tra kiểu; không có generic, class hay decorator tự viết.

```ts
// middlewares/auth.ts
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  // đọc bearer token, tìm user, kiểm tra trạng thái và email
  // đạt thì gán req.auth, req.user rồi gọi next(); không đạt thì next(new AppError(...))
}

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!roles.includes(req.auth.role))
      return next(new AppError(codes.FORBIDDEN, "Insufficient role", 403));
    next();
  };
}
```

```ts
// middlewares/asyncHandler.ts: Express 4 không tự bắt lỗi của hàm async
type AsyncHandler = (req: Request, res: Response) => Promise<unknown>;

export function asyncHandler(handler: AsyncHandler) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res).catch(next);
  };
}
```

```ts
// routes.ts
const shared = Router();              // có ở cả /api và /api/v1
shared.use("/favorites", favoritesRoutes);

const v1Only = Router();              // chỉ có ở /api/v1
v1Only.use("/recommendations", recommendationsRoutes);

export function mountRoutes(app: Express) {
  app.use("/api", shared);
  app.use("/api/v1", shared, v1Only);
}
```

- Prefix `/api` được giữ cho web client cũ. Health check của Render và test đã chuyển sang `/api/v1`.
- **Kiểu của đầu vào** đến từ kết quả `schema.parse(...)`, không phải khai báo lại. `errorHandler` đổi `ZodError` thành 400 `VALIDATION_ERROR`. Vì vậy chỉ handler được `parse` đầu vào; service không ném `ZodError`.
- **`req.auth` và `req.user`** được khai báo trong `types/express.d.ts`.

**Giới hạn cần biết:** TypeScript không báo lỗi khi route quên `requireAuth` hoặc route public đọc `req.auth`. Contract test phải kiểm tra quyền của từng route.

## 6. Giai đoạn Nest và Express chạy chung

```mermaid
flowchart LR
  Q[Request] --> X{Express router có route này?}
  X -->|Có| E[Handler Express]
  X -->|Không| N[Nest]
  N -->|Không có| L[404 theo envelope chuẩn]
```

Trong `createApp()`, thứ tự là: middleware chung → `mountRoutes(app)` → `errorHandler` → Nest.

- **Phân quyền phải gắn theo từng route.** Không dùng `router.use(auth)`, vì nó sẽ chặn cả request đáng lẽ đi tiếp sang Nest và biến 404 thành 401.
- Khi một feature đã sang Express, xóa controller Nest của nó ngay để không có hai bản cùng tồn tại.
- `/api/openapi.json` trả file tĩnh ngay từ P1, nên không phụ thuộc feature nào đã chuyển.
- Service Nest chưa chuyển sẽ import trực tiếp hàm của feature đã chuyển, và bỏ tham số constructor tương ứng.

## 7. Quyết định thiết kế

| # | Quyết định | Lý do | Đánh đổi |
|---|---|---|---|
| 1 | Giữ Express 4.22 | Express 5 đổi `req.query` thành chỉ đọc và đổi cú pháp path. Nâng cùng lúc sẽ khó tìm nguyên nhân lỗi | Cần hàm bọc lỗi async |
| 2 | Service, repository là hàm export | Dễ đọc, đúng cách chủ dự án muốn viết | Test phải mock theo module |
| 3 | Dùng Express Router thông thường, TypeScript chỉ để kiểm tra kiểu | Đọc như Node/Express quen thuộc, không có khung tự viết | Không có gì ép phải khai báo quyền; contract test phải bắt lỗi này |
| 4 | Handler viết ngay trong `routes.ts`, bỏ file controller | Controller hiện chỉ chuyển tiếp 1–5 dòng | Handler dài quá thì phải đẩy logic về service |
| 5 | Object `db` có `query` và `withTransaction` | Gần với code cũ, chỉ cần mock một chỗ | `db` là biến toàn cục, phải theo quy tắc transaction |
| 6 | Chỉ dùng `AppError` | Hiện có hai kiểu lỗi, dẫn tới mã lỗi 409 sai | Sửa 18 chỗ `throw` |
| 7 | OpenAPI là file JSON tĩnh, xuất một lần từ bản Nest; thêm `swagger-ui-express`, bỏ `zod-to-json-schema` | Không cần code sinh tài liệu | Đổi API thì phải tự sửa `openapi.json` |
| 8 | Xóa trainer, certificate, review, connection và chat khỏi server **trước** khi chuyển | App Flutter không gọi, bớt 19 route phải chuyển | Web cũ mất các trang này. Bảng dữ liệu, migration và role `trainer` được giữ |

## 8. Yêu cầu phi chức năng

| Nhóm | Phải giữ |
|---|---|
| Bảo mật | Helmet, CORS allowlist, bcrypt, xoay vòng refresh token (app iOS gửi trong body, Flutter Web dùng cookie HTTP-only), đọc lại trạng thái tài khoản ở mỗi request |
| Rate limit | API 200 request/phút; auth 20 request/15 phút, bộ đếm auth dùng chung cho cả hai prefix |
| Quan sát | `X-Request-Id`, log HTTP có request ID, log lỗi ngoài dự kiến |
| Vận hành | Health ở cả hai prefix; tắt theo thứ tự HTTP → socket → Redis → PostgreSQL |
| Cấu hình | Không thêm, không đổi tên biến môi trường |
