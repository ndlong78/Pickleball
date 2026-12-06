# PickleUp V5.42.0 — Nhập lại tệp dữ liệu tài khoản

Bước B5 trong [PLAN_NEXT](../PLAN_NEXT.md). Owner yêu cầu "Hãy tiếp tục" lộ trình ngày 06/12/2026. Quyết định: [ADR-0012](../decisions/0012-account-reimport.md).

## Vì sao
V5.41.0 cho tải toàn bộ dữ liệu tài khoản thành một tệp JSON, nhưng tệp chỉ để lưu giữ. Nếu tài khoản mất một phần dữ liệu (ví dụ sau khi khôi phục từ bản sao lưu cũ hơn), người dùng không đưa được dữ liệu trong tệp trở lại.

## Mới
- **Dữ liệu → Tài khoản → "Nhập lại tệp dữ liệu tài khoản"**, ngay dưới nút tải, hiện khi đã đăng nhập trên địa chỉ chính.
  1. Chọn tệp. Tệp được đọc trên máy; tệp của tài khoản khác, bản sao lưu cũ của khách hay tệp hỏng bị từ chối ngay, không gọi máy chủ.
  2. "Xem trước" (cần mạng): so tệp với tài khoản, liệt kê theo từng loại: thêm · đã có · khác, giữ bản trong tài khoản · đã xóa trong tài khoản, không khôi phục · lỗi, không nhập · giữ trong tệp.
  3. Đánh dấu xác nhận rồi "Nhập vào tài khoản". Có dòng lỗi thì phải đánh dấu thêm ô bỏ qua dòng lỗi.
- **Nguyên tắc** ([ADR-0012](../decisions/0012-account-reimport.md)):
  - chỉ thêm bản ghi tài khoản đang thiếu; không ghi đè, không merge, không khôi phục bản ghi đã xóa;
  - nhập lại cùng tệp, hoặc một tệp tải sau đó, không tạo bản trùng;
  - mất mạng giữa chừng: chọn lại đúng tệp để tiếp tục, máy chủ nhận lại đúng các request cũ;
  - nhật ký tập và lựa chọn giáo án đi theo giáo án được thêm cùng lần;
  - số đo video chưa nhập lại (ở lại trong tệp);
  - dữ liệu cũ trong `localStorage` của máy không bị đụng tới.
- **Không đổi backend:** dùng bộ nhập nguyên tử sẵn có (`begin_import`/`import_batch`/`finish_import`).
- Mô tả và thông báo của nút tải đổi từ "chưa nhập lại được" sang chỉ tới mục nhập lại. Dòng `note` trong tệp mới vẫn giữ câu cũ ở bản này; tệp cũ và mới đều nhập được.

## Kiểm thử
- **Unit `tests/account-import.test.js` (7):** chạy thật `import-controller.js` với tài khoản giả có receipt, CAS, `client_event_id` duy nhất và rollback cả batch:
  - tệp của tài khoản không đổi → không thêm gì;
  - mất một phần → thêm đúng phần thiếu; ngày đã sửa giữ bản tài khoản; trận đã xóa không quay lại; nhập lại và tệp tải sau không thêm lần hai;
  - lựa chọn giáo án đi theo giáo án thêm cùng lần;
  - tệp V5.41.0 (câu "chưa nhập lại được", không có kho video) nhập được;
  - tệp hỏng, khóa trùng, sai loại, phiên bản 2, tài khoản khác, quá lớn → từ chối, không gọi máy chủ;
  - dòng lỗi vào quarantine, cần xác nhận riêng, dòng tốt vẫn vào;
  - mất mạng giữa chừng → tiếp tục từ checkpoint, không trùng.
- **Playwright `tests/account-import.spec.cjs`:** trang Dữ liệu thật, mapper/controller/IndexedDB thật, Auth giả; 390/820/1180/1440 px không tràn ngang; xem trước không ghi gì, nút nhập khóa tới khi xác nhận; nhập xong `localStorage` không đổi; chọn lại tệp → "đã được nhập", không gửi thêm.
- **CI backend `test_auth_browser` (Supabase local, OTP thật, Chromium + WebKit):** tệp vừa tải nhập lại → không thêm gì; tệp thêm một trận và một check-in → đúng hai dòng trong DB, mục tiêu giữ nguyên; chọn lại → không thêm.
- **Chưa** thử trên điện thoại với tài khoản thật.

## Phiên bản
App, assets và PWA `5.42.0` (`pickleup-shell-v5-42-0-stable`). Test nâng cấp xóa cache 5.41.4.
