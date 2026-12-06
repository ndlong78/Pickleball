# Brief: hướng dẫn bằng hình động cho 120 bài Học viện (giao cho Codex)

**Trạng thái:** H1 đã làm ở V5.43.0 cho trang Học viện ([ADR-0013](decisions/0013-lesson-animation.md)); hình động ở màn Trên sân (`practice-runner.js`, giáo án cá nhân, [PROD-04]) và H2 còn lại.

Lập ngày 06/12/2026 theo yêu cầu owner: "thiết kế và làm video hướng dẫn tập pickleball theo các bài hướng dẫn", hoặc viết kịch bản để Codex thực hiện. Tài liệu này là **đề bài cho agent thực hiện**. Agent đọc AGENTS.md trước; mọi quy tắc ở đó vẫn áp dụng.

## 0. Hiện trạng (đã kiểm trên `main` 3ef54b2)
- 120 bài trong `curriculum.js` (JSON giữa `/*CONTENT-BEGIN*/` và `/*CONTENT-END*/`) và adapter `advanced-curriculum.js`.
- Mỗi bài có: `skill`, `level`, `week`, `zone`, `setup`, `cues[3]`, `drills[3]` (12/12/15′), `mistakes`, `assessment`, `diagram {skill,label}`, `media[]`.
- **Chỉ 1/120 bài có video** (`PU-001`, YouTube `jDPXRNpaoeI`). Trang Học viện chỉ nhúng `youtube-nocookie.com` sau khi người tập bấm xem ([CONTENT_VERSIONING_CMS](CONTENT_VERSIONING_CMS.md)).
- Sơ đồ tĩnh: `court-diagrams.js` (`PICKLEUP_COURT`, 1.0–4.0, điểm xuất phát + mục tiêu theo `skill`/`week`) và `advanced-diagrams.js` (`PICKLEUP_ADVANCED_COURT`, 4.0–5.0, theo `focus`). Dùng ở `modules/academy-page.js:301` và `practice-runner.js:77`.

## 1. Quyết định thiết kế (đề xuất, owner duyệt qua PR)
Agent **không quay được người thật**, và video kỹ thuật do máy tạo (người 3D, AI video) dễ sai động tác, nguy hiểm cho người mới. Vì vậy chia hai lớp:

| Lớp | Là gì | Ai làm |
|---|---|---|
| **H1 — Hình động sơ đồ sân** (làm trước) | SVG chuyển động trong app: vị trí người tập/bạn tập, đường bóng, vùng mục tiêu, từng bước khớp `cues` và `drills`. Không phải file video. | Codex, theo mục 2–6 |
| **H2 — Video quay thật** (sau) | Clip ngắn người thật làm mẫu, đưa lên YouTube (unlisted), gắn ID vào `media[]` qua CMS sẵn có | Owner/HLV quay theo kịch bản Codex sinh ra (mục 7) |

Lý do chọn H1: chạy offline trên sân, nặng vài KB, không tốn băng thông/chi phí (0 USD, [FLOW-07]), sinh được cho cả 120 bài từ dữ liệu sẵn có, không đổi kiến trúc ([ARCH-01]).

**Giới hạn phải ghi trên giao diện:** "Sơ đồ minh họa vị trí và đường bóng, không thay hướng dẫn kỹ thuật của HLV." Bài 4.0–5.0 giữ nhãn chưa HLV duyệt ([PROD-08]).

