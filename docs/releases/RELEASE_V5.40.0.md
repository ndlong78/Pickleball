# PickleUp V5.40.0 — Xu hướng số đo video và công cụ hiệu chỉnh ngưỡng

Phần 1 của giai đoạn G3 "Video v2: hiệu chỉnh" trong [kế hoạch 12/2026–05/2027](../PLAN_2026-12_2027-05.md). Owner yêu cầu "làm tiếp G3" ngày 04/12/2026.

## Vì sao
- Từ V5.38.0, số đo video được lưu vào tài khoản. Nhưng người dùng chỉ thấy danh sách từng lần, không thấy mình có đang tiến bộ không.
- Ngưỡng `ready-v1` (gối, hông, độ rộng chân, tay cầm vợt) là đề xuất ban đầu, chưa được đo trên clip thật. Muốn hiệu chỉnh có cơ sở thì cần cách đo mức khớp với nhãn, và cách đó phải dùng đúng mã phân tích của app.

## Mới
- **Mục "Xu hướng" trong "Số đo đã lưu":**
  - Mỗi số đo có một biểu đồ nhỏ theo thứ tự lần lưu (góc gối, góc hông, độ rộng chân / vai, độ cao tay). Vùng tô là khoảng gợi ý.
  - Chỉ so các lần **cùng góc quay và cùng phiên bản phân tích** với lần lưu mới nhất. Các lần khác bị loại, và trang ghi rõ số lần bị loại.
  - Cần ít nhất 2 lần cùng loại mới hiện biểu đồ.
  - Vẫn ghi "gợi ý tham khảo, chưa được HLV kiểm chứng; không phải điểm kiểm tra hay DUPR".
- **Công cụ `npm run video:eval`** (không phải tính năng người dùng): xem [`docs/VIDEO_CALIBRATION.md`](../VIDEO_CALIBRATION.md).
  - Chạy trang phân tích thật của app trong Chromium headless trên một thư mục clip có nhãn.
  - Báo mức khớp, precision/recall theo từng gợi ý, cảnh báo khi góc quay khác nhãn, và dò từng ngưỡng.
  - Clip không rời máy và không vào repo.
- `findingsFor(metrics, thresholds)` trong `video-analysis-core.js` nay nhận ngưỡng làm tham số, để công cụ thử ngưỡng khác bằng chính mã của app. Mặc định vẫn là ngưỡng `ready-v1`, nên kết quả trong app **không đổi**.

## Kiểm thử
- Unit:
  - `trendSeries`: chỉ lấy các lần cùng góc quay và phiên bản, sắp từ cũ đến mới, cần 2 điểm, bỏ qua dòng lỗi.
  - Công cụ hiệu chỉnh: đọc `labels.csv` (báo lỗi kèm số dòng), dự đoán bằng `findingsFor` của app, tính mức khớp, precision/recall, dò ngưỡng.
- Playwright, tài khoản giả (chỉ thay lời gọi mạng):
  - Biểu đồ ở 390 và 1180 px: đúng 3 biểu đồ, loại lần quay chính diện, không tràn ngang.
  - Không hiện biểu đồ khi chưa có 2 lần cùng loại.
  - Local Chromium: toàn bộ `video-analysis.spec.cjs` ×2 = 28/28.
- Chạy công cụ đầu-cuối trong container, engine MediaPipe thật đã kiểm SHA-256: clip có người (ảnh mẫu tư thế dựng thành video H.264, tự chuyển sang VP9) → góc chính diện, `stance_wide`; clip không người → chưa đủ dữ liệu. 14 giây cho 2 clip.
- **Chưa** có bộ clip có nhãn thật nên **chưa đổi ngưỡng**. **Chưa** thử biểu đồ trên điện thoại thật với tài khoản thật.

## Phiên bản
App, assets và PWA `5.40.0` (`pickleup-shell-v5-40-0-stable`), tạo bằng `npm run bump -- minor` (lần đầu dùng script). Test nâng cấp xóa cache 5.39.0.
