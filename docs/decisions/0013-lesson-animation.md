# ADR-0013 — Hướng dẫn bằng hình cho bài Học viện: hình động sơ đồ sân trong app, video thật qua `media[]`

**Trạng thái:** active.
**Ngày:** 06/12/2026.

## Bối cảnh
- Owner (06/12/2026): "thiết kế và làm video hướng dẫn tập pickleball theo các bài hướng dẫn", sau đó: "Bạn tự làm H1 luôn, merge khi CI xanh".
- Chỉ 1/120 bài có video (`PU-001`). Mỗi bài đã có sơ đồ tĩnh (`court-diagrams.js`, `advanced-diagrams.js`).
- Agent không quay được người thật. Video kỹ thuật do máy tạo (người 3D, AI video) dễ sai động tác, nguy hiểm cho người mới.
- Đề bài chi tiết: [LESSON_ANIMATION_BRIEF](../LESSON_ANIMATION_BRIEF.md).

## Quyết định
1. **H1 — hình động sơ đồ sân trong app** (V5.43.0): SVG chuyển động sinh từ dữ liệu bài. Hình động thể hiện vị trí người chơi, đường bóng, điểm nảy và vùng mục tiêu. Mỗi bước có phụ đề lấy từ 3 điểm cần nhớ (`cues`) của bài, bước cuối là phần kiểm tra.
   - Không phải file video: không MP4/GIF, không thư viện animation, không mạng, chạy offline.
   - Mục tiêu lấy **cùng bảng toạ độ** với sơ đồ tĩnh (`PICKLEUP_COURT.geometry`, `PICKLEUP_ADVANCED_COURT.geometry`). Hình động và sơ đồ tĩnh luôn chỉ cùng một chỗ.
   - Test khẳng định luật: giao chéo từ sau baseline và rơi trong ô giao; bóng giao phải nảy trước khi trả (luật hai lần nảy); volley không chạm đất và người đánh đứng ngoài kitchen; dink rơi trong kitchen đối phương.
   - Giao diện ghi: "Sơ đồ minh họa vị trí và đường bóng, không thay hướng dẫn kỹ thuật của HLV." Không vẽ tư thế cơ thể/vợt.
   - Chỉ chạy khi người tập bấm "Xem hình động". Có chế độ giảm chuyển động. Dừng khi rời trang.
2. **Phạm vi V5.43.0: trang Học viện.** Màn đồng hồ Trên sân dùng giáo án cá nhân, định dạng khác bài thư viện ([PROD-04]), nên để PR sau.
3. **H2 — video quay thật:** owner/HLV quay theo kịch bản sinh từ `curriculum.js`, tải YouTube (unlisted), gắn qua trường `media[]` sẵn có bằng CMS. Video do HLV duyệt trước khi gắn.
4. Không dùng video do máy tạo để dạy kỹ thuật.

## Hệ quả
- Cả 120 bài có hướng dẫn bằng hình ngay, thêm khoảng 6,6 KB gzip, chỉ nạp ở trang Học viện.
- Hình động là sơ đồ: không thay video thật hay HLV. Bài 4.0–5.0 vẫn giữ nhãn chưa HLV duyệt ([PROD-08]).

## Bổ sung V5.43.1 — xuất MP4
- Owner muốn video thật để đăng YouTube: xuất mỗi bài thành MP4 sơ đồ sân bằng chính mã hình động (`scripts/render-lesson-videos.cjs`, workflow thủ công `lesson-videos`), kèm kịch bản quay người thật cho H2. Không upload tự động, không secret. Cách dùng: [LESSON_VIDEOS](../LESSON_VIDEOS.md).

## Bổ sung V5.44.0 — màn Trên sân
- Bài tập của giáo án cá nhân có định dạng riêng ([PROD-04]). `fromExercise` trong `lesson-animation-core.js` chuyển bài tập thành đầu vào của `timeline` với phụ đề từ chính bài tập (bố trí, cách tập, lỗi tránh, kiểm tra), không mượn nội dung bài Học viện. Bài tập không nhận ra được thì không có hình động.
- Vị trí bài tập cơ bản lấy từ bảng của sơ đồ tĩnh Trên sân (`practice-diagrams.js` `.geometry`, chiếu tuyến tính sang khung sân của hình động; lưới và vạch kitchen khớp trong 2 đơn vị). Bài tập nâng cao dùng `advanced-diagrams.js` như Học viện.
- Khi mở hình động, sơ đồ tĩnh tạm ẩn; đồng hồ vẽ lại sơ đồ chỉ khi đổi bài tập.