## 2. Phạm vi PR H1 (một PR, MINOR theo [PWA-03])
1. `docs/decisions/0013-lesson-animation.md`: ghi quyết định ở mục 1 (H1 trong app, H2 bằng `media[]`; không dùng video máy tạo cho kỹ thuật).
2. `modules/lesson-animation-core.js` (thuần logic, [ARCH-03]): `timeline(lesson) → {steps:[{t0,t1,caption,actors:[{id,role,x,y}],ball:{path:[[x,y]...],bounce:[x,y]|null},target:{x,y,r}|null}], duration}`.
   - Toạ độ trong viewBox **360×260** giống `court-diagrams.js` (nửa trên là đối phương, nửa dưới là người tập). Bài nâng cao dùng toạ độ của `advanced-diagrams.js`.
   - Điểm xuất phát/mục tiêu **lấy từ cùng bảng** với sơ đồ tĩnh (tách bảng `start`/`variants` của `court-diagrams.js` và `config` của `advanced-diagrams.js` ra để dùng chung, không chép số). Hình động và sơ đồ tĩnh của một bài phải chỉ cùng mục tiêu.
   - Mẫu chuyển động theo `skill` (6 mẫu cơ bản) và `focus` (11 mẫu nâng cao), ví dụ:
     - `serve`: người tập đứng sau baseline → bóng bay chéo → nảy trong ô giao chéo → vòng mục tiêu sáng lên;
     - `return`: bóng giao tới, **nảy trước** khi trả → trả sâu → người tập tiến lên kitchen;
     - `dink`: hai người ở vạch kitchen → bóng vòng thấp qua lưới → nảy trong kitchen;
     - `volley`: bóng không nảy, người tập **đứng ngoài kitchen** chặn trước người;
     - `position`: chuỗi di chuyển + hồi vị (mũi tên chân, không có bóng);
     - `strategy`: hai phương án đường bóng, phương án đúng sáng lên.
   - Luật phải đúng: giao chéo, bóng nảy lần lượt ở hai bên trước khi volley (two-bounce rule), không volley trong kitchen. Agent viết test khẳng định các luật này trên timeline (ví dụ: bước volley không có điểm nảy, vị trí người volley không nằm trong vùng kitchen).
   - Bước 1–3 dùng `cues[0..2]` làm phụ đề; bước cuối dùng `assessment.instruction` rút gọn. Phụ đề chèn bằng `textContent` ([SEC-01]).
3. `modules/lesson-animation-ui.js` (DOM): vẽ SVG, nút **Xem hình động / Tạm dừng / Bước trước / Bước sau**, thanh bước, `aria-live` cho phụ đề.
   - `prefers-reduced-motion: reduce` → không chạy tự động, chỉ chuyển bước bằng nút (khung hình cuối của mỗi bước).
   - Không tự chạy khi mở bài; dừng khi rời route (`pickleup:route-change`). Dùng `requestAnimationFrame`, không timer chạy nền.
   - Không phát âm thanh.
4. Gắn vào trang Học viện (lớp 1 cạnh sơ đồ, `modules/academy-page.js`) và màn chạy bài (`practice-runner.js`, cho bài đang tập). Nạp lười qua `modules/page-loader.js`, không nạp ở Home ([ARCH-02]).
5. Không đổi `curriculum.js`, không thêm khóa vào bài (validator của CMS chặn khóa lạ). Không đổi dữ liệu người dùng, `localStorage`, IndexedDB, Supabase.

## 3. Ngoài phạm vi (không làm trong PR này)
- Không tạo/nhúng file MP4/GIF, không gọi dịch vụ tạo video, không thêm thư viện animation (GSAP, Lottie…).
- Không vẽ tư thế vợt/cơ thể chi tiết (đó là việc của video thật H2 và phân tích video [PROD-11]).
- Không sửa nội dung bài, ngưỡng điểm, số phút.

## 4. Kiểm thử bắt buộc ([FLOW-03], [FLOW-04], [CI-05])
- `tests/lesson-animation.test.js` (thêm vào `npm run test:unit`):
  - cả 120 bài sinh được timeline, mọi toạ độ trong viewBox, `duration` > 0, số bước 3–6;
  - mục tiêu của bước cuối trùng mục tiêu của sơ đồ tĩnh cùng bài;
  - luật: serve chéo và nảy trong ô đối diện; return có nảy trước khi đánh; volley không nảy và người đánh ngoài kitchen; dink nảy trong kitchen;
  - phụ đề lấy đúng `cues`; bài thiếu dữ liệu (cue rỗng, skill lạ) trả timeline tĩnh an toàn, không ném lỗi.
