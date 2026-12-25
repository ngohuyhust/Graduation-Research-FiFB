# 07. Merge, deploy và quay lui

## 1. Trước khi bắt đầu

- **Tách các thay đổi đang có.** Tại thời điểm viết, `V8__core_exercise_catalog.sql` và tài liệu recommendation đang nằm trong staging. Commit riêng hoặc stash để không lẫn vào refactor.
- **V8:** nếu file đã chạy trên bất kỳ database nào, khôi phục V8 và đưa thay đổi vào `V9`. Sửa migration đã chạy sẽ làm Flyway báo sai checksum.
- **CI không chạy khi push nhánh `refactor`.** Workflow chỉ nhận `main`, `develop`, `feature/**` hoặc pull request vào `main`/`develop`. Mở draft PR để có CI.

## 2. Điều kiện merge

- [ ] Đạt toàn bộ [định nghĩa hoàn thành](README.md#định-nghĩa-hoàn-thành).
- [ ] Snapshot contract không thay đổi kể từ commit baseline.
- [ ] Đã soát hết bảng transaction trong [04-data-and-transactions.md](04-data-and-transactions.md).
- [ ] Docker image build được; `/api/v1/health` và `/api/health` trả 200. Render đang dùng `/api/health`.
- [ ] Đã kiểm tra trên iPhone thật theo mục 6 của [05-testing-strategy.md](05-testing-strategy.md).

**Nếu chưa đạt trước ngày bảo vệ thì không merge.** Bản Nest vẫn dùng để demo được.

## 3. Deploy

Render tự deploy khi `main` có commit mới và CI pass, nên **merge đồng nghĩa với deploy**. Không merge sát giờ demo.

1. Merge PR bằng merge commit để có thể revert một lần.
2. Theo dõi health và log khởi động trên Render.
3. Mở app trên iPhone đang có phiên từ trước khi deploy, **không** đăng nhập lại. Phiên phải còn hiệu lực vì JWT secret, key Redis và định dạng refresh token không đổi.
4. Ghi thử một set, mở lại buổi tập và kiểm tra set đó.
5. Theo dõi tỷ lệ 401, 404 và 500 trong log.

## 4. Quay lui

| Tình huống | Cách làm |
|---|---|
| Lỗi khi đang làm một feature | Revert các commit của feature đó; feature quay về Nest, các feature khác không bị ảnh hưởng nếu chưa có feature sau phụ thuộc vào |
| Lỗi sau khi merge | Revert merge commit trên `main`, Render deploy lại bản Nest |
| Cần so với bản cũ | Checkout tag `pre-express` |

Quay lui không cần build lại app iOS vì URL và contract không đổi. Cũng không cần thao tác database vì schema và dữ liệu Redis giữ nguyên định dạng.

## 5. Rủi ro

| Rủi ro | Mức | Cách phát hiện | Cách giảm |
|---|---|---|---|
| SQL chạy ngoài transaction | Cao | Integration test, soát bảng transaction | Quy ước đặt tên và truyền client |
| Quên phân quyền | Cao | Contract test không token/sai role cho từng route | Bảng quyền cố định trong test; soát lại các route `public` ở P4-C1 |
| Sai thứ tự middleware | Trung bình | Contract test với dữ liệu và quyền cùng sai | Theo thứ tự cố định ở mục 4 của [02-coding-conventions.md](02-coding-conventions.md) |
| Test xanh vì mock sai chỗ | Trung bình | So số lần gọi mock, integration test | Không sửa `expect` |
| Import vòng | Trung bình | Lỗi hàm `undefined` khi khởi động | Repository không gọi service; `socket/` không import notifications |
| Lỗi chỉ xuất hiện trên iPhone (Keychain, HTTPS, chạy nền) | Trung bình | Bảng kiểm iPhone; CI không phát hiện được | Thử trên iPhone ngay sau F10, không đợi tới P4 |
| OpenAPI lệch | Thấp | Test so danh sách route với `openapi.json` | Đổi API thì sửa `openapi.json` trong cùng commit |
| Trễ hạn đồ án | Trung bình | Theo dõi task | Mỗi task đều để lại bản chạy được; không merge nếu chưa xong |
