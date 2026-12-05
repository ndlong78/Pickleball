# PickleUp – Huấn luyện Pickleball cá nhân

PWA tiếng Việt cho người chơi Pickleball, phát triển theo lộ trình từ nhập môn đến trình độ 5.0. Điểm trong ứng dụng là đánh giá nội bộ, **không phải DUPR** hay xác nhận rating thi đấu.

**Phiên bản hiện hành: V5.41.0** (05/12/2026, [release notes](docs/releases/RELEASE_V5.41.0.md)). Phiên bản đang chạy trên máy: Dữ liệu → **Thông tin ứng dụng**. Lịch sử đầy đủ các bản phát hành: [CHANGELOG.md](CHANGELOG.md). Kế hoạch 12/2026–05/2027: [docs/PLAN_2026-12_2027-05.md](docs/PLAN_2026-12_2027-05.md).

## Địa chỉ
- **Chính:** https://pickleup-staging.home-309.workers.dev/ (Cloudflare Workers Static Assets, tự deploy khi merge vào `main`). Có tài khoản (đăng nhập bằng mã email); dữ liệu của người đã đăng nhập lưu trên cloud.
- **Phụ:** https://ndlong78.github.io/Pickleball/ (GitHub Pages, build từ `main`). **Không có tài khoản**: dữ liệu chỉ lưu trên trình duyệt. Dữ liệu trình duyệt của hai địa chỉ tách riêng.

## Chín trang
Tổng quan · Hành trình · HLV cá nhân · Trên sân · Học viện (120 bài 1.0–5.0) · Tiến bộ · Thi đấu · Phân tích động tác (video) · Dữ liệu. Đặc tả: [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md).

## Dữ liệu
- **Cloud là nguồn chính** trên địa chỉ chính ([ADR-0002](docs/decisions/0002-cloud-default.md)). Chưa đăng nhập thì xem được nội dung nhưng không lưu được. Dữ liệu cũ trên máy được **mời** nhập vào tài khoản, có xem trước và xác nhận.
- Có cache IndexedDB và hàng chờ gửi để tập trên sân khi mất mạng; xung đột phải người dùng chọn, không tự ghi đè.
- Tự xóa tài khoản trong Dữ liệu → Tài khoản (mã email + gõ xác nhận). Máy chủ có sao lưu mã hóa hằng ngày. Vận hành: [docs/ACCOUNT_OPERATIONS.md](docs/ACCOUNT_OPERATIONS.md).
- **Video không rời thiết bị.** Chỉ số đo và gợi ý được lưu vào tài khoản khi người dùng bấm lưu ([ADR-0006](docs/decisions/0006-video-analysis.md), [ADR-0007](docs/decisions/0007-video-analysis-store.md)).
- Dữ liệu khách trên máy: trước khi xóa dữ liệu trình duyệt hay đổi máy, dùng **Tải bản sao lưu đầy đủ** trong Dữ liệu. Không khôi phục tệp sao lưu của người lạ.

## Giới hạn hiện tại
- Bài 4.0–5.0, các ngưỡng đánh giá và ngưỡng phân tích video **chưa được HLV người duyệt** và chưa hiệu chỉnh trên sân.
- Kiểm thử trên iPhone/Android thật mới ở mức owner tự thử; Playwright trên CI không thay cho kiểm thử thiết bị thật.

## Phát triển
- Node.js 24 (`.nvmrc`). `npm ci`, rồi:
  - `npm run test:unit`: unit test (Node test runner);
  - `npm run test:responsive`: Playwright, Chromium + WebKit;
  - `npm run check:gates`: kiểm tra PR không làm yếu cổng kiểm thử ([ADR-0005](docs/decisions/0005-gate-guard.md)).
- Backend (Supabase local, pgTAP, REST, trình duyệt thật + OTP) chạy trong `.github/workflows/backend-checks.yml`; xem [docs/BACKEND_PR1A.md](docs/BACKEND_PR1A.md).
- Kiến trúc: HTML/CSS/JS thuần + Supabase + IndexedDB; mỗi trang nạp module khi mở. Quy tắc cho người và agent: [AGENTS.md](AGENTS.md), [docs/ENGINEERING_STANDARDS.md](docs/ENGINEERING_STANDARDS.md), [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md), [docs/LESSONS_LEARNED.md](docs/LESSONS_LEARNED.md).
