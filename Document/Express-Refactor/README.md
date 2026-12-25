# Chuyển backend FiFB từ NestJS sang Express + TypeScript

Bộ tài liệu này là thiết kế và kế hoạch thực thi cho nhánh `refactor`. Người đọc là developer thực hiện việc chuyển đổi và người review.

**Trạng thái:** đã thiết kế, chưa chuyển feature nào sang Express. Mốc khảo sát là commit `08c81cd`, ngày 25/12/2026. Số liệu bên dưới đo ngày 26/12/2026, sau khi đã xóa các module trainer, certificate, review, connection và chat khỏi server.

## Mục tiêu

Thay NestJS bằng Express, viết service và repository bằng hàm. App Flutter không phải sửa gì, database không đổi.

**Client mục tiêu là app Flutter, ưu tiên iOS**, gọi qua `/api/v1`. Web client cũ trong `client/` không còn là điều kiện nghiệm thu: không cần kiểm tra hay sửa nó trong đợt này.

| Trong phạm vi | Ngoài phạm vi |
|---|---|
| Lớp HTTP, phân quyền, validation, cache, OpenAPI | Schema, migration, câu SQL |
| Class service/repository chuyển thành hàm | Quy tắc nghiệp vụ và luật recommendation |
| Test đang phụ thuộc vào Nest | Tính năng mới, gồm cả [spec recommendation dùng LLM](../FiFB_Hybrid_Recommendation_Spec.md) |
| Dockerfile, CI, tài liệu nếu bị ảnh hưởng | Web client cũ, kể cả các trang trainer/chat không còn backend; nâng cấp Express 5 |

## Đọc theo thứ tự

| File | Trả lời câu hỏi |
|---|---|
| [01-architecture.md](01-architecture.md) | Hệ thống mới gồm những phần nào, request đi qua đâu, vì sao chọn như vậy? |
| [02-coding-conventions.md](02-coding-conventions.md) | Viết repository, service, route và test như thế nào? |
| [03-api-contract.md](03-api-contract.md) | 72 route phải giữ nguyên những gì? |
| [04-data-and-transactions.md](04-data-and-transactions.md) | Chỗ nào dùng transaction, Redis, Socket.IO và cần cẩn thận điều gì? |
| [05-testing-strategy.md](05-testing-strategy.md) | Chứng minh bản mới chạy giống bản cũ bằng cách nào? |
| [06-tasks.md](06-tasks.md) | Làm task nào, theo thứ tự nào, khi nào thì xong? |
| [07-release-and-rollback.md](07-release-and-rollback.md) | Merge, deploy và quay lui ra sao? |

## Hiện trạng đã đo

| Hạng mục | Số liệu |
|---|---|
| Source server | 101 file, 5.468 dòng TypeScript |
| Route | 72, trong đó 59 route có ở cả `/api` và `/api/v1`, 13 route chỉ có ở `/api/v1` |
| Route app iOS thực sự gọi | 53, liệt kê ở mục 1 của [03-api-contract.md](03-api-contract.md) |
| Module Nest | 18, gồm `AppModule` |
| Unit/HTTP test | 234 test trong 29 file, tất cả pass; typecheck pass |
| File test đang dùng `app.locals.nest` | 12, chưa tính file integration |
| Route chưa có test thành công ở mức unit/HTTP | 11, liệt kê trong [05-testing-strategy.md](05-testing-strategy.md) |
| Integration test | 14 kịch bản, **chưa chạy lại** trong lần khảo sát này vì Docker trên máy đang tắt |

## Cách làm

Chuyển **từng feature trọn vẹn** theo thứ tự phụ thuộc: repository → service → route → test. Router Express đứng trước Nest, feature chưa chuyển vẫn chạy qua Nest. Sau mỗi task, server vẫn chạy được và toàn bộ test vẫn phải pass.

Cách ghép này đã được chạy thử, trước khi xóa các module trên, với `AppModule` thật trên cả hai prefix `/api` và `/api/v1`. Code thử nằm ngoài repo.

## Định nghĩa hoàn thành

- [ ] `server/src` và `server/tests` không còn import `@nestjs/*`, `rxjs`, `reflect-metadata`.
- [ ] Contract test cho 72 route khớp snapshot ghi từ bản Nest.
- [ ] Lint, format, typecheck, build và unit/HTTP test đều pass.
- [ ] Integration test pass trên PostgreSQL và Redis thật.
- [ ] E2E Flutter pass trên CI.
- [ ] Đạt bảng kiểm trên iPhone thật ở mục 6 của [05-testing-strategy.md](05-testing-strategy.md). CI không có job iOS nên bước này phải làm tay.
- [ ] `flyway/sql` không có thay đổi nào thuộc đợt refactor.
- [ ] README, `AGENTS.md`, plan, FiFB-Guide và report GR2 đã cập nhật.
