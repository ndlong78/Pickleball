# PickleUp V5.39.0 — Thông tin ứng dụng và checklist kiểm thử thiết bị thật

Giai đoạn G2 "Ổn định & chứng cứ" của [kế hoạch 12/2026–05/2027](docs/PLAN_2026-12_2027-05.md).

## Vì sao
Muốn biết ứng dụng chạy thật ra sao thì cần báo cáo từ điện thoại thật. Nhưng trước bản này, người dùng **không xem được** máy mình đang chạy phiên bản nào. PWA có thể còn giữ bản cũ trong bộ nhớ đệm, nên báo cáo không đối chiếu được.

## Mới
- **Dữ liệu → Thông tin ứng dụng** hiện:
  - phiên bản ứng dụng;
  - bộ nhớ đệm PWA và service worker có đang điều khiển trang không;
  - mở dạng ứng dụng đã cài hay trong trình duyệt;
  - kích thước màn hình, mạng, dung lượng đã dùng / cho phép, lưu trữ bền vững;
  - đã đăng nhập hay chưa (chỉ có/không);
  - trình duyệt và thời điểm.
- Nút **Sao chép thông tin thiết bị**, để dán vào báo cáo kiểm thử.
- **Không** chứa email, mã tài khoản, token hay dữ liệu tập. Chỉ đọc trên máy, không gửi đi đâu, không ghi gì.
- [`docs/DEVICE_QA_CHECKLIST.md`](docs/DEVICE_QA_CHECKLIST.md): checklist cho iPhone/Android, gồm 9 trang, tài khoản và đồng bộ ngoại tuyến, Hành trình 6 bước, phân tích video và cập nhật PWA, kèm mẫu ghi kết quả.

## Kiểm thử
- Unit `tests/app-info.test.js`:
  - đủ thông tin;
  - văn bản sao chép không có email/ID/token, kể cả khi chúng nằm trong bộ nhớ;
  - tính năng thiếu hoặc lỗi hiện "không rõ" thay vì lỗi trang.
- Playwright `tests/app-info.spec.cjs`:
  - 320/390/820/1440 px: hiện đúng phiên bản `PICKLEUP_BUILD`, không tràn ngang, nút ≥ 44 px;
  - sao chép đúng nội dung, không có dữ liệu riêng tư, `localStorage` không đổi.
- **Chưa** thử trên thiết bị thật. Đây chính là việc checklist dành cho owner.

## Phiên bản
App, assets và PWA `5.39.0` (`pickleup-shell-v5-39-0-stable`). Test nâng cấp xóa cache 5.38.1.
