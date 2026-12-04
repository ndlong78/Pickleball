# Spike G5 — Phân tích giao bóng bằng khung xương (chưa phát hành)

Giai đoạn G5 trong [kế hoạch 12/2026–05/2027](PLAN_2026-12_2027-05.md): thử xem có thể kiểm tra cú giao volley chỉ từ khung xương (MediaPipe Pose) hay không. Kết quả của G5 là **một trong hai**:
- phát hành `serve-v1` sau khi qua bộ clip có nhãn;
- hoặc ghi rõ lý do dừng và không phát hành.

Tài liệu này là phần spike. **Chưa có gì trong app thay đổi.**

## Luật cần kiểm và phần đo được
Học viện dạy (`modules/academy-lesson-core.js`): *"Cú giao volley: vợt chạm bóng dưới thắt lưng, đầu vợt không cao hơn cổ tay."* Kèm điều kiện tay vung theo đường từ dưới lên.

| Điều kiện | Khung xương đo được? | Cách làm trong spike |
|---|---|---|
| Chạm bóng dưới thắt lưng | **Ước lượng được** | Đường thắt lưng = hông + 30% khoảng hông → vai (tham số `waistFraction`, cần hiệu chỉnh). So độ cao cổ tay tay đánh tại "lúc chạm". |
| Tay vung từ dưới lên | **Ước lượng được** | Hướng vận tốc cổ tay tại lúc chạm có thành phần đi lên, và trong 0,4 s trước đó cổ tay ở thấp hơn điểm chạm. |
| Thời điểm chạm | **Chỉ ước lượng** | Không thấy bóng, nên lấy khung cổ tay nhanh nhất làm lúc chạm. |
| Đầu vợt không cao hơn cổ tay | **Không** | MediaPipe Pose không nhận vợt. |
| Cú thả bóng (drop serve) | **Không phân biệt được** | Drop serve không bị các điều kiện trên ràng buộc; không thấy bóng nên không biết người chơi dùng kiểu giao nào. |

Mọi kết quả đều kèm 4 lưu ý: không thấy bóng, không thấy vợt, drop serve không áp dụng, và gợi ý chưa được HLV kiểm chứng, không phải phán quyết trọng tài.

## Điều kiện quay khác với tư thế chuẩn bị
- **Tốc độ khung ≥ 24 fps, khuyên 60 fps.** Cú vung đi qua điểm chạm trong khoảng 0,1 s. Phân tích tư thế chuẩn bị chỉ lấy 5 khung/giây, ở mức đó cú vung gần như không thấy. Spike lấy 30 khung/giây bằng cách tua, chậm hơn nhưng đủ cho clip 1–3 giây.
- **Quay nghiêng, phía tay cầm vợt**, thấy trọn hông, vai và tay.
- **Đủ sáng:** tay đánh nhanh dễ nhòe, nên khung bị nhòe sẽ mất cổ tay.

## Đã làm
- `scripts/video-spike/serve-core.cjs`: hàm `analyzeServe(frames,size)`.
  - Chọn tay đánh: cổ tay đi quãng đường dài nhất.
  - Vận tốc tính theo đơn vị chiều dài thân mỗi giây.
  - Lúc chạm là khung nhanh nhất. Tại đó đo độ cao so với đường thắt lưng (`belowWaist`), hướng đi lên (`upward`) và độ nâng trong 0,4 s trước (`rise`).
  - Gợi ý có thể đưa ra: `serve_contact_high`, `serve_not_upward`.
  - Trả "chưa đủ dữ liệu" khi: dưới 24 fps (`low_fps`), không thấy thân hoặc tay (`body_hidden`), không có cú vung (`no_swing`).
- `tests/video-serve-spike.test.js`: chạy trên quỹ đạo tổng hợp, gồm các ca:
  - vung đúng từ dưới lên, chạm dưới thắt lưng → không có gợi ý;
  - chạm cao → báo `serve_contact_high`;
  - vung ngược từ trên xuống → báo `serve_not_upward`;
  - 5 fps, đứng yên, khuất hông → "chưa đủ dữ liệu";
  - đủ 4 lưu ý trong mọi kết quả.
- `npm run video:eval -- --mode serve --clips <thư mục>`: dùng đúng engine đã kiểm SHA-256 của app, lấy 30 khung/giây, rồi chạy `analyzeServe`.
  - Landmark chỉ nằm trong tiến trình chạy công cụ; báo cáo chỉ có số đo tóm tắt.
  - Nhãn trong `labels.csv`: `ok`, `insufficient`, hoặc `serve_contact_high` / `serve_not_upward` (nối bằng `;`).
- Đã chạy đầu-cuối trong container với engine thật:
  - clip người đứng yên (30 fps, 91 khung hợp lệ) → `no_swing`;
  - clip không người → `body_hidden`.
  - **Chưa có clip giao bóng thật nào.**

## Rủi ro đã thấy trước
1. **Lúc chạm lệch:** khung nhanh nhất có thể rơi trước hoặc sau lúc chạm thật vài khung, nhất là khi người chơi vung tiếp sau khi chạm. Ở 60 fps sai lệch khoảng 1–3 khung.
2. **Đường thắt lưng:** luật lấy rốn làm mốc, còn mốc hông của MediaPipe nằm ở khớp hông. Tỷ lệ 30% là giả định, phải hiệu chỉnh bằng nhãn.
3. **Nhòe chuyển động:** tay nhanh nhất cũng là lúc dễ mất landmark nhất. Clip quay 30 fps trong nhà có thể không đủ.
4. **Không biết là drop serve:** báo "chạm cao" cho một cú drop serve hợp lệ là sai về luật. Nếu phát hành, phải hỏi người dùng loại giao trước khi phân tích, hoặc chỉ nhận cú giao volley.

## Tiêu chí quyết định (phát hành `serve-v1` hay dừng)
Owner quay **≥ 30 cú giao volley**, quay nghiêng ở 60 fps, trong đó có:
- ≥ 10 cú đúng luật;
- ≥ 8 cú chạm cao hơn thắt lưng;
- ≥ 8 cú vung ngang hoặc từ trên xuống;
- vài clip "chưa đủ dữ liệu".

Gắn nhãn bằng mắt **trước** khi chạy công cụ (cách quay và gắn nhãn chung xem [VIDEO_CALIBRATION](VIDEO_CALIBRATION.md)).

| Kết quả | Quyết định |
|---|---|
| Khớp hoàn toàn ≥ 80%, mỗi gợi ý có precision ≥ 0,8 (ít báo sai), và đạt lại trên ≥ 10 clip mới | Làm `serve-v1`: chế độ "Giao bóng" trên trang video, hỏi loại giao (chỉ cú volley), đủ 4 lưu ý, bump MINOR |
| Khớp 60–80% | Hiệu chỉnh `waistFraction` / ngưỡng rồi đo lại một vòng. Nếu vẫn dưới 80% thì dừng |
| Khớp < 60%, hoặc precision của một gợi ý < 0,7 | **Dừng**: ghi số liệu vào tài liệu này, không phát hành; báo sai luật giao bóng gây hại hơn là không báo |

## Trạng thái
- **Spike xong phần mã và công cụ** (04/12/2026). Không đổi app, không bump version.
- **Chờ owner** quay bộ clip giao bóng có nhãn. Chưa thể quyết định phát hành hay dừng.
