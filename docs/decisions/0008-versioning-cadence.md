# ADR-0008 — Nhịp đánh phiên bản và vị trí release notes

**Trạng thái:** active.
**Ngày:** 29/11/2026.

## Bối cảnh
Owner nhận thấy "quá nhiều phiên bản". Số liệu từ git ngày 29/11/2026:
- 55 tệp `RELEASE_V*.md` nằm ở thư mục gốc (228 KB). Thư mục gốc có 110 mục, khó tìm mã.
- Từ V5.0.0 (29/10) tới V5.39.0 (29/11) là **39 bản MINOR** trong 31 ngày. Có ngày ra 7 bản (15/11).
- Nhiều bản MINOR là việc nội bộ hoặc staging sau cờ tắt, người dùng không thấy gì (V5.2–V5.19: lát cắt PR3–PR5 của V6).
- Nguyên nhân cơ chế: [PWA-01] buộc đổi version mỗi khi đổi file chạy trong trình duyệt, để làm mới cache PWA. Cộng với thói quen "mỗi PR một MINOR và một tệp release notes".
- Release notes không được deploy cho người dùng: `scripts/build-cloudflare.cjs` chỉ đóng gói js/css/html/ảnh.

## Quyết định
1. **Vị trí.** Mọi release notes nằm ở `docs/releases/`. 55 tệp cũ đã `git mv` nguyên văn vào đó và mọi link Markdown đã sửa. `CHANGELOG.md` là mục lục.
2. **Nhịp phiên bản** (quy tắc [PWA-03]):
   - **MINOR** (`5.x.0`): chỉ khi người dùng thấy tính năng mới hoặc hành vi thay đổi đáng kể.
   - **PATCH** (`5.x.y`): sửa lỗi, cải tiến nhỏ, việc nội bộ hoặc thử nghiệm sau cờ vẫn chạm file app. Vẫn phải đồng bộ version/cache theo [PWA-01].
   - **Không bump** khi chỉ đổi tài liệu, test hoặc CI (như trước).
   - Không nâng MINOR chỉ vì PR chạm file app.
3. **Release notes riêng** `docs/releases/RELEASE_VX.Y.0.md` chỉ cho MINOR. PATCH chỉ cần một mục trong `CHANGELOG.md`, nêu lý do, bằng chứng và PR. Nếu PATCH sửa sự cố đáng ghi nhận, liên kết tới mục `LL-NNN` thay vì tạo tệp riêng.
4. Khi có thể, gộp các sửa nhỏ cùng đợt vào một PR/PATCH thay vì nhiều bản liên tiếp. Không trì hoãn sửa lỗi ảnh hưởng dữ liệu hay an toàn chỉ để gộp.

## Không chọn
- **Gắn build ID (SHA commit) vào `?v=` và tên cache tự động**, tách hẳn khỏi phiên bản sản phẩm. Cách này giảm thêm số bản, nhưng chạm build, `sw.js` và test nâng cấp PWA, nên rủi ro cho người dùng PWA. Owner chọn quy tắc chặt hơn trước. Có thể xem lại bằng ADR mới nếu số PATCH vẫn quá nhiều.
- Gộp nội dung 55 tệp vào `CHANGELOG.md` rồi xóa: một tệp quá dài, khó tìm.

## Hệ quả
- Phiên bản phản ánh thay đổi người dùng thấy. Số PATCH vẫn tăng theo từng lần deploy có đổi mã app (cơ chế cache không đổi).
- Các tệp cũ giữ nguyên nội dung. Tiêu đề kiểu "(chưa merge/phát hành)" trong đó là trạng thái lúc viết [DOC-02].
- Tên phiên bản cũ không đổi lại.
