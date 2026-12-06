# PickleUp V5.46.0 — CMS chỉ mở cho quản trị viên

Owner yêu cầu ngày 06/12/2026: "phân quyền lại các trang cms chỉ admin mới có quyền sửa chữa nội dung", chọn phương án đăng nhập + vai trò admin. Quyết định: [ADR-0014](../decisions/0014-cms-admin-access.md).

## Mới
- **`/cms/` khóa mặc định.** Chỉ tài khoản có trong danh sách quản trị viên nội dung (máy chủ kiểm, RLS + RPC `cms_access`) mới thấy trình sửa; trình sửa và `curriculum.js` chỉ được tải sau khi máy chủ xác nhận.
- Người khác thấy "Chỉ quản trị viên" kèm lý do: chưa đăng nhập (có liên kết tới Dữ liệu → Tài khoản), không phải admin, máy chủ chưa cài quyền, mất mạng. Đăng xuất/đổi tài khoản ở tab khác thì khóa lại.
- GitHub Pages (không có tài khoản) khóa CMS; bản chạy trên máy (`localhost`) mở kèm ghi chú.
- Danh sách admin chỉ owner sửa được trong Supabase SQL Editor; không có nút hay RPC cấp quyền. Xóa tài khoản thì mất quyền theo.
- Không sửa `CODEOWNERS` trong PR này (gate-guard coi đó là thay đổi cổng). Owner có thể tự thêm `curriculum.js`, `advanced-curriculum.js`, `modules/content-core.js`, `cms/` vào `CODEOWNERS` ở PR riêng có label `gates-change`.
- App người tập không đổi.

## Owner cần làm (một lần)
1. Supabase SQL Editor: chạy `supabase/manual/staging_upgrade_20261206000100.sql` → `INSTALLED | 20261206000100` (cần đã cài kho số đo video `20261128000100`).
2. Cấp quyền cho email của mình theo [ACCOUNT_OPERATIONS §6](../ACCOUNT_OPERATIONS.md) (phải trả về 1 dòng).
3. Đăng nhập app trên trình duyệt, mở `/cms/`.

Trước khi làm, CMS khóa với mọi người, kể cả owner.

## Kiểm thử
- **pgTAP `supabase/tests/011_cms_admins.test.sql`:** RLS ép; client không đọc/ghi bảng; chủ RPC chỉ đọc; không RPC nào quản lý admin; A chưa là admin → owner thêm → A là admin, B không; không lộ danh sách; ẩn danh bị từ chối; xóa tài khoản xóa quyền.
- **REST `scripts/test_cms.py`** trên Supabase local; **bản SQL Editor** cài trên DB 11 migration rồi kiểm (`scripts/fixtures/cms_admins_upgrade_verify.sql`) — các bước CI mới trong `backend-checks.yml`.
- **Playwright `tests/cms-access.spec.cjs` (9):** admin mở được ở 390/1440 px và bị khóa lại khi đăng xuất; 7 trường hợp bị khóa và không tải nội dung. `tests/content-cms.spec.cjs` không đổi, vẫn qua (bản chạy trên máy).
- Không dùng project Supabase thật ([DATA-03]).

## Phiên bản
App, assets và PWA `5.46.0` (`pickleup-shell-v5-46-0-stable`).
