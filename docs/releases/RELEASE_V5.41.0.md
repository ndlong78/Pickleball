# PickleUp V5.41.0 — Tải toàn bộ dữ liệu tài khoản

Giai đoạn G6 "Vận hành bền" trong [kế hoạch 12/2026–05/2027](../PLAN_2026-12_2027-05.md). Owner yêu cầu "Làm G6" ngày 05/12/2026.

## Vì sao
Từ V5.34 dữ liệu tập nằm trên tài khoản ([ADR-0002](../decisions/0002-cloud-default.md)). Trước bản này, người dùng chỉ tải được những gì đang có trên thiết bị (cứu hộ cache, sao lưu khách). Họ không tự lấy được toàn bộ dữ liệu của mình trên máy chủ để lưu giữ hay xem lại.

## Mới
- **Dữ liệu → Tài khoản → "Tải toàn bộ dữ liệu tài khoản (JSON)"**, hiện khi đã đăng nhập.
  - Đọc từ máy chủ qua đúng các RPC app đang dùng: `pull_changes` (đi hết các trang) và `list_video_analyses`.
  - Gồm mục tiêu, check-in, điểm Học viện, đánh giá, nhật ký tập, trận đấu, giáo án, lựa chọn và số đo video.
- **Nội dung tệp:**
  - Mỗi bản ghi chỉ lấy bản mới nhất.
  - Bản ghi đã xóa không có trong tệp, chỉ được đếm (`deletedNotIncluded`).
  - Mọi dòng phải thuộc đúng tài khoản đang đăng nhập; gặp dòng khác thì dừng và không tạo tệp.
  - Không chứa phiên đăng nhập hay token. Video không bao giờ được lưu nên không có trong tệp.
- **Định dạng:** `kind: "account-export"`, `schemaVersion: 1`. Tệp ghi rõ đây là bản sao để lưu giữ, **chưa phải tệp nhập lại được**.
- **Điều kiện:** cần mạng. Lỗi phiên, lỗi mạng và lỗi dữ liệu quá lớn đều có thông báo riêng. Không ghi gì vào bộ nhớ thiết bị.
- **Máy chủ chưa cài kho số đo video:** vẫn xuất phần còn lại, `videoAnalyses` để `null`.

## Kiểm thử
- **Unit `tests/account-export.test.js`:**
  - đi hết các trang;
  - giữ bản mới nhất, bỏ bản ghi đã xóa nhưng có đếm;
  - từ chối dòng của tài khoản khác hoặc trang dữ liệu sai định dạng;
  - lỗi phiên/mạng trả mã cố định;
  - thiếu kho video vẫn xuất phần còn lại;
  - tệp không chứa token.
- **CI backend, trình duyệt thật + Supabase local + OTP thật (Chromium và WebKit):** bấm nút, nhận tệp tải về, kiểm `account.id`, có 1 mục tiêu và 1 số đo video, mọi dòng đúng tài khoản, không có token.
- **Playwright local:** trang Dữ liệu và axe 38/38. Phần tử trạng thái mới không dùng `role="status"`, để không trùng selector `#accountPanel [role=status]` sẵn có.
- **Chưa** thử trên điện thoại với tài khoản thật.

## Phiên bản
App, assets và PWA `5.41.0` (`pickleup-shell-v5-41-0-stable`), bump bằng `npm run bump -- minor`. Test nâng cấp xóa cache 5.40.2.
