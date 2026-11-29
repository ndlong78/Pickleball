# PickleUp V5.38.1 — Chọn video ngay khi trang vừa mở không còn bị bỏ qua

## Lỗi
Sau khi merge V5.38.0, CI `main` (run 46210348611, commit `5347553`) báo 1 test flaky trên WebKit: chọn tệp ngay khi vừa mở trang video thì trang không phản ứng.

## Nguyên nhân
Trang video hiện giao diện trước, rồi mới nạp script theo thứ tự. V5.38.0 nạp thêm 5 tệp tài khoản trước script phân tích, nên khoảng thời gian "đã thấy nút chọn video nhưng chưa có ai xử lý" dài hơn. Chọn tệp đúng lúc đó thì lựa chọn bị bỏ qua. Trên điện thoại mạng chậm, người dùng cũng gặp đúng lỗi này. Xem [LL-013](docs/LESSONS_LEARNED.md).

## Sửa
Khi script phân tích khởi động, nếu ô chọn video đã có tệp thì xử lý luôn tệp đó.

## Kiểm chứng
- Test mới giữ chậm script phân tích, chọn tệp trước khi script chạy: fail chắc chắn trước bản sửa, pass sau bản sửa.
- Local Chromium: `video-analysis.spec.cjs` lặp 3 lần, 33/33 pass. WebKit chạy trên CI.
- Không nới timeout, retry hay assertion nào.

## Phiên bản
App, assets và PWA `5.38.1` (`pickleup-shell-v5-38-1-stable`). Test nâng cấp xóa cache 5.38.0.
