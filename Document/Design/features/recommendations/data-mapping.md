# Gợi ý lịch, đổi bài và điều chỉnh mức tập: gửi gì, trả về gì

[Đặc tả](spec.md) · [API](api.md) · [Dữ liệu](data.md) · **Gửi gì, trả về gì** · [Mã nguồn](code.md) · [Mục lục](../../README.md)

Bảng chỉ ghi kết quả **riêng** của tính năng này. Lỗi token, quyền, rate limit và ID sai dạng áp dụng cho mọi route, xem [bảng lỗi chung](../../05-error-mapping.md). "Zod" nghĩa là 400 `VALIDATION_ERROR` với message "Request validation failed".

## Lỗi theo endpoint

† ID sai dạng trả message "Validation failed (uuid is expected)".

| Endpoint | Khi gửi | Status | `code` | `message` |
|---|---|---|---|---|
| `POST /recommendations` | Không tạo được plan | 201 | — | Xem [thành công nhưng không có kết quả](#thành-công-nhưng-không-có-kết-quả) |
| `POST /recommendations/:id/accept` † | Không có đề xuất, của người khác hoặc không phải loại plan | 404 | `NOT_FOUND` | Recommendation not found |
| | Đề xuất đã bỏ qua, hoặc hồ sơ, bài tập, luật đã đổi | 409 | `CONFLICT` | Refresh your recommendation before saving. |
| | Đã accept trước đó | 201 | — | Không phải lỗi, trả cùng `planId` |
| `POST /recommendations/:id/dismiss` † | Không có đề xuất, hoặc của người khác | 404 | `NOT_FOUND` | Recommendation not found |
| | Đề xuất đã accept | 409 | `CONFLICT` | Recommendation already accepted |
| `POST /workout-sessions/:id/substitutions` † | Không có buổi tập, hoặc của người khác | 404 | `NOT_FOUND` | Workout session not found |
| | Buổi tập đã kết thúc, hoặc vị trí bài tập đã đổi | 409 | `CONFLICT` | This workout changed. Refresh the session. |
| `POST /workout-sessions/:id/substitutions/accept` † | Không có đề xuất, sai loại hoặc thuộc buổi tập khác | 404 | `NOT_FOUND` | Recommendation not found |
| | Đề xuất đã bỏ qua, hoặc luật đã đổi | 409 | `CONFLICT` | Request a new preview. |
| | Buổi tập đã kết thúc, hoặc vị trí bài tập đã đổi | 409 | `CONFLICT` | This workout changed. Refresh the session. |
| | Kết quả tính lại khác đề xuất đã xem | 409 | `CONFLICT` | The recommendation changed. Request a new preview. |
| `PUT /workout-sessions/:id/exercises/:exerciseId/feedback` † | Không có buổi tập, hoặc của người khác | 404 | `NOT_FOUND` | Workout session not found |
| | Buổi tập chưa kết thúc, hoặc bài chưa có set nào | 409 | `CONFLICT` | Feedback requires a logged exercise in a finished workout. |
| `GET /workout-sessions/:id/exercises/:exerciseId/suggestion` † | Không có buổi tập, hoặc của người khác | 404 | `NOT_FOUND` | Workout session not found |
| | Buổi tập đã kết thúc, bài đã có set, hoặc bài không xuất hiện đúng một lần | 409 | `CONFLICT` | Select one unlogged exercise in an active workout. |
| `POST /workout-sessions/:id/exercises/:exerciseId/suggestion/accept` † | Không có đề xuất, sai loại, hoặc thuộc buổi tập hay bài khác | 404 | `NOT_FOUND` | Recommendation not found |
| | Đề xuất đã bỏ qua, hoặc luật đã đổi | 409 | `CONFLICT` | Request a new preview. |
| | Buổi tập đã kết thúc, hoặc bài đã có set | 409 | `CONFLICT` | Select one unlogged exercise in an active workout. |
| | Kết quả tính lại khác đề xuất đã xem | 409 | `CONFLICT` | The recommendation changed. Request a new preview. |
| `GET /admin/recommendation-templates` | — | — | — | Chỉ có lỗi chung |
| `PATCH /admin/recommendation-templates/:id/review` | Không có template. ID là chuỗi như `full-body-3`, không phải UUID | 404 | `NOT_FOUND` | Recommendation template not found |

Hai route accept điều chỉnh buổi tập trả 201 khi đề xuất đã được accept trước đó.

## Thành công nhưng không có kết quả

Ba route đề xuất trả 2xx với `success: true` và `data.problem` khi request hợp lệ nhưng không có đề xuất phù hợp. Client phải kiểm tra `problem` trước khi đọc kết quả.

```json
{
  "success": true,
  "data": { "runId": "…", "problem": "Complete your training profile first." },
  "message": "OK"
}
```

| Endpoint | `problem` | Hướng dẫn người dùng |
|---|---|---|
| `POST /recommendations` | Complete your training profile first. | Mở màn hình hồ sơ tập |
| | Choose 2, 3 or 4 training days per week. | Sửa số ngày tập |
| | No approved template is available for this training schedule. | Chờ admin duyệt template |
| | Day N has no eligible … exercise. | Sửa dụng cụ hoặc danh sách không thích |
| | Day N needs more than M minutes. | Tăng thời gian mỗi buổi |
| `POST /workout-sessions/:id/substitutions` | Choose an exercise that occurs only once in this session. | Chọn bài khác |
| | This exercise already has a logged set. | Chọn bài chưa tập |
| | A training profile and a classified exercise are required. | Hoàn thành hồ sơ, hoặc chọn bài khác |
| | The duration of another unfinished exercise is unknown. | Không đổi được bài trong buổi này |
| | No replacement fits the movement, difficulty, equipment and time available. | Đổi lý do, dụng cụ hoặc thời gian |
| `GET /workout-sessions/:id/exercises/:exerciseId/suggestion` | No comparable rep-based workout history yet. | Tập theo mục tiêu hiện có |
