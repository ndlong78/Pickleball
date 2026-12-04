# Hiệu chỉnh phân tích video bằng bộ clip có nhãn (G3)

Giai đoạn G3 của [kế hoạch 12/2026–05/2027](PLAN_2026-12_2027-05.md). Ngưỡng hiện tại (`ready-v1`) là đề xuất ban đầu và **chưa được HLV kiểm chứng** [PROD-11]. Tài liệu này mô tả cách đo mức khớp giữa gợi ý của app và nhãn do người quay đặt, để quyết định có tạo ngưỡng `ready-v2` hay không.

## Riêng tư
- Clip chỉ nằm trên máy chạy công cụ. **Không** commit clip hay ảnh vào repo: `video-eval/` và `video-eval-out/` đã nằm trong `.gitignore`. Nên để clip ở ngoài thư mục repo.
- Báo cáo chỉ có tên tệp, số đo tóm tắt và mã gợi ý, giống những gì app lưu vào tài khoản. Không có khung hình hay landmark.
- Chỉ dùng clip của chính mình hoặc của người đã đồng ý.

## 1. Quay clip (30–50 clip)
Quay như hướng dẫn trong app: máy cố định ngang hông, cách 3–5 m, thấy trọn người, đủ sáng, 3–10 giây, một người trong khung.

Cần **đủ mỗi loại** để đo được từng gợi ý (mỗi dòng nên có ít nhất 3–5 clip):

| Loại | Quay thế nào | Góc quay | Nhãn |
|---|---|---|---|
| Tư thế tốt | Gối gập vừa, người hơi đổ trước, vợt trước ngực, chân rộng hơn vai | nghiêng **và** chính diện | `ok` |
| Gối thẳng | Đứng gần như thẳng chân | nghiêng | `knee_straight` |
| Gối hơi cao | Gập gối rất ít | nghiêng | `knee_soft` |
| Gối quá sâu | Ngồi thấp | nghiêng | `knee_deep` |
| Thân thẳng đứng | Gập gối nhưng lưng thẳng đứng | nghiêng | `hip_upright` |
| Chân hẹp | Hai chân sát nhau | chính diện | `stance_narrow` |
| Chân quá rộng | Dạng chân rất rộng | chính diện | `stance_wide` |
| Tay thấp | Vợt ngang hoặc dưới hông | nghiêng hoặc chính diện | `hands_low` |
| Lỗi kép | Ví dụ gối thẳng **và** tay thấp | nghiêng | `knee_straight;hands_low` |
| Không đủ dữ liệu | Bị khuất chân, đứng quá xa, ngoài khung | bất kỳ | `insufficient` |

Thêm đa dạng nếu có thể: 2–3 người khác nhau, trong nhà và ngoài trời, quần áo khác màu.

## 2. Gắn nhãn: `labels.csv`
Đặt cùng thư mục với clip:
```
file,view,expect,note
IMG_0101.MOV,side,ok,tư thế tốt
IMG_0102.MOV,side,knee_straight;hands_low,đứng thẳng tay thấp
IMG_0103.MOV,front,stance_narrow,
IMG_0104.MOV,any,insufficient,chân ra khỏi khung
```
- `view`: `side` (nghiêng), `front` (chính diện), `oblique` (chéo) hoặc `any`. Báo cáo cảnh báo khi app nhận góc quay khác nhãn.
- `expect`: `ok`, `insufficient`, hoặc tối đa 2 mã gợi ý nối bằng `;`. App chỉ đưa tối đa 2 gợi ý nặng nhất; nếu một clip có 3 lỗi, ghi 2 lỗi nặng nhất theo thứ tự ưu tiên: gối thẳng / tay thấp, rồi gối quá sâu / thân thẳng đứng / chân hẹp, rồi gối hơi cao / chân rộng.
- Mã gợi ý: `knee_straight`, `knee_soft`, `knee_deep`, `hip_upright`, `stance_narrow`, `stance_wide`, `hands_low`.
- Nhãn phải là đánh giá bằng mắt **trước khi** xem kết quả app, để không bị app dẫn dắt.

## 3. Chạy
Trên máy có Node 24 và ffmpeg:
```bash
npm ci
npx playwright install chromium
npm run video:eval -- --clips ~/pickleup-clips --sweep
```
- Công cụ build app, chạy trang Phân tích động tác thật trong Chromium headless, tải bộ phân tích một lần (kiểm tra SHA-256 như trên điện thoại), rồi phân tích từng clip.
- Clip không phải WebM được ffmpeg chuyển sang VP9 trước, vì Chromium của Playwright không giải mã H.264/HEVC. Phần phân tích vẫn là mã của app.
- Bộ phân tích lưu ở `~/.cache/pickleup-video-engine` (`--engine-cache` để đổi). Nếu jsDelivr bị chặn, công cụ lấy đúng tệp đó từ gói npm `@mediapipe/tasks-vision` và vẫn kiểm tra mã băm.
- Kết quả: `video-eval-out/report.md` và `report.json`.

**Không có máy tính?** Gửi thư mục clip (zip) cho phiên agent. Agent chạy công cụ trong container và chỉ đưa vào repo báo cáo số liệu, không đưa clip.

## 4. Đọc báo cáo và quyết định `ready-v2`
- **Khớp hoàn toàn:** tập gợi ý của app trùng nhãn, hoặc cùng là "chưa đủ dữ liệu".
- **Precision/Recall theo từng gợi ý:** precision thấp là app báo lỗi không có thật; recall thấp là app bỏ sót lỗi.
- **Dò ngưỡng** (`--sweep`): đổi từng ngưỡng một trong khoảng hợp lý và cho biết giá trị nào khớp nhãn nhiều nhất. Với dưới 30 clip, báo cáo cảnh báo khả năng khớp riêng bộ đó.

Chỉ đổi ngưỡng trong app khi đủ **cả bốn** điều kiện:
1. Có ít nhất 30 clip, mỗi gợi ý cần đổi có ít nhất 3 clip mang nhãn đó.
2. Ngưỡng mới làm mức khớp tăng rõ (≥ 10 điểm %), và không gợi ý nào tụt precision hoặc recall.
3. Kiểm lại trên **bộ clip thứ hai** chưa dùng để dò, hoặc ít nhất 10 clip mới, và vẫn đạt mức khớp ≥ 80% (tiêu chí G3).
4. PR đổi ngưỡng tăng `VERSION` lên `ready-v2`. Kết quả cũ (`ready-v1`) không so với kết quả mới; biểu đồ xu hướng đã tự tách theo phiên bản. App vẫn ghi "chưa được HLV kiểm chứng".

## Giao bóng (spike G5)
`npm run video:eval -- --mode serve --clips <thư mục>` dùng cùng `labels.csv`. Cột `expect` nhận `ok`, `insufficient`, `serve_contact_high`, `serve_not_upward`. Cách quay, giới hạn và tiêu chí quyết định xem [VIDEO_SERVE_SPIKE](VIDEO_SERVE_SPIKE.md).
