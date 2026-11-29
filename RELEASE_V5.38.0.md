# PickleUp V5.38.0 — Lưu số đo phân tích video vào tài khoản

Owner quyết định "lưu số đo lên tài khoản" ([ADR-0006](docs/decisions/0006-video-analysis.md)). Backend đã có ở #83 ([ADR-0007](docs/decisions/0007-video-analysis-store.md)); owner cài SQL trên project thật ngày 29/11/2026 và nhận `INSTALLED | 20261128000100`. Bản này nối giao diện vào backend đó.

## Người dùng thấy gì
- Sau khi phân tích xong một clip đủ dữ liệu, có nút **"Lưu số đo vào tài khoản"**.
- Mục mới **"Số đo đã lưu"** hiện 20 lần gần nhất: thời điểm, góc quay, các số đo và gợi ý. Mỗi lần có nút **Xóa** (hỏi xác nhận, xóa hẳn trên máy chủ).
- Khách: kết quả vẫn hiện, trang mời đăng nhập ở Dữ liệu → Tài khoản để lưu.
- Bản không có tài khoản (GitHub Pages, máy test): trang nói rõ số đo không được lưu.
- Mất mạng: không gửi gì, báo "Đang ngoại tuyến nên chưa lưu", kết quả vẫn ở trên trang để bấm lưu lại khi có mạng.

## Dữ liệu và an toàn
- Chỉ gửi bản tóm tắt: phiên bản phân tích, kỹ năng, trạng thái, góc quay, 4 số đo, tối đa 2 mã gợi ý, số khung hình, mã engine ASCII `mediapipe-1.2.3-pose_landmarker_lite`, thời điểm. **Video, khung hình và landmark không bao giờ được gửi** [PROD-11]. `core.toRecord` bỏ giá trị ngoài phạm vi CHECK và mã gợi ý lạ trước khi gửi.
- Chỉ qua `auth.videoRpc`, adapter chỉ cho 3 RPC `record/list/delete_video_analysis`. Không dùng `sync_changes`/`pull_changes` [DATA-11]. Không ghi `localStorage`/IndexedDB/Cache Storage; không đổi 18 khóa cũ.
- Mỗi kết quả có một `client_event_id` cố định, nên bấm lưu lại sau lỗi mạng không tạo bản trùng (server idempotent).
- Đổi tài khoản giữa chừng: phản hồi muộn bị bỏ, danh sách của tài khoản trước bị xóa khỏi màn hình.
- Lỗi được báo rõ: hết hạn phiên, đạt giới hạn 2000 lần, cần cập nhật ứng dụng, máy chủ chưa nhận.
- Số đo **không** phải điểm /20, DUPR hay attendance, và vẫn là gợi ý chưa được HLV kiểm chứng.

## Kiểm thử
- Unit: controller lưu/xem/xóa (khách, không Auth, ngoại tuyến, lỗi máy chủ, đổi tài khoản giữa chừng, retry cùng event id); `toRecord` (chỉ khóa server cho phép, kết quả thiếu dữ liệu không có số đo, giá trị ngoài phạm vi, mã engine); `videoRpc` chỉ cho 3 RPC; module lưu không tự gọi mạng.
- Playwright (localhost, không Auth): mục "Số đo đã lưu" và nút lưu bị khóa ở 320/390/820/1180/1440 px, không request, không đổi `localStorage`.
- Backend CI, trình duyệt thật + Supabase local + OTP thật (Chromium và WebKit): lưu → hàng có trên DB → tải lại trang vẫn thấy → xóa → hết; ngoại tuyến không gửi request; tự xóa tài khoản xóa luôn số đo.
- **Chưa thử trên iPhone/Android thật** với tài khoản thật.

## Phiên bản
App, assets và PWA `5.38.0` (`pickleup-shell-v5-38-0-stable`). Test nâng cấp xóa cache 5.37.1.
