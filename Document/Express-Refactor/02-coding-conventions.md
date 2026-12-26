# 02. Quy ước viết code

Các ví dụ dùng feature `favorites`. Tên file giữ như hiện tại, chỉ thay `*.controller.ts` bằng `*.routes.ts`.

## 1. Database

```ts
// db/database.ts
import * as pool from "./pool";

export const db = {
  query: pool.query,
  withTransaction: pool.withTransaction,
};
```

`QueryExecutor` chuyển nguyên từ `database.service.ts` sang file này. Mọi nơi gọi `db.query(...)` hoặc `db.withTransaction(...)`, không tách hàm ra khỏi object, để test mock được.

## 2. Repository

```ts
// favorites.repository.ts
import { db, type QueryExecutor } from "../../db/database";

export async function contains(userId: string, exerciseId: string) {
  const result = await db.query(
    "SELECT 1 FROM favorite_exercises WHERE user_id = $1 AND exercise_id = $2",
    [userId, exerciseId],
  );
  return result.rows.length > 0;
}

export async function add(client: QueryExecutor, userId: string, exerciseId: string) {
  /* giữ nguyên SQL cũ, chạy bằng client.query */
}
```

- Giữ nguyên câu SQL, thứ tự tham số và giá trị trả về.
- Hàm chạy trong transaction nhận `client` ở vị trí như hiện tại.
- Hàm nội bộ của file thì không `export`.

## 3. Service

```ts
// favorites.service.ts
import { db } from "../../db/database";
import { AppError } from "../../utils/errors/AppError";
import codes = require("../../utils/errors/errorCodes");
import * as exercisesRepository from "../exercises/exercises.repository";
import * as favoritesRepository from "./favorites.repository";

export async function addFavorite(userId: string, exerciseId: string) {
  const favorite = await db.withTransaction(async (client) => {
    if (!(await exercisesRepository.ensureActive(client, exerciseId)))
      throw new AppError(codes.BAD_REQUEST, "Exercise must be active", 400);
    return favoritesRepository.add(client, userId, exerciseId);
  });
  return { favorite };
}
```

## 4. Route

```ts
// favorites.routes.ts
import { Router } from "express";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { requireAuth, requireRole } from "../../middlewares/auth";
import { sendNoContent, sendSuccess } from "../../utils/responses";
import { paginationQuery, uuidParam } from "../../utils/validators/commonSchemas";
import * as favoritesService from "./favorites.service";
import { favoriteSchema } from "./favorites.validation";

export const favoritesRoutes = Router();

favoritesRoutes.get("/", requireAuth, requireRole("user", "trainer"), asyncHandler(async (req, res) => {
  const query = paginationQuery.parse(req.query);
  sendSuccess(res, await favoritesService.listFavorites(req.auth.userId, query));
}));

favoritesRoutes.post("/", requireAuth, requireRole("user", "trainer"), asyncHandler(async (req, res) => {
  const { exerciseId } = favoriteSchema.parse(req.body);
  sendSuccess(res, await favoritesService.addFavorite(req.auth.userId, exerciseId), "Favorite added", 201);
}));

favoritesRoutes.delete("/:id", requireAuth, requireRole("user", "trainer"), asyncHandler(async (req, res) => {
  const { id } = uuidParam.parse(req.params);
  await favoritesService.removeFavorite(req.auth.userId, id);
  sendNoContent(res);
}));
```

- Mỗi route ghi rõ middleware quyền của nó. Không dùng `router.use(requireAuth)`.
- Thứ tự: limiter auth → `requireAuth` → `requireRole` → cache → handler.
- Trong handler, `parse` theo thứ tự body → query → params, trước khi gọi service. Dùng biến do `parse` trả về, không đọc lại `req.body`.
- Khi contract test hoặc kiểm thử trực tiếp trên Nest cho thấy thứ tự khác, giữ thứ tự của Nest để trả cùng lỗi khi nhiều đầu vào cùng sai.
- Mọi handler async đều bọc bằng `asyncHandler`.
- Đặt path cố định trước path có tham số: `/stats`, `/today`, `/me` đứng trước `/:id`.
- Handler không chứa `if` nghiệp vụ.

**Dùng TypeScript ở mức cần thiết:** ghi kiểu cho tham số của hàm export, lấy kiểu đầu vào từ Zod bằng `z.infer`, còn lại để TypeScript tự suy ra. Không tự viết generic; dùng generic có sẵn của thư viện, như `client.query<UserRow>(...)`, thì được. Tránh `any` và `as`.

## 5. Transaction

Đây là chỗ dễ sinh lỗi âm thầm nhất: câu SQL chạy nhầm bằng `db` vẫn thành công nhưng nằm ngoài transaction.

1. Trong callback của `withTransaction`, chỉ dùng biến mà callback nhận vào.
2. Mọi hàm được gọi bên trong đều phải nhận biến đó.
3. Hàm có tham số mặc định phải đặt tên khác `db`:

```ts
// SAI: tham số tự tham chiếu chính nó, lỗi ngay khi gọi
export async function get(userId: string, db: QueryExecutor = db) {}

// ĐÚNG
export async function get(userId: string, client: QueryExecutor = db) {}
```

4. Không gọi API ngoài (SendGrid, LLM) trong transaction.

Danh sách chỗ phải soát nằm trong [04-data-and-transactions.md](04-data-and-transactions.md).

## 6. Lỗi

Chỉ ném `AppError(code, message, status, details?)`. Bảng đổi, giữ nguyên `message`:

| Nest | Thay bằng |
|---|---|
| `NotFoundException(m)` | `new AppError(codes.NOT_FOUND, m, 404)` |
| `ConflictException(m)` | `new AppError(codes.CONFLICT, m, 409)` |
| `BadRequestException(m)` | `new AppError(codes.VALIDATION_ERROR, m, 400)` |

`BadRequestException` hiện trả mã `VALIDATION_ERROR`, nên không đổi thành `BAD_REQUEST`.

Với F08 và F09, khi chuyển `NotFoundException(m)` sang `AppError`, giữ HTTP 404 và mã `NOT_FOUND`. Trả thông báo nghiệp vụ `m` thay vì `Route not found: ...` như filter Nest trước đây.

## 7. Import và mock

```ts
import * as usersRepository from "../users/users.repository";
usersRepository.findById(id);
```

- Import cả module bằng `import * as`. Không dùng `const { findById } = require(...)`, vì tham chiếu bị chốt sớm và `jest.spyOn` không có tác dụng.
- Khi chuyển một file, đổi luôn các `require` nội bộ trong file đó thành `import` để có type. File chưa tới lượt thì chưa sửa.
- `jest.spyOn` không chặn được lời gọi giữa hai hàm **trong cùng một file**. Cần mock thì mock ở tầng dưới (repository hoặc `db`), không tách file chỉ để test.
- Tránh import vòng: service được gọi repository của feature khác; repository không gọi service.

## 8. Quy tắc commit

- Mỗi task một commit, tên theo mẫu `refactor(favorites): …` hoặc `test(favorites): …`.
- Không sửa SQL, đổi tên field hay dọn code không liên quan trong commit chuyển đổi.
- Thấy lỗi có sẵn thì ghi vào mục 5 của [03-api-contract.md](03-api-contract.md), không sửa kèm.
