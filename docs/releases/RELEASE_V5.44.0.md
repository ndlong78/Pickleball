# PickleUp V5.44.0 — Hình động sơ đồ sân ở màn Trên sân

Phần còn lại của B7/H1 trong [PLAN_NEXT](../PLAN_NEXT.md) ("hình động ở màn Trên sân"). Owner yêu cầu "hãy tiếp tục" ngày 06/12/2026. Quyết định: [ADR-0013](../decisions/0013-lesson-animation.md) (mục bổ sung V5.44.0).

## Vì sao
V5.43.0 chỉ có hình động trong Học viện. Khi tập theo giáo án cá nhân ở màn Trên sân, người tập chỉ thấy sơ đồ tĩnh.

## Mới
- **Trên sân → đồng hồ → phần kỹ thuật 1–3 → "▶ Xem hình động"** dưới sơ đồ tĩnh:
  - giáo án cơ bản (24 bài tập, 6 kỹ năng): vị trí lấy đúng từ sơ đồ tĩnh của bài tập đó;
  - giáo án nâng cao 3.0–5.0: sân có đồng đội và hai đối thủ, cùng tình huống với sơ đồ tĩnh.
- **Phụ đề lấy từ chính bài tập** của giáo án cá nhân, không lấy từ bài Học viện ([PROD-04]): "Bố trí: …", cách tập, "Tránh: …", rồi "Kiểm tra: …".
- Khi mở, sơ đồ tĩnh tạm ẩn (hình động kết thúc ở cùng vị trí); chuyển sang phần sau thì sơ đồ tĩnh hiện lại, hình động dừng.
- Bấm Bắt đầu/Tạm dừng đồng hồ không làm mất hình động đang xem.
- Vẫn như Học viện: chỉ chạy khi bấm, dừng khi rời trang, giảm chuyển động, không âm thanh, không lưu gì, không tính là buổi đã tập ([PROD-03]).

## Kiểm thử
- **Unit `tests/court-animation.test.js` (5):** cả 24 bài tập cơ bản và mọi bài tập nâng cao sinh 4 bước trong khung sân; mục tiêu trùng sơ đồ tĩnh; phép chiếu giữ đúng lưới và vạch kitchen; luật chơi (bóng qua lưới, giao chéo qua kitchen, dink rơi trong kitchen, trả sau khi nảy, volley ngoài kitchen); bài tập lạ không có hình động.
- **Playwright `tests/court-animation.spec.cjs` (6):** 390/820/1180/1440 px (mở, đi bước, Bắt đầu/Tạm dừng không mất hình động, không tràn ngang, không ghi `localStorage`, sang phần sau thì đặt lại); giáo án nâng cao; rời trang thì dừng.
- **Dung lượng (gzip -9):** trang Trên sân nạp thêm khoảng 7,5 KB (`lesson-animation-core.js` 3,2 KB, `lesson-animation-ui.js` 3,5 KB, phần thêm ở `practice-runner.js`/`practice-diagrams.js` 0,8 KB). Trang Học viện thêm 0,5 KB.
- **Chưa** xem trên điện thoại (checklist B10).

## Phiên bản
App, assets và PWA `5.44.0` (`pickleup-shell-v5-44-0-stable`).
