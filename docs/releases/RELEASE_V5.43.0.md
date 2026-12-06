# PickleUp V5.43.0 — Hình động sơ đồ sân trong Học viện

Bước B7/H1 trong [PLAN_NEXT](../PLAN_NEXT.md). Owner yêu cầu ngày 06/12/2026: "Bạn tự làm H1 luôn, merge khi CI xanh". Quyết định: [ADR-0013](../decisions/0013-lesson-animation.md); đề bài: [LESSON_ANIMATION_BRIEF](../LESSON_ANIMATION_BRIEF.md).

## Vì sao
Chỉ 1/120 bài có video hướng dẫn. Sơ đồ tĩnh cho biết mục tiêu nhưng không cho thấy thứ tự: ai đánh, bóng nảy ở đâu, người tập di chuyển thế nào.

## Mới
- **Học viện → mỗi bài → "▶ Xem hình động"** (dưới sơ đồ tĩnh), cho cả 120 bài:
  - bài 1.0–3.0 theo 6 kỹ năng (giao, trả, dink, volley, di chuyển, chiến thuật); bài 3.0–5.0 theo 11 tình huống chiến thuật, có đồng đội và hai đối thủ;
  - mỗi bước: vị trí người chơi, đường bóng, điểm nảy (✕), vùng mục tiêu; phụ đề là 3 điểm cần nhớ; bước cuối là phần kiểm tra;
  - bài chiến thuật cơ bản vẽ hai phương án, phương án nên tránh có dấu ✕ đỏ.
- **Điều khiển:** Phát/Tạm dừng/Xem lại, Bước trước, Bước sau, đếm bước; dùng được bằng bàn phím; phụ đề đọc bằng trình đọc màn hình.
- **Giảm chuyển động** (cài đặt của máy): không tự chạy, mỗi bước hiện khung cuối.
- Chỉ chạy khi bấm; dừng khi rời trang hoặc ẩn tab. Không âm thanh, không mạng, không lưu gì, không tính là buổi đã tập.
- Ghi rõ: "Sơ đồ minh họa vị trí và đường bóng, không thay hướng dẫn kỹ thuật của HLV."
- Sơ đồ tĩnh không đổi (so từng byte). Bảng toạ độ của sơ đồ tĩnh được dùng chung để hình động chỉ đúng cùng mục tiêu.
- **Chưa có** ở màn đồng hồ Trên sân (giáo án cá nhân, định dạng khác — [PROD-04]).

## Kiểm thử
- **Unit `tests/lesson-animation.test.js` (5):** cả 120 bài sinh được 4 bước trong khung sân; mục tiêu bước cuối trùng ô mục tiêu của sơ đồ tĩnh; phụ đề đúng `cues`; luật chơi (giao chéo từ sau baseline vào ô giao, nảy trước khi trả, volley chưa nảy và đứng ngoài kitchen, dink rơi trong kitchen, bóng người tập luôn qua lưới, kết thúc sau vạch kitchen ở bài nâng cao); dữ liệu thiếu/lạ ra khung tĩnh an toàn.
- **Playwright `tests/lesson-animation.spec.cjs` (11):** một bài cơ bản và một bài 4.5–5.0 ở 390/820/1180/1440 px (không tràn ngang, bàn phím, không đổi `localStorage`); chạy hết rồi "Xem lại"; rời trang thì dừng; giảm chuyển động không tự chạy; offline sau khi service worker đã lưu.
- **Dung lượng (gzip -9):** thêm khoảng 6,6 KB, chỉ nạp ở trang Học viện: `lesson-animation-core.js` 2,8 KB, `lesson-animation-ui.js` 3,3 KB, phần thêm ở `court-diagrams.js`/`advanced-diagrams.js`/`academy-page.js`/`page-layout.css` 0,6 KB.
- **Chưa** xem trên điện thoại (checklist B10).

## Phiên bản
App, assets và PWA `5.43.0` (`pickleup-shell-v5-43-0-stable`). Test nâng cấp xóa cache 5.42.0.
