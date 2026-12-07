# Video bài Học viện (MP4 sơ đồ sân + kịch bản quay thật)

Phần mở rộng của [ADR-0013](decisions/0013-lesson-animation.md), làm từ V5.43.1. Hai sản phẩm cho mỗi bài trong 120 bài:

1. **`PU-xxx.mp4`** — video sơ đồ sân 1280×720, H.264, không âm thanh, ~35–45 giây: thẻ mở đầu (cấp độ, kỹ năng, tiêu đề, mục tiêu, chuẩn bị) → 3 điểm cần nhớ → bước kiểm tra → thẻ kết (câu lưu ý; bài 4.0–5.0 ghi "chưa có HLV người duyệt" theo [PROD-08]). Hình do chính mã hình động của app vẽ (`lesson-animation-ui.js` → `seek`), nên giống hệt nút "Xem hình động".
2. **`shot-lists/PU-xxx.md`** — kịch bản quay người thật (H2): cảnh, góc máy (`top`/`side`/`back` như CMS), nội dung, phụ đề, đạo cụ, cách quay, an toàn.

Video sơ đồ **không** dạy kỹ thuật đánh bóng; video quay thật do HLV duyệt sẽ thay dần.

## Xuất video

**Trên GitHub (khuyên dùng):** Actions → `lesson-videos` → *Run workflow* trên `main`. Ô `ids` để trống = cả 120 bài; hoặc `PU-001,PU-101`. Xong (~15–20 phút cho 120 bài) tải artifact `pickleup-lesson-videos` (giữ 14 ngày). Workflow không dùng secret, không đăng đi đâu.

**Trên máy:** cần Node 24, `npm ci`, Chromium của Playwright và `ffmpeg` có libx264.

```bash
node scripts/render-lesson-videos.cjs --out lesson-videos                 # 120 bài
node scripts/render-lesson-videos.cjs --out lesson-videos --only PU-001   # một bài
# Chromium cài sẵn ở chỗ khác: PICKLEUP_CHROMIUM=/đường/dẫn/chromium node scripts/…
```

Kết quả: `PU-xxx.mp4`, `shot-lists/`, `index.csv` (id, cấp độ, kỹ năng, tiêu đề, tệp, giây), `README.txt`.

## Đăng YouTube và gắn vào bài

1. YouTube Studio → Tải video lên → chế độ **Không công khai (Unlisted)**. Tiêu đề gợi ý: `PickleUp PU-001 — <tiêu đề bài>`; mô tả chép câu lưu ý ở thẻ kết.
2. Lấy ID 11 ký tự trong đường dẫn video.
3. CMS (`/cms/`) → **🎬 Gắn video hàng loạt** (từ V5.47.0): dán mỗi dòng `PU-xxx <link YouTube>`, góc mặc định **Trên cao** (`top`), Xem trước → Gắn vào bài → xuất `curriculum.js` theo quy trình CMS. Gắn lẻ từng bài vẫn làm được ở phần Video của bài.
4. Khi có video quay thật đã được HLV duyệt: thêm video đó (góc `side`/`back`), giữ hoặc gỡ video sơ đồ.

## Giới hạn

- Không có giọng đọc; phụ đề nằm trong hình (không tắt được). Lồng tiếng là việc sau nếu owner cần.
- Thời lượng đọc phụ đề ước tính 13 ký tự/giây, mỗi bước 3–8 giây.
- Chưa kiểm trên điện thoại/YouTube thật; owner xem vài bài trước khi đăng loạt.
