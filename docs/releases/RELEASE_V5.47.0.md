# PickleUp V5.47.0 — CMS: gắn video YouTube hàng loạt

## Vì sao
V5.43.1 xuất 120 video MP4 sơ đồ sân, một video cho mỗi bài. Owner đăng lên YouTube rồi gắn vào bài qua CMS. Trước bản này phải mở từng bài, bấm "+ Thêm video", dán link, chọn góc: 120 lần.

## Mới
- CMS → cột trái → **🎬 Gắn video hàng loạt**. Dán danh sách, mỗi dòng một video: `PU-001 https://youtu.be/…` (dán được cả dòng CSV, link đầy đủ hoặc ID 11 ký tự). Mỗi dòng có thể ghi thêm góc `top`/`side`/`back`/`front`; không ghi thì dùng **Góc quay mặc định** (mặc định Trên cao, đúng cho video sơ đồ sân).
- **Xem trước** báo số video sẽ gắn, số video đã có trong bài (bỏ qua) và từng dòng lỗi: không có mã bài, mã không tồn tại, không có link hợp lệ, hai video trên một dòng, bài đã đủ 6 video. Dòng lỗi không được gắn.
- **Gắn vào bài** chỉ bật sau khi xem trước; sửa danh sách hoặc góc thì phải xem trước lại. Mỗi bài được gắn tăng `revision` 1, không đổi phiên bản đề; sau đó xuất `curriculum.js` và tạo PR như cũ.
- Chữ đơn thuần 11 ký tự (ví dụ một từ trong tiêu đề) không bị nhận nhầm là ID video.
- Chỉ áp dụng trong CMS (chỉ quản trị viên, [ADR-0014](../decisions/0014-cms-admin-access.md)); app người tập không đổi.

## Kiểm thử
- Unit `tests/content-core.test.js` (2 ca mới): phân tích link/ID/CSV, góc theo dòng, bỏ qua video trùng (cả trong cùng danh sách), các loại dòng lỗi, giới hạn 6 video/bài và 500 dòng/lần; bài sau khi gắn qua `validate` với bản trước.
- Playwright `tests/content-cms.spec.cjs` (1 ca mới): xem trước, đổi góc làm mất kết quả xem trước, gắn vào 2 bài, tệp xuất hợp lệ, `revision` +1, không tràn ngang.

## Phiên bản
App, assets và PWA `5.47.0` (`pickleup-shell-v5-47-0-stable`). Test nâng cấp xóa cache 5.46.2.