- `tests/lesson-animation.spec.cjs` (thêm vào `testMatch` trong `playwright.config.cjs`): mở một bài cơ bản và một bài 4.0–5.0 ở 390/820/1180/1440 px; không tràn ngang; nút điều khiển dùng được bằng bàn phím; reduced-motion không tự chạy; rời route thì dừng; offline (service worker) vẫn xem được.
- Chạy `npm run test:unit`, `npm run test:responsive` (Chromium + WebKit), `npm run check:gates`. Không sửa/nới test cũ ([CI-03]).
- Đo dung lượng gzip trước/sau của các tệp Học viện, ghi vào PR ([PWA-02]). Mục tiêu: thêm < 8 KB gzip.

## 5. Phát hành
- `npm run bump -- minor --summary "Học viện: hình động sơ đồ sân cho 120 bài"`; điền `docs/releases/RELEASE_V5.xx.0.md`; dòng trạng thái ROADMAP; cập nhật [PRODUCT_SPEC](PRODUCT_SPEC.md) phần Học viện; thêm mục vào [DEVICE_QA_CHECKLIST](DEVICE_QA_CHECKLIST.md) (xem hình động trên iPhone/Android, chế độ giảm chuyển động).
- PR theo `.github/pull_request_template.md`; merge khi CI xanh, 0 flaky ([MERGE-01]).

## 6. Tiêu chí xong H1
- Cả 120 bài có nút "Xem hình động" và chạy được offline.
- Test luật chơi pass; sơ đồ tĩnh và hình động chỉ cùng mục tiêu.
- Owner xem ít nhất 6 bài (mỗi kỹ năng một bài) trên điện thoại và đồng ý.

## 7. H2 — kịch bản quay video thật (Codex sinh, người quay)
Codex viết `scripts/video-shot-list.cjs` sinh `docs/video-scripts/<id>.md` cho từng bài từ `curriculum.js` (không gọi mạng, không sửa bài). Mỗi kịch bản 30–60 giây:

| Cảnh | Góc máy (`angle` của `media[]`) | Nội dung | Lời/phụ đề |
|---|---|---|---|
| 1. Bố trí | `top` hoặc `back`, cố định | Sân, vật đánh dấu đặt đúng `zone`, số bóng theo `setup` | `setup` rút gọn |
| 2–4. Ba điểm chính | `side` cho tư thế, `back` cho hướng bóng | Mỗi `cue` một cảnh, làm chậm rồi tốc độ thật | `cues[i]` |
| 5. Lỗi hay gặp | như cảnh 2 | Làm sai rồi làm đúng cho `mistakes[0]` | "Tránh: …" |
| 6. Bài kiểm tra | `back` | Cách đếm 20 lần, ngưỡng `assessment.target` | `assessment.instruction` |

Kèm: danh sách đạo cụ, ghi chú an toàn (khởi động, giày, mặt sân), yêu cầu quay ngang 1080p 60 fps (dùng lại được cho [VIDEO_CALIBRATION](VIDEO_CALIBRATION.md)), không quay mặt người không đồng ý. Sau khi quay: tải lên YouTube unlisted, gắn ID + `angle` + giây bắt đầu/kết thúc vào bài qua CMS ([CMS_GUIDE](CMS_GUIDE.md)), tăng `revision`. Ưu tiên quay 6 bài đầu mỗi kỹ năng ở cấp 1.0–2.0 (người mới cần nhất).

H2 là PR riêng, chỉ thêm script + tài liệu (không bump version). Video do HLV duyệt trước khi gắn vào bài.

## 8. Lời nhắc cho Codex (dán khi giao việc)
> Đọc AGENTS.md và docs/LESSON_ANIMATION_BRIEF.md. Làm phần H1 (mục 2–6) trong một PR từ HEAD mới nhất của `main`. Không làm ngoài phạm vi mục 3. Báo cáo bằng tiếng Việt theo [REPORT-01], kèm số đo gzip trước/sau và ảnh chụp 390 px của một bài cơ bản và một bài nâng cao.
