# ADR-0014 — Chỉ quản trị viên nội dung mở được CMS

**Trạng thái:** active.
**Ngày:** 06/12/2026.
**Người quyết định:** owner ("phân quyền lại các trang cms chỉ admin mới có quyền sửa chữa nội dung"; chọn phương án "Đăng nhập + vai trò admin").

## Bối cảnh
- `/cms/` là trang tĩnh: sửa bài trên trình duyệt rồi xuất `curriculum.js`. Không ghi gì lên máy chủ; nội dung chỉ đổi khi một PR được merge vào `main` (Cloudflare tự deploy).
- Trước V5.46.0 ai biết địa chỉ cũng mở được trình sửa. Owner muốn chỉ admin được dùng.
- Ràng buộc: [ARCH-01] không thêm backend khác; [DATA-09] mọi quyền kiểm ở máy chủ bằng RLS/RPC, cổng phía client chỉ là rollout control; [SEC-03] SQL trên project thật do owner chạy qua `supabase/manual/*`; [FLOW-07] ngân sách 0 USD.

## Quyết định
1. **Vai trò admin ở máy chủ:** bảng `pickleup_private.content_admins(user_id → auth.users, added_at, note)`, RLS bật và ép, client không đọc/ghi trực tiếp. Không có RPC nào thêm, sửa hay liệt kê admin: owner thêm/bớt bằng SQL Editor ([ACCOUNT_OPERATIONS §6](../ACCOUNT_OPERATIONS.md)). Xóa tài khoản thì dòng admin mất theo (cascade).
2. **Một câu hỏi duy nhất:** RPC `public.cms_access(p_protocol_version)` (security definer, chủ `pickleup_api`, `search_path` rỗng) trả `{status:"ok", admin:true|false}` cho chính người gọi; ẩn danh không gọi được; policy chỉ cho chủ RPC thấy dòng của người gọi, nên không lộ danh sách admin.
3. **Trang CMS khóa mặc định** (`cms/cms-gate.js`): trên host có Auth, phải đăng nhập (ở Dữ liệu → Tài khoản, cùng phiên) và máy chủ trả `admin:true` mới hiện trình sửa và mới tải `curriculum.js`. Mọi trường hợp khác (chưa đăng nhập, không phải admin, máy chủ chưa cài SQL, mất mạng, câu trả lời lạ) giữ khóa và nói rõ lý do. Đăng xuất/đổi tài khoản ở tab khác thì khóa lại.
4. Host không có Auth: `localhost`/`127.0.0.1` mở kèm ghi chú (phát triển và test); host khác (GitHub Pages) khóa.
5. **Ranh giới thật của việc sửa nội dung vẫn là GitHub:** chỉ PR được owner merge mới đổi app. Thêm các file nội dung (`curriculum.js`, `advanced-curriculum.js`, `modules/content-core.js`, `cms/`) vào `CODEOWNERS` là việc owner tự làm ở PR riêng có label `gates-change` (gate-guard chặn agent sửa `CODEOWNERS`, [CI-06]).

## Hệ quả
- Trước khi owner chạy `supabase/manual/staging_upgrade_20261206000100.sql` và tự cấp quyền, CMS trên địa chỉ chính khóa với mọi người, kể cả owner. App người tập không bị ảnh hưởng.
- Cổng ở trình duyệt chỉ quyết định ai được dùng công cụ: mã trang và `curriculum.js` vẫn công khai như mọi tài nguyên tĩnh, nên người có kỹ năng vẫn đọc được nội dung (vốn đã công khai trong app). Việc **đổi** nội dung vẫn cần quyền merge trên GitHub.
- Muốn chặn cả việc tải trang ở rìa mạng thì dùng thêm Cloudflare Access (miễn phí ≤ 50 người); không làm ở ADR này.
- Kiểm thử: pgTAP `supabase/tests/011_cms_admins.test.sql`, REST `scripts/test_cms.py`, kiểm bản SQL Editor trên DB 11 migration, Playwright `tests/cms-access.spec.cjs`.
