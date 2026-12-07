# PickleUp — Lịch sử phát hành (CHANGELOG)

Tệp này giữ **nguyên văn** lịch sử trước đây nằm ở đầu `README.md` và `ROADMAP.md` (tách ra ngày 29/11/2026, kế hoạch T5). Các trạng thái ghi trong từng mục là trạng thái **tại thời điểm viết**, không phải trạng thái hiện hành ([DOC-02]). Trạng thái hiện hành: [README](README.md), [ROADMAP](ROADMAP.md), [kế hoạch 12/2026–05/2027](docs/PLAN_2026-12_2027-05.md).

Bản mới nhất đứng đầu. Mỗi bản phát hành thêm một mục ở đầu phần "Các bản phát hành". Release notes chi tiết nằm ở [`docs/releases/`](docs/releases/); từ 29/11/2026 chỉ bản MINOR có tệp riêng, bản PATCH chỉ có mục ở đây ([ADR-0008](docs/decisions/0008-versioning-cadence.md)).

## Các bản phát hành (V5.15 trở đi)

**V5.47.0 — 07/12/2026 (đã phát hành, #112):** CMS: **Gắn video hàng loạt**: dán danh sách `PU-xxx <link YouTube>` (một video mỗi dòng, dán được CSV), xem trước số video sẽ gắn/đã có/dòng lỗi rồi gắn vào nhiều bài một lần; mỗi bài tăng `revision`, không đổi đề. Dùng để gắn 120 video sơ đồ sân. App người tập không đổi. [Release notes](docs/releases/RELEASE_V5.47.0.md).

**V5.46.2 — 06/12/2026 (đã phát hành, #110):** Sửa lỗi V5.46.1: máy đã cài app (có service worker) mở `/cms/` báo "Không kiểm tra được quyền lúc này" vì trang thiếu `PICKLEUP_BUILD`, nên bước kiểm tra với service worker trước khi đăng nhập trả `upgrade_required`. Trang `/cms/` nay khai báo cùng phiên bản (do `npm run bump` đồng bộ và kiểm tra); khi app vừa có bản mới, CMS báo đóng tab khác rồi tải lại. Không đổi backend ([LL-017](docs/LESSONS_LEARNED.md)).

**V5.46.1 — 06/12/2026 (đã phát hành, #109):** Sửa lỗi V5.46.0: trang `/cms/` không bật đăng nhập (`auth-origin.js` chỉ cho phép đường dẫn của app), nên mọi người kể cả quản trị viên đều thấy "Bản này không có tài khoản nên không mở CMS". Thêm `/cms/` và `/cms/index.html` vào danh sách đường dẫn được dùng phiên đăng nhập trên địa chỉ chính; GitHub Pages vẫn khóa. Không đổi backend, quyền admin đã cấp giữ nguyên ([LL-017](docs/LESSONS_LEARNED.md)).

**V5.46.0 — 06/12/2026 (đã phát hành, #108):** CMS chỉ mở cho quản trị viên nội dung (đăng nhập + vai trò admin kiểm ở máy chủ, [ADR-0014](docs/decisions/0014-cms-admin-access.md)): bảng `content_admins` + RPC chỉ đọc `cms_access`; owner cấp quyền bằng SQL Editor; nội dung vẫn chỉ đổi qua PR owner merge. **Owner cần chạy `supabase/manual/staging_upgrade_20261206000100.sql` và tự cấp quyền**, trước đó CMS khóa với mọi người. [Release notes](docs/releases/RELEASE_V5.46.0.md).

**V5.45.0 — 06/12/2026 (đã phát hành, #107):** Nhập lại số đo video từ tệp dữ liệu tài khoản (Dữ liệu → Tài khoản): ô chọn riêng vì kho video xóa hẳn nên số đo đã xóa cũng có thể quay lại; gửi qua `record_video_analysis` giữ `client_event_id`, nhập lại không trùng; không đổi backend. [Release notes](docs/releases/RELEASE_V5.45.0.md).

**V5.44.0 — 06/12/2026 (đã phát hành, #106):** Trên sân: nút "Xem hình động" trong đồng hồ cho bài tập của giáo án cá nhân (cơ bản và 3.0–5.0): vị trí lấy từ sơ đồ tĩnh của bài tập, phụ đề từ chính bài tập ([PROD-04]), Bắt đầu/Tạm dừng không làm mất hình động, không lưu gì. [Release notes](docs/releases/RELEASE_V5.44.0.md).

**V5.43.2 — 06/12/2026 (đã phát hành, #105):** Tệp "Tải toàn bộ dữ liệu tài khoản" mới ghi đúng là nhập lại được (qua Dữ liệu → Tài khoản), thay câu cũ "chưa phải tệp nhập lại được" từ V5.41.0; tệp cũ vẫn nhập được.

**V5.43.1 — 06/12/2026 (đã phát hành, #104):** Xuất video MP4 sơ đồ sân cho 120 bài Học viện (1280×720, ~35–45 giây, tiêu đề + phụ đề tiếng Việt, câu lưu ý; bài 4.0–5.0 ghi chưa có HLV người duyệt) và kịch bản quay người thật cho từng bài: `scripts/render-lesson-videos.cjs`, workflow thủ công `lesson-videos` (không secret, chỉ tạo artifact). Hình do chính mã hình động của app vẽ (thêm `seek`), không đổi hành vi trong app. Hướng dẫn đăng YouTube/gắn CMS: [LESSON_VIDEOS](docs/LESSON_VIDEOS.md). Đổi nhãn bài học "Tuần N" thành "Bài N" (Học viện, Hành trình, Tiến bộ, Kế hoạch tuần, video) để không nhầm với tuần lịch thật; chỉ đổi chữ hiển thị, trường `week`, ID `PU-xxx` và dữ liệu đã lưu giữ nguyên.

**V5.43.0 — 06/12/2026 (đã phát hành, #103):** Học viện: nút "Xem hình động" cho cả 120 bài (H1, [ADR-0013](docs/decisions/0013-lesson-animation.md)) — sơ đồ sân chuyển động từng bước với vị trí người chơi, đường bóng, điểm nảy và vùng mục tiêu (cùng chỗ với sơ đồ tĩnh), phụ đề là 3 điểm cần nhớ. Đúng luật (giao chéo, nảy trước khi trả, volley ngoài kitchen), chạy offline, có chế độ giảm chuyển động. [Release notes](docs/releases/RELEASE_V5.43.0.md)

**V5.42.0 — 06/12/2026 (đã phát hành, #101):** Nhập lại tệp "Tải toàn bộ dữ liệu tài khoản" (B5, [ADR-0012](docs/decisions/0012-account-reimport.md)): Dữ liệu → Tài khoản → chọn tệp, xem trước, xác nhận; chỉ thêm bản ghi tài khoản đang thiếu, không ghi đè, không khôi phục bản ghi đã xóa, nhập lại không tạo bản trùng. Dùng bộ nhập nguyên tử sẵn có, không đổi backend. [Release notes](docs/releases/RELEASE_V5.42.0.md)

**V5.41.4 — 05/12/2026 (đã phát hành, #100):** Múi giờ mặc định cho check-in là Asia/Ho_Chi_Minh (GMT+7): check-in mở ngay sau đăng nhập, không phải xác nhận múi giờ; đổi được trong Dữ liệu. Theo yêu cầu owner ([ADR-0011](docs/decisions/0011-default-timezone-vietnam.md)). Múi giờ đã chọn trước đây giữ nguyên; không còn sao chép múi giờ thiết bị. Bộ nhập dữ liệu cũ điền sẵn Asia/Ho_Chi_Minh.

**V5.41.3 — 05/12/2026 (đã phát hành, #99):** Sửa lỗi ngoại tuyến (B3): đã đăng nhập mà mất mạng quá 1 giờ (token hết hạn) thì trên sân vẫn lưu được; trước đây trang treo ~26 giây rồi đòi đăng nhập lại. Adapter giữ owner mà Supabase còn lưu trên máy khi không refresh được vì mạng, không dùng token, gửi outbox đúng một lần khi có mạng lại; refresh bị từ chối thì đăng xuất như cũ ([ADR-0010](docs/decisions/0010-offline-session-hold.md), LL-016). Kiểm thử ngoại tuyến bằng SDK thật: `tests/offline-session.spec.cjs`.

**V5.41.2 — 05/12/2026 (đã phát hành, #98):** Báo lỗi tại máy (B2): Dữ liệu → Thông tin ứng dụng có thêm "Lỗi gần đây" và nút "Sao chép báo cáo lỗi" (các lỗi JS gần nhất của tab, đã lược email/mã/khóa, không gửi đi đâu). Bộ ghi lỗi `modules/error-log.js` nạp sớm trong shell, lưu tối đa 20 mục trong `sessionStorage` của tab (`pickleup_error_log_v1`), không thuộc sao lưu/đồng bộ/tài khoản. Không ghi lỗi preload bị hủy và lỗi sinh ra khi trang đang rời đi (LL-015).

**V5.41.1 — 05/12/2026 (đã phát hành, #97):** Nâng thư viện đăng nhập/đồng bộ @supabase/supabase-js 2.57.4 → 2.119.2 (B1, [PLAN_NEXT](docs/PLAN_NEXT.md)): build lại `vendor/supabase.js` từ `dist/index.mjs` (bố cục gói mới). Không đổi hành vi. Bundle nạp khi cần Auth tăng 34 KB → 61 KB gzip.

**V5.41.0 — 05/12/2026 (đã phát hành, #95):** Tải toàn bộ dữ liệu tài khoản: nút trong Dữ liệu → Tài khoản đọc mọi dữ liệu tập trên máy chủ (cả số đo video) và lưu thành một tệp JSON trên thiết bị (G6) [Release notes](docs/releases/RELEASE_V5.41.0.md).

**V5.40.2 — 04/12/2026 (đã phát hành, #92):** Hành trình: khách trên địa chỉ chính được gợi ý "Đăng nhập để lưu" trước tiên (kèm nút sang Tài khoản) thay vì bị đưa tới form mục tiêu rồi mới biết không lưu được; sửa câu mô tả cũ "không yêu cầu tài khoản" (G4)

**V5.40.1 — 04/12/2026 (đã phát hành, #91):** Đạt WCAG 2.1 AA trên 9 trang ở 390/820/1180/1440 px theo axe-core: chữ phụ và màu nhấn đậm hơn (≥4,9:1), thanh tiến độ ở Tiến bộ là progressbar có giá trị; thêm test axe vào CI (G4)

**V5.40.0 — 04/12/2026 (đã phát hành, #90):** Biểu đồ xu hướng số đo video đã lưu (chỉ so cùng góc quay và phiên bản phân tích) và công cụ đo đồng thuận ngưỡng với bộ clip có nhãn (G3) [Release notes](docs/releases/RELEASE_V5.40.0.md).

**V5.39.0 — 29/11/2026 (đã phát hành, #87):** G2 của [kế hoạch](docs/PLAN_2026-12_2027-05.md): mục **Thông tin ứng dụng** trong Dữ liệu (phiên bản, bộ nhớ đệm PWA, đã cài hay trong trình duyệt, màn hình, mạng, dung lượng, đã đăng nhập hay chưa; nút sao chép), không chứa email, mã tài khoản hay dữ liệu tập. Kèm [checklist kiểm thử thiết bị thật](docs/DEVICE_QA_CHECKLIST.md). [G1 #86](docs/PLAN_2026-12_2027-05.md) (CHANGELOG, kế hoạch) đã merge trước đó, không đổi phiên bản. [Release notes](docs/releases/RELEASE_V5.39.0.md).

**V5.38.1 — 29/11/2026 (đã phát hành, #85):** sửa lỗi chọn video ngay khi trang vừa mở bị bỏ qua (thấy qua CI `main` sau V5.38.0, [LL-013](docs/LESSONS_LEARNED.md)). Xem [RELEASE_V5.38.1.md](docs/releases/RELEASE_V5.38.1.md).

**V5.38.0 — 29/11/2026 (đã phát hành, #84):** **lưu số đo phân tích video vào tài khoản**. Sau khi phân tích, người đã đăng nhập bấm "Lưu số đo vào tài khoản"; mục "Số đo đã lưu" hiện 20 lần gần nhất và cho xóa từng lần. Chỉ gửi số đo, gợi ý và số khung hình; video, khung hình và landmark không bao giờ rời máy. Chỉ lưu khi có mạng (không outbox); khách và bản không có tài khoản thấy kết quả nhưng không lưu. Xem [RELEASE_V5.38.0.md](docs/releases/RELEASE_V5.38.0.md).

**Backend kho số đo video — 28/11/2026 (đã merge #83, owner đã cài SQL 29/11):** bảng `video_analyses` và 3 RPC riêng (ghi idempotent, đọc, xóa), ngoài log đồng bộ để không làm hỏng PWA cũ ([ADR-0007](docs/decisions/0007-video-analysis-store.md), [ACCOUNT_OPERATIONS §4](docs/ACCOUNT_OPERATIONS.md)).

**V5.37.1 — 28/11/2026 (đã phát hành, #82):** phân tích video **nhanh hơn và phân tích được nhiều clip liên tiếp**: lấy khung bằng cách phát video và tạm dừng khi nhận diện (không còn tua từng khung, vốn rất chậm với video HEVC/1080p60 của điện thoại); thêm nút **chọn video có sẵn từ thư viện máy** (trước đây ô chọn mở thẳng camera trên điện thoại), video vẫn không gửi lên máy chủ; khởi động GPU một lần khi tải bộ phân tích; sửa lỗi clip thứ hai báo "Packet timestamp mismatch". Chẩn đoán tách "nhận diện" và "chờ khung". [Release notes](docs/releases/RELEASE_V5.37.1.md).

**V5.37.0 — 27/11/2026 (đã phát hành, #81):** route mới **Phân tích động tác** (`?page=video`, menu Thêm) theo [ADR-0006](docs/decisions/0006-video-analysis.md). Chọn hoặc quay clip 3–10 giây ở tư thế chuẩn bị; MediaPipe Pose nhận diện khung xương **ngay trên máy**, đưa tối đa hai gợi ý (gối, hông, độ rộng chân, tay cầm vợt) kèm số đo và khung xương. Video không rời thiết bị và không được lưu. Nhận xét là gợi ý tham khảo, ngưỡng ban đầu, **chưa được HLV kiểm chứng**. Bộ phân tích (~21 MB) chỉ tải khi người dùng bấm, và chỉ chạy khi khớp mã băm ghim. Chưa lưu số đo lên tài khoản (PR backend sau). [Release notes](docs/releases/RELEASE_V5.37.0.md).

**V5.36.0 — 21/11/2026 (đã phát hành, #75):** **tự xóa tài khoản** và **sao lưu tự động**. Dữ liệu → Tài khoản → Xóa tài khoản: nhận mã qua email, gõ `XÓA TÀI KHOẢN`, xác nhận; máy chủ chỉ xóa chính tài khoản đang đăng nhập khi vừa xác thực mã trong 10 phút, kèm toàn bộ dữ liệu (cần owner cài [SQL 20261121000100](supabase/manual/staging_upgrade_20261121000100.sql)). Workflow sao lưu hằng ngày `pg_dump` → mã hóa age → artifact GitHub 35 ngày, tắt cho tới khi owner cấu hình. Hướng dẫn giới hạn đăng ký/OTP, cài SQL, sao lưu và khôi phục: [docs/ACCOUNT_OPERATIONS.md](docs/ACCOUNT_OPERATIONS.md). [Release notes](docs/releases/RELEASE_V5.36.0.md).

**V5.35.0 — 19/11/2026 (đã phát hành, #74):** bước D của [kế hoạch cloud](docs/CLOUD_DEFAULT_PLAN.md) — **mở đăng ký** trên host chính sau khi owner bật đăng ký và SMTP riêng trong Supabase. Mục Tài khoản hiện ô "Đăng ký tài khoản mới nếu chưa có", hướng dẫn đăng ký bằng mã email, báo rõ khi email chưa có tài khoản hoặc khi đăng ký bị tắt phía máy chủ, và có mục "Dữ liệu tài khoản và xóa tài khoản" (dữ liệu nào được lưu, ở đâu; chưa có nút tự xóa — gửi yêu cầu cho người quản trị). Không đổi SQL/RLS/IndexedDB. [Release notes](docs/releases/RELEASE_V5.35.0.md).

**V5.34.0 — 19/11/2026 (đã phát hành, #73):** bước B của [kế hoạch cloud](docs/CLOUD_DEFAULT_PLAN.md) — trên host chính, **chưa đăng nhập thì không lưu được**: các nút lưu (mục tiêu, lịch, check-in, điểm Học viện, đánh giá, giáo án, nhật ký tập/trận, điểm tuần, khôi phục sao lưu V5) báo cần đăng nhập; dữ liệu cũ trên máy vẫn xem được và không bị xóa. Trạng thái tạm (đồng hồ, checklist, bài đang xem) chỉ giữ trong trang. Owner đã xác nhận đăng nhập, tự đồng bộ, lưu offline và nhập dữ liệu cũ chạy được trên máy chủ thật trước bước này. [Release notes](docs/releases/RELEASE_V5.34.0.md).

**V5.33.0 — 16/11/2026 (đã phát hành, #72):** bước C của [kế hoạch cloud](docs/CLOUD_DEFAULT_PLAN.md) — trên host chính, người đã đăng nhập có dữ liệu cũ trên máy được **mời nhập vào tài khoản**: nút "Dùng dữ liệu đang có trên máy này" nạp thẳng dữ liệu máy (không cần xuất tệp), sau đó vẫn là xem trước → xác nhận → nhập như bộ nhập sẵn có. Không tự nhập; dữ liệu trên máy không bị xóa. Chưa thử trên project Supabase thật. [Release notes](docs/releases/RELEASE_V5.33.0.md).

**V5.32.0 — 15/11/2026 (đã phát hành, #71):** bước A2 của [kế hoạch cloud](docs/CLOUD_DEFAULT_PLAN.md) — trên host chính, thay đổi của người đã đăng nhập **tự gửi lên máy chủ** sau khi lưu và khi có mạng lại (lùi dần khi lỗi, dừng chờ người dùng khi xung đột); nút Đồng bộ vẫn gửi ngay. Chưa thử trên project Supabase thật. [Release notes](docs/releases/RELEASE_V5.32.0.md).

**V5.31.0 — 15/11/2026 (đã phát hành, #70):** bước A1 của [kế hoạch cloud](docs/CLOUD_DEFAULT_PLAN.md) — trên host chính, người đã đăng nhập **tự dùng dữ liệu tài khoản** cho mục tiêu/check-in, hoạt động và giáo án (không cần URL `?pilot=` hay bấm bật từng nguồn); Settings hiện phần Tài khoản và ba mục đồng bộ. Gửi lên máy chủ vẫn thủ công; dữ liệu cũ trên máy không bị xóa và chưa tự nhập; khách và host không có đăng nhập giữ hành vi cũ. Chưa thử trên project Supabase thật. [Release notes](docs/releases/RELEASE_V5.31.0.md).

**V5.30.0 — 15/11/2026 (đã phát hành, #66):** [PR5b2d2b/c](docs/RESTORE_DESIGN_PR5B2D2.md) — Settings → Cứu hộ cache V6 xem được thao tác **chưa gửi** có trong tệp mà máy không còn (chỉ đọc) và đưa lại **từng mục** Mục tiêu/lịch tập hoặc Check-in vào hàng chờ trên máy, sau khi pull dữ liệu mới và chỉ khi bản ghi máy chủ chưa đổi và máy không có thay đổi mới hơn; không tự gửi, không ghi đè dữ liệu đã tải. Chỉ có tác dụng ở địa chỉ thử nghiệm bật nguồn tài khoản; chưa thử trên Managed staging. [Release notes](docs/releases/RELEASE_V5.30.0.md).

**V5.29.1 — 15/11/2026 (đã phát hành, #63):** owner yêu cầu duyệt 40 bài 4.0–5.0 không qua HLV người. Claude rà toàn bộ và sửa 6 bài (`PU-087/089/094/097/098/109`: luật Erne, nhắc kính bảo hộ, wording); điểm cũ vẫn so sánh được. Đây là **rà soát nội bộ trên văn bản, không phải đánh giá của HLV**, chưa thử trên sân. [Kết quả](docs/CONTENT_REVIEW_4_0_5_0.md) · [Release notes](docs/releases/RELEASE_V5.29.1.md).

**V5.29.0 — 15/11/2026 (đã phát hành, #61):** bổ sung 16 bài 4.0–4.5 và 4.5–5.0 (`PU-105…120`) cho bốn nhóm trọng tâm còn thiếu (third-drop, transition-reset, kitchen-pressure, doubles-coverage); Học viện thành 120 bài, luân phiên HLV nâng cao ở 4.0–5.0 không còn lặp ô trong bốn buổi liên tiếp. Nội dung do Claude soạn, **chưa có HLV duyệt và chưa thử trên sân**. Không đổi dữ liệu/SQL. [Release notes](docs/releases/RELEASE_V5.29.0.md).

**V5.28.0 — 15/11/2026 (đã phát hành, #60):** HLV cá nhân nâng cao, Đánh giá kỹ năng nâng cao và phân tích chiến thuật trên trang Thi đấu mở rộng từ 3.0–4.0 lên **3.0–5.0** (thêm nhóm 4.0–4.5 và 4.5–5.0). Mốc đạt đề xuất 16/11 và 17/12 (trung bình / từng mục), **chưa hiệu chỉnh trên sân**. Có migration 9 cho Supabase staging (chưa áp dụng). [Chi tiết](docs/ADVANCED_LEVELS_V528.md) · [Release notes](docs/releases/RELEASE_V5.28.0.md).

**V5.27.0 — 14/11/2026 (đã phát hành, #59):** C3c — xuất bản 24 bài 4.0–4.5 và 4.5–5.0 (`PU-081…104`) theo yêu cầu owner; Học viện thành 104 bài 1.0–5.0. Nội dung do Claude soạn, **chưa có HLV duyệt và chưa thử trên sân**. [Danh sách và giới hạn](docs/DRAFT_LESSONS_4_0_5_0.md) · [Release notes](docs/releases/RELEASE_V5.27.0.md).

**V5.26.0 — 14/11/2026 (đã phát hành, #58):** bộ lọc cấp độ ở Học viện, Tiến bộ và mục tiêu tuần lấy theo thư viện bài đã xuất bản (tự có `4.0–4.5`, `4.5–5.0` khi có bài); tiêu đề số buổi và dải cấp độ tính theo thư viện. Owner đã áp dụng migration 8 trên Supabase staging ngày 14/11 (`INSTALLED / 20261114000100`). Vẫn 80 bài. [Release notes](docs/releases/RELEASE_V5.26.0.md).

**V5.25.0 — 14/11/2026 (đã phát hành, #57):** C3b — CMS thêm được bài mới (mã kế tiếp, trạng thái Nháp); app chỉ nạp bài **Đang dùng**, bài nháp/chờ duyệt/ngừng dùng không hiện cho người tập. Chưa thêm bài nào. [Hướng dẫn HLV](docs/CMS_GUIDE.md) · [Release notes](docs/releases/RELEASE_V5.25.0.md).

**V5.24.0 — 14/11/2026 (đã phát hành, #56):** C3a — nền cho bài 4.0–5.0: mã bài mở rộng tới `PU-999`/`PU-1000…9999` và hai cấp `4.0–4.5`, `4.5–5.0` được chấp nhận ở mọi chỗ kiểm tra dữ liệu (app và migration 8 additive). [Hướng dẫn](docs/LESSON_DOMAIN_C3.md) · [Release notes](docs/releases/RELEASE_V5.24.0.md).

**V5.23.0 — 14/11/2026 (đã phát hành, #55):** CMS cho phép đổi đề kiểm tra (vùng mục tiêu, hướng dẫn kiểm tra, mục tiêu /20) thành phiên bản đề mới, có cảnh báo và ô xác nhận; CI buộc mỗi lần đổi đề tăng đúng 1 phiên bản; lịch tuần không dùng điểm đề cũ. [Release notes](docs/releases/RELEASE_V5.23.0.md).

**V5.22.0 — 13/11/2026 (đã phát hành, #54):** C1 — mỗi lượt điểm Học viện lưu phiên bản đề (`av` cho khách, `<mã bài>@a<n>` cho tài khoản); xu hướng và gợi ý chỉ so các lượt cùng bài, cùng phiên bản đề; lượt cũ không có `av` được coi là đề 1. [Release notes](docs/releases/RELEASE_V5.22.0.md).

**V5.21.1 — 13/11/2026 (đã phát hành, #53):** nút "Sao lưu và dữ liệu trên thiết bị" thay cho "Chọn nguồn / đồng bộ" (đồng bộ chỉ hiện ở URL vận hành); test CMS không phụ thuộc nội dung đang xuất bản. [Release notes](docs/releases/RELEASE_V5.21.1.md).

**V5.21.0 — 13/11/2026 (đã phát hành):** host chính là Cloudflare Workers `https://pickleup-staging.home-309.workers.dev/` (trang Dữ liệu ở đây ẩn công cụ thử nghiệm trừ khi URL có `?pilot=` hoặc `?maintenance=`). CMS nội dung Học viện tại `cms/` và video YouTube (Không công khai, chỉ tải khi bấm xem). `curriculum.js` là nguồn nội dung duy nhất, CI kiểm tra và khóa trường chấm điểm. [Hướng dẫn HLV](docs/CMS_GUIDE.md) · [Release notes](docs/releases/RELEASE_V5.21.0.md).

**Thiết kế phiên bản giáo án và CMS — 13/11/2026 (giai đoạn A triển khai ở V5.21.0):** [CONTENT_VERSIONING_CMS](docs/CONTENT_VERSIONING_CMS.md) chốt ID bài bất biến, `assessmentVersion` theo từng bài để không trộn điểm đề cũ/mới, trường `av` tùy chọn cho lịch sử khách, mở rộng ID ngoài `PU-080` và thứ tự PR C1–C5 trước khi thêm video hoặc bài 4.0–5.0.

**V5.20.0 — 13/11/2026 (đã merge #49):** bài Học viện theo bố cục 3 tầng: nội dung đứng trước điều khiển; tầng 1 gồm sơ đồ sân, 3 điểm cần nhớ chữ lớn và một nút **Bắt đầu tập** (không lưu/không xác nhận buổi tập); tầng 2 thu gọn gồm luật theo kỹ năng (Kitchen, giao bóng, hai lần nảy, gọi điểm 0-0-2, tự mở cho 1.0–2.5), lỗi thường gặp, chuẩn bị và lộ trình 60 phút. [Release notes](docs/releases/RELEASE_V5.20.0.md).

**V5.19.0 — 13/11/2026 (đã merge #47):** [PR5b2d1](docs/RESTORE_PREVIEW_PR5B2D1.md) đối chiếu tệp cứu hộ với cache hiện tại và danh sách việc cần kiểm trước khôi phục. Chỉ đọc, chưa restore/replay/ghi đè; giữ IDB3/SQL/Auth/signup và dữ liệu khách. Nâng từ 5.18.0 vì #48 đã dùng số này. [Release notes](docs/releases/RELEASE_V5.19.0.md).

**V5.18.0 — 13/11/2026 (đã merge #48):** điều hướng gọn còn 4 tab (Tổng quan · Học viện · Trên sân · Tiến bộ) cộng menu **Thêm** (Hành trình · HLV cá nhân · Thi đấu · Dữ liệu), vẫn đủ 8 route. Trang Dữ liệu trên production chỉ còn sao lưu/cứu hộ khách; panel tài khoản/pilot và Web Vitals chỉ hiện trên staging/localhost (`debug=1` mở riêng chẩn đoán). [Release notes](docs/releases/RELEASE_V5.18.0.md).

**Hiện hành — 12/11/2026:** main `5767079` /5.17.0 sau #45 đã merge/deploy Pages và Cloudflare; backend xanh. UI sau merge có603 pass/1 flaky WebKit820 nên **chưa đạt clean run**. [Bản sửa kiểm thử reload](docs/POSTMERGE_V5_17.md) đợi Settings khởi tạo xong và kiểm lại cache A/B/guest; đang PR, chưa merge. Không thay runtime/build/IndexedDB3/SQL/Auth config hoặc mở signup/pilot. Các mốc thấp hơn là lịch sử.
Cập nhật: **10/11/2026** — main `cc0d944` sau #40/app5.14.1, UI/backend/Pages/Cloudflare sạch cùng SHA; GitHub tự deploy, operator xác nhận lịch tập đề xuất và check-in A→B. [PR6b/V5.15.0](docs/STAGING_ACCOUNT_PR6B.md) đang PR mở thử hoạt động/giáo án với consent riêng và dữ liệu giả; chưa merge/deploy hoặc nghiệm thu các nhóm mới. Importer/pilot dữ liệu thật còn đóng.
**Rà soát sau #41 — 11/11/2026:** main `1f6ecd9` /5.15.0 có UI post-merge557 pass/1 flaky, chưa đạt release sạch dù Pages/backend success. Bản vá5.15.1 chặn Auth ngoài staging/local backend, đóng signup frontend, sửa readiness và khóa dependency CI; đang PR, chưa merge/deploy. [Đánh giá và việc còn lại](docs/REVIEW_SAFETY_2026_11.md).

## Lưu trữ README cũ (V1.1–V5.17)

PWA tiếng Việt cho người mới chơi Pickleball, phát triển theo lộ trình đến trình độ 5.0.

### V5.15.0 — thử các nguồn tài khoản trên staging

[PR6b/V5.15.0](docs/STAGING_ACCOUNT_PR6B.md) thêm nút mở thử trong Dữ liệu và chế độ account-data trên đúng Workers origin/project: mục tiêu/check-in, hoạt động (điểm Học viện, đánh giá, trận đấu, nhật ký) và giáo án/lựa chọn. Mỗi nhóm có consent/read/send riêng; chỉ dữ liệu mới sau chọn nguồn được xếp hàng gửi. Không tự nhập lịch sử khách cũ. URL thường/preview vẫn off, importer luôn false. Build/cache5.15.0; PR chưa merge/deploy.

Baseline main `cc0d944` sau #40, app5.14.1: [UI42834392634](https://github.com/ndlong78/Pickleball/actions/runs/42834392634), [backend42834392650](https://github.com/ndlong78/Pickleball/actions/runs/42834392650), [Pages42834391795](https://github.com/ndlong78/Pickleball/actions/runs/42834391795) và Cloudflare Production đều success cùng SHA; logs UI/backend sạch0 fail/flaky/retry. Operator đã xác nhận domain chính5.14.1, GitHub tự deploy và A→B lịch tập đề xuất/check-in khớp ngày/trạng thái/phút. [Sổ nghiệm thu](docs/STAGING_AUTH_VERIFICATION.md) tách kết quả này khỏi các nhóm mới/expiry/SMTP/physical QA chưa kiểm. CI exact HEAD của PR6b ghi trong mô tả PR sau đọc logs.

- Website: https://pickleup-staging.home-309.workers.dev/ (Cloudflare Workers, tự deploy từ `main` trên GitHub) — chín route,80 bài1.0–4.0; nội dung tới5.0 vẫn là định hướng.
- Guest vẫn dùng được. **Auth đã bật với URL/key công khai sau #36**; ba nguồn chỉ mở trên URL thử đủ điều kiện và phải chọn riêng; importer còn tắt. Login không tự nhập hoặc gửi dữ liệu; chưa mở pilot/signup server.
- Main có giáo án, nhật ký và lựa chọn bài Học viện tài khoản qua nguồn lựa chọn chung, sparse CAS giữ personal plan, manual sync/retry/clear/review và A→B guards.
- Main giữ checklist/bước tập trung tài khoản qua reload. Main cho chủ động pause/save/restore điểm dừng Court, không tự chạy lại; Academy timer vẫn RAM. Bản cứu hộ cache V6 đã chứa state được lưu, chưa restore; guest giữ keys/persistence cũ. Không tự tạo attendance hoặc mirror account vào V5.
- Giữ backup V5/raw rescue và cache exports ngoài browser trước khi xóa/chuyển máy. Cache V6 **chưa round-trip/toàn account**, primitive purge đã merge #44; UI dọn cache đang PR, chưa account deletion/backup vận hành.

Full V6 gồm account OTP/session, dữ liệu tài khoản, offline/manual sync và xử lý conflict, nhập legacy có kiểm soát, backup/restore/privacy và vận hành. Các luồng nghiệp vụ chính đã merge; tiếp theo là khôi phục cache an toàn, purge, importer repair và PR6 staging/backup/Auth recovery/xóa account/QA thực tế. Pilot gates vẫn đóng.

### Cloudflare Workers staging

Đích staging đã chọn: **https://pickleup-staging.home-309.workers.dev/**. Đây là Workers Static Assets; dùng [hướng dẫn Workers](docs/CLOUDFLARE_WORKERS_STAGING.md) thay phần Pages của PR #36. `npm run build:cloudflare` chỉ đóng gói runtime vào `dist`; Wrangler được pin và CI kiểm dry-run/local Workers cùng browser regression trên bản build. PR6a mở mục tiêu/check-in; PR6b/app5.15.0 thêm các nguồn hoạt động/giáo án trong chế độ thử [account-data](docs/STAGING_ACCOUNT_PR6B.md). Operator đã báo luồng OTP/login/kiểm dữ liệu riêng, restore và logout hai tab trên staging; commit deploy thực tế và các ca phiên còn cần đối chiếu theo [sổ nghiệm thu](docs/STAGING_AUTH_VERIFICATION.md). Cấu hình Supabase/SMTP theo [runbook](docs/SUPABASE_STAGING_DEPLOYMENT.md).

### Phiên bản 1.1

- Sáu giáo án mẫu 60 phút với ba bài tập mỗi tuần, đồng hồ, lưu kết quả (giữ tương thích dữ liệu cũ).
- Lộ trình bảy giai đoạn từ 1.0 đến 5.0; số tuần hiển thị là **kế hoạch nội dung**, không phải cam kết đạt cấp độ.
- Tự đánh giá sáu kỹ năng bằng 3 mức (0–2); gợi ý nhóm giáo án 1.0–3.0.
- Sao lưu và khôi phục bằng tệp JSON có kiểm tra định dạng.
- PWA: icon, manifest, offline cache. Dữ liệu lưu cục bộ trên trình duyệt.

### Chạy website

Bật GitHub Pages trong **Settings → Pages → Deploy from a branch → main → /(root)**.

Địa chỉ đã triển khai: https://pickleup-staging.home-309.workers.dev/ (Cloudflare Workers Static Assets, build từ `main`). Bản GitHub Pages cũ tại `https://ndlong78.github.io/Pickleball/` vẫn được build từ `main` nhưng không còn là địa chỉ chính; dữ liệu trình duyệt của hai địa chỉ tách riêng.

Hoặc mở `index.html` để xem giao diện; tính năng service worker/PWA cần nguồn HTTPS hoặc localhost.

### Bảo vệ dữ liệu

Với dữ liệu khách, trước khi xóa dữ liệu trình duyệt hay chuyển điện thoại, chọn **Tải bản sao lưu đầy đủ**. Bản này chưa chứa toàn tài khoản V6 hoặc checklist/focus tài khoản mới. Mở trên thiết bị mới rồi dùng **Khôi phục từ tệp JSON**. Dữ liệu không tự đồng bộ giữa các thiết bị. Không tải tệp sao lưu từ người lạ.

### Lộ trình ban đầu (lịch sử V1.1)

- V1.2: tách cấu trúc dữ liệu `curriculum / drills / assessments`, thêm tiêu chí học xong.
- V2.0: phát triển và kiểm chứng 36 giáo án 1.0–3.0; báo cáo tiến bộ theo kỹ năng.
- V3+: giáo án chiến thuật, nhật ký trận đấu, hỗ trợ HLV và công cụ phân tích.

**Lưu ý:** Điểm tự đánh giá trong ứng dụng không phải DUPR hay chứng nhận trình độ thi đấu.

### Bản thử nghiệm V2.0: Học viện 36 tuần

- Mở mục **Học viện PickleUp V2** để lọc theo cấp độ 1.0–2.0, 2.0–2.5, 2.5–3.0.
- Mỗi giáo án gồm 10 phút khởi động, 3 bài tập (12 + 12 + 15 phút), 6 phút kiểm tra và 5 phút thả lỏng.
- Điểm từng buổi lưu tại `pickleup_academy_v2`, xuất nhập cùng dữ liệu cũ trong bản sao lưu JSON.
- `curriculum.js` là mô-đun dữ liệu sinh 36 giáo án. Các phương án drill hiện là nội dung mẫu có cấu trúc và cần kiểm tra thực địa/biên tập sâu trước khi xem như giáo trình hoàn thiện.
- `sw.js` đưa mô-đun giáo án vào bộ nhớ offline. Để thấy bản mới, tải lại trang khi có mạng.
- Xếp hạng trên website là nhóm trình độ tham khảo, không phải DUPR hay chứng nhận.

### V2.1 beta

Đọc [ROADMAP.md](ROADMAP.md) để xem tiến độ, tiêu chí nghiệm thu và giới hạn triển khai. Giáo án đã bổ sung cách bố trí, vùng mục tiêu, gợi ý kỹ thuật và sơ đồ sân minh họa chung. Bản này cần kiểm thử trên sân và các thiết bị trước khi công bố là chương trình huấn luyện hoàn chỉnh.

### V2.2 beta

Dashboard gồm số buổi đã ghi nhận/36, tỷ lệ đúng trung bình, sáu biểu đồ kỹ năng, kết quả theo tuần và gợi ý kỹ năng ưu tiên. Dữ liệu lưu cục bộ trên trình duyệt. Dashboard không suy ra DUPR; kết quả ghi lại gần nhất cho mỗi bài, chưa là lịch sử nhiều lần tập. Mã nguồn: [dashboard.js](dashboard.js).

### V2.3 beta – Kiểm tra chuyển cấp

Trong mục **Kiểm tra chuyển cấp**, chọn nhóm giáo án và nhập số lần đạt trong 20 lượt cho sáu kỹ năng. Hệ thống lưu lịch sử gần nhất, gợi ý kỹ năng cần bổ sung và kết quả tự đánh giá nội bộ. Ngưỡng 11/14/16 trên 20 chỉ là mốc thử nghiệm, không dùng suy ra rating chính thức. Dữ liệu được bao gồm trong bản sao lưu JSON.

### V2.4 beta – Personal Coach (cá nhân hóa 60 phút)

Mở phần **Giáo án cá nhân hóa 60 phút** trên trang chính.

1. Nhấn **Nạp điểm đã lưu** để dùng dữ liệu V2.3/Học viện, hoặc nhập đủ 6 kết quả thủ công (0–20).
2. Chọn nhóm giáo án 1.0–2.0, 2.0–2.5 hoặc 2.5–3.0; nhấn **Tạo giáo án 60 phút**.
3. Hệ thống sắp xếp ba kỹ năng cần ưu tiên và chọn một bài cụ thể cho mỗi kỹ năng trong tổng thư viện 24 bài. Giáo án 10 + 12 + 12 + 15 + 6 + 5 = 60 phút.
4. Sau khi tập, nhập kết quả 20 lần kiểm tra của kỹ năng ưu tiên số một; nhấn **Lưu kết quả buổi tập**.
5. Lần sau hệ thống sử dụng điểm mới để gợi ý ba ưu tiên khác nếu cần, và luân phiên bài tập.

**Giới hạn:** Các điểm có thể là tự đo, chưa đồng nhất mức độ khó; việc chọn bài là bộ quy tắc offline chứ chưa phải AI. Kế hoạch lưu cục bộ tại `pickleup_plans_v24`, được xuất/nhập trong bản sao lưu JSON tương thích phiên bản trước. Người dùng cần nhập điểm từ cuộc hội thoại ChatGPT theo cách thủ công vì website không kết nối dữ liệu trò chuyện.

**Mã nguồn:** [personalized-core.js](personalized-core.js) (quy tắc + 24 drill), [personalized-ui.js](personalized-ui.js) (giao diện), [tests/personalized-core.test.js](tests/personalized-core.test.js) (kiểm thử).

**Kiểm thử tại máy tính** (yêu cầu Node.js): `node --test tests/personalized-core.test.js`.

**Roadmap:** [ROADMAP.md](ROADMAP.md).

### V2.5 beta – Chế độ tập luyện trên sân

- Trong **Giáo án cá nhân hóa 60 phút**, nhập đủ sáu điểm rồi tạo giáo án (hoặc chọn kế hoạch đã lưu).
- Chọn **Vào chế độ tập trên sân**. Một kế hoạch có sáu phần: khởi động 10 phút, ba drill 12/12/15 phút, kiểm tra 6 phút, thả lỏng 5 phút.
- Trong phần đang tập, xem hướng dẫn, lưu ý kỹ thuật và sơ đồ vector của bài; dùng **Bắt đầu**, **Tạm dừng**, **Phần tiếp theo**, **Phần trước** hoặc **Đặt lại**.
- Khi hết giờ của một phần, đồng hồ dừng. Hãy nhấn **Phần tiếp theo** khi bạn sẵn sàng, không tự chuyển trong khi chưa hoàn thành hoạt động thực tế.
- Kết thúc phần kiểm tra hoặc buổi tập, nhấn **Nhập kết quả sau tập** để chuyển tới ô ghi kết quả trong Personal Coach V2.4.
- Trạng thái thời gian tạm thời lưu tại `pickleup_practice_state_v25` cho giáo án đang chọn, có thể khôi phục sau tải lại trang. Đồng hồ dùng thời gian thực khi ứng dụng bị đưa xuống nền; âm báo và hoạt động khi khóa màn hình tùy thuộc trình duyệt, **chưa được bảo đảm**.
- Sơ đồ sân là hình minh họa cho 24 drill, không phải hình đo kích thước chuẩn và không thay thế kiểm tra quy tắc đánh bóng.
- Mã nguồn: `practice-clock.js`, `practice-runner.js`, `practice-diagrams.js`; test tại `tests/practice-clock.test.js`.

#### Kiểm thử lập trình

Chạy `node --test tests/personalized-core.test.js tests/practice-clock.test.js` trên máy có Node.js. Cần kiểm thử thủ công PWA trên điện thoại thực tế trước khi dùng rộng rãi.

### V2.6 beta – Lịch sử nhiều lần tập và giao diện di động

- Trong **Chế độ tập luyện trên sân**, mở từng bài tập 1–3, thực hiện 20 lượt rồi nhập số lượt thành công (0–20) và ghi chú ngắn, chọn **Lưu một lần tập**. Có thể lưu nhiều lần cho cùng drill.
- Mở mục **Lịch sử luyện tập nhiều lần**, chọn kỹ năng và bài để xem từng lượt cùng biểu đồ. Hệ thống **chỉ so sánh cùng mã drill, nhóm cấp độ và loại kiểm tra**; một kết quả đơn lẻ không được coi là cải thiện.
- Khi **lưu kết quả kiểm tra cuối buổi lần đầu** ở Personal Coach, nhật ký ghi một kết quả `assessment`. Việc sửa lại điểm không tạo thêm lượt giả.
- Trên điện thoại, nút điều khiển lớn hơn, form hỗ trợ nhập số và đồng hồ được bám trong khu vực tập. Tùy chọn **Giữ màn hình sáng** dùng Screen Wake Lock nếu trình duyệt cho phép; không đảm bảo khi khóa màn hình/chuyển app.
- Dữ liệu nằm trong `localStorage` ở khóa `pickleup_training_log_v26`, giữ tối đa 1.000 lượt gần đây; dữ liệu lịch sử cũ vẫn nguyên và hoạt động song song. Bản sao lưu JSON gồm mảng `trainingLog`, dữ liệu cũ vẫn phục hồi bình thường.
- Dùng `training-log-core.js` và `training-history-ui.js`. Kiểm thử qua `node --test tests/training-log.test.js`.

**Đánh giá:** Các số lượt thành công là kết quả luyện tập cá nhân. Ngay cả khi cùng mã drill, các điều kiện thực tế và độ khó có thể thay đổi nên biểu đồ không phải rating thi đấu.

**Trạng thái:** V2.6 beta đã có mã nguồn nhưng chưa kiểm thử trực tiếp trên iPhone/Android thật. Đọc [ROADMAP.md](ROADMAP.md) để biết tiêu chí phát hành.

### Bản vá giao diện V2.6.1 – iPhone & iPad

PickleUp đã bổ sung `responsive.css` (nạp sau các style cũ) và `mobile-ui.js` để hỗ trợ:
- iPhone: thiết kế một cột, nút chạm ≥44px, ô nhập không tự zoom, thanh điều hướng dưới có khoảng tránh Home Indicator.
- iPad dọc: khu vực huấn luyện và đồng hồ chuyển bố cục một cột thoáng hơn.
- iPad ngang: điều hướng nhanh phía trên, đồng hồ và hướng dẫn hiển thị hai cột khi đủ chỗ.
- Biểu đồ/nhật ký dài được cuộn trong khung, không kéo tràn trang.
- PWA: cache phiên bản mới cho CSS và JavaScript.

**Cách kiểm tra bản mới**: kết nối mạng, tải lại trang PickleUp. Với bản đã thêm vào màn hình chính, đóng rồi mở lại ứng dụng và tải lại khi có mạng. Trước khi xóa dữ liệu trình duyệt hoặc PWA, hãy xuất tệp sao lưu kết quả.

**Kiểm thử**: đã thêm cấu hình Playwright Chromium/WebKit và workflow GitHub Actions chạy trên năm kích thước iPhone/iPad. Đây là mô phỏng trình duyệt, không thay thế nghiệm thu trên thiết bị Apple. Xem [RESPONSIVE_QA.md](RESPONSIVE_QA.md) để thực hiện checklist thực tế.

**Lưu ý**: V2.6.1 sửa bố cục và thao tác, không thay đổi các khóa dữ liệu luyện tập từ V2.4 đến V2.6.

### Điều hướng cố định trên tất cả thiết bị (V2.6.2, cập nhật V5.18.0)

**Từ V5.18.0:** thanh trên và dock dưới cùng dùng 4 tab **🏠 Tổng quan · 📚 Học viện · ⏱ Trên sân · 📈 Tiến bộ** và nút **☰ Thêm** (Hành trình · HLV cá nhân · Thi đấu · Dữ liệu). Phần dưới là lịch sử V2.6.2.

Thanh menu bốn mục **🎯 HLV cá nhân · ⏱ Trên sân · 📈 Tiến bộ · 📚 Giáo án** luôn hiển thị ở **cạnh dưới cửa sổ** khi cuộn trang, trên **PC, iPad ngang/dọc và iPhone**.
- PC: menu gọn, nằm giữa phía dưới; không còn một menu bốn mục khác trùng lặp ở phía trên.
- iPad/iPhone: menu trải toàn chiều rộng, chừa khoảng `safe-area` cho Home Indicator.
- Truy cập từng mục bằng nút; phần đang đọc được đánh dấu khi cuộn.
- Nội dung cuối trang có khoảng trống để menu không che nút/lịch sử.
- Dùng `responsive.css` và `mobile-ui.js`, PWA cache đổi sang `pickleup-shell-v2-6-universal-menu`.

Kiểm tra: `npm run test:responsive` thực hiện smoke test cho iPhone/iPad và thêm PC 1440px; kiểm tra menu luôn cố định, điều hướng tới cả bốn mục và thao tác lưu kết quả. Đây là kiểm thử trình duyệt mô phỏng, chưa thay cho thử trực tiếp trên thiết bị của người dùng.

### V3.0 beta – Học viện chiến thuật 3.0–4.0

Trong mục **📚 Giáo án** ở menu cố định, chọn cấp độ **3.0–3.5** hoặc **3.5–4.0** và chọn tuần 37–80. Giáo án 60 phút gồm khởi động 10, ba bài tập 12/12/15, kiểm tra 6, thả lỏng 5 phút.

Thư viện V3 gồm **44 bài nâng cao** và giữ nguyên 36 bài V2 (tổng 80). Nội dung chuyên sâu tập trung vào third-shot drop, drop/drive, reset, transition zone, phản công ở kitchen, quyết định chiến thuật và phối hợp đánh đôi. Sơ đồ là **minh họa tình huống**, không phải bản vẽ điểm rơi chính xác.

Ngay sau Học viện là:
- **Kiểm tra kỹ năng nâng cao**: sáu mục (third shot, reset, di chuyển, counter, đánh đôi, ra quyết định), mỗi mục nhập số lần đạt 0–20. Các ngưỡng là nội bộ, **không chứng nhận 3.5, 4.0 hoặc DUPR**.
- **Nhật ký trận đấu**: nhập tỷ số một trận đánh đơn/đôi, trọng tâm cần cải thiện và ghi chú ngắn; không cần tên đối thủ.
- **Dashboard tiến bộ**: lọc theo từng cấp độ; thống kê tiến độ trên tổng 80 giáo án hoặc riêng nhóm đã chọn.

Dữ liệu mới lưu tại `pickleup_advanced_checks_v3` và `pickleup_match_journal_v3`. Bản **Tải bản sao lưu đầy đủ** gồm dữ liệu V2 và V3, file khôi phục cũ vẫn được chấp nhận. Dữ liệu không tự đồng bộ các thiết bị.

**Giới hạn beta**: Học viện có 3.0–4.0, nhưng Personal Coach tự tạo giáo án và đồng hồ riêng vẫn chỉ hỗ trợ 1.0–3.0. Các bài cần huấn luyện viên rà soát trước khi công bố chính thức.

Kiểm thử nội dung: `npm run test:unit` (gồm `tests/advanced-curriculum.test.js`), kiểm tra giao diện `npm run test:responsive`. Tài liệu chính: [ROADMAP.md](ROADMAP.md).

### V3.1 beta – Personal Coach nâng cao 3.0–4.0

1. Trong **🎯 HLV cá nhân**, chọn đường dẫn **HLV nâng cao 3.0–4.0**.
2. Làm bài **Kiểm tra nâng cao** để ghi sáu điểm (third-shot, reset, di chuyển, counter volley, phối hợp đánh đôi, quyết định chiến thuật), hoặc nhập trực tiếp số lần đúng 0–20 cho mỗi kỹ năng.
3. Chọn **3.0–3.5** hay **3.5–4.0**, rồi nhấn **Tạo buổi tập 60 phút**.
4. Hệ thống chọn ba kỹ năng điểm thấp nhất; lấy bài từ 44 giáo án nâng cao, luân phiên để tránh lặp, phân bổ 10 + 12 + 12 + 15 + 6 + 5 phút.
5. Nhấn **Vào chế độ tập trên sân** để dùng đồng hồ sáu phần và xem sơ đồ kỹ thuật. Có thể ghi nhiều lượt thử 20 lần sau từng drill.
6. Sau kiểm tra cuối buổi, nhập kết quả và lưu; lần tạo bài tiếp theo sẽ ưu tiên dữ liệu kiểm tra cập nhật nếu mới hơn dữ liệu kiểm tra V3.0.
7. Chọn lại giáo án từ nhật ký V3.1 để tiếp tục. Trang nhớ lựa chọn cơ bản/nâng cao đã dùng lần gần nhất.

**Dữ liệu và riêng tư:** Giáo án lưu tại `pickleup_advanced_plans_v31`, lựa chọn đang sử dụng tại `pickleup_selected_plan_v31`, không yêu cầu đăng nhập hoặc chuyển dữ liệu lên máy chủ. Bản sao lưu JSON bao gồm kế hoạch mới; lịch sử V2 vẫn giữ nguyên. Nhật ký 20 lần thử nhận mã nâng cao `ADV-PU-037`…`ADV-PU-080`.

**Giới hạn:** Hiện là công cụ cá nhân hóa dựa trên quy tắc, không phải mô hình AI huấn luyện thực tế. Số lượt thành công chỉ có thể so sánh khi cùng độ khó và điều kiện. Nhóm 3.0–4.0 không phải rating DUPR.

**Kiểm thử:** `npm run test:unit` bao gồm `tests/advanced-coach.test.js`, `npm run test:responsive` kiểm tra tạo giáo án nâng cao, đồng hồ và lưu kết quả trên các kích thước màn hình. Xem [ROADMAP.md](ROADMAP.md) để biết danh sách việc chưa nghiệm thu.

### V3.2 beta – Báo cáo chiến thuật liên kết nhật ký trận và huấn luyện

- Mở mục **Phân tích chiến thuật V3.2** bằng liên kết trong **HLV nâng cao** hoặc **Nhật ký thi đấu**.
- Phần **Trọng tâm sau trận** tổng hợp **tối đa 10 trận gần nhất**, đếm số lần người chơi tự ghi nhận kỹ năng cần luyện. Đây là dữ liệu định tính, không phải điểm kiểm tra.
- Phần **Tiến bộ cùng bài tập** chọn cấp độ 3.0–3.5 hoặc 3.5–4.0, chỉ so sánh những lần tập có cùng mã bài, cùng cấp độ và cùng loại kiểm tra. Cần ít nhất hai lần đo mới tính chênh lệch.
- Chọn **Đưa trọng tâm này vào HLV nâng cao** để chủ động ưu tiên kỹ năng được ghi nhận nhiều sau trận. Có thể chỉnh hoặc bỏ lựa chọn trong ô **Ưu tiên theo nhật ký trận đấu**. Không tự đổi sáu điểm kỹ năng gốc.
- Thuật toán chỉ chọn một kỹ năng ưu tiên khi người tập yêu cầu; hai bài còn lại lấy từ các kỹ năng có điểm kiểm tra thấp nhất. Nếu bỏ chọn, HLV hoạt động như V3.1.
- Mọi dữ liệu vẫn ở trình duyệt, sử dụng các khóa V3/V3.1 hiện có: `pickleup_match_journal_v3`, `pickleup_training_log_v26`, `pickleup_advanced_plans_v31`. Lựa chọn `matchFocus` là trường tùy chọn trong kế hoạch V3.1, tương thích kế hoạch đã lưu.
- PWA cache V3.2 thêm `tactical-insights-core.js`, `tactical-insights-ui.js`, `tactical-insights.css`.

**Kiểm thử:** `npm run test:unit` gồm `tests/tactical-insights.test.js`; `npm run test:responsive` gồm kiểm tra giao diện Chromium/WebKit kích thước iPhone, iPad, PC. Các bài kiểm thử tự động chưa thay thế nghiệm thu thực tế trên sân.

**Giới hạn:** Số lần nhắc tới một kỹ năng sau trận phụ thuộc cảm nhận người chơi, không chứng minh nguyên nhân thắng/thua. Biểu đồ cùng bài vẫn có sai khác người cấp bóng, mặt sân, mệt mỏi. Đây không phải rating DUPR hoặc AI phân tích video.

### V3.3 beta – Đánh giá điều kiện tập và phối hợp đánh đôi

**Mục tiêu:** So sánh kết quả bài tập một cách thận trọng bằng cách ghi thêm điều kiện thực hiện. Dữ liệu cũ không bị xóa hoặc sửa.

1. Trong **⏱ Trên sân**, chọn từng phần bài tập; sau 20 lượt kiểm tra, nhập số lần đúng và chọn đầy đủ **Cách cấp bóng** (bạn tập / máy bắn / pha bóng), **Tốc độ** (chậm / vừa / gần thi đấu), **Vùng mục tiêu** (rộng / tiêu chuẩn / hẹp). Kết quả mới sẽ lưu vào khóa cũ `pickleup_training_log_v26` cùng trường `conditions` tùy chọn.
2. Mở **Tiến bộ trong điều kiện tương đương**. Chọn nhóm trình độ, xem số lượt đủ điều kiện và kết quả của nhóm gồm cùng mã bài, cấp độ, loại kiểm tra và cả ba thông tin điều kiện. Mỗi nhóm cần ít nhất hai lần đo.
3. Trong **Nhật ký thi đấu**, nếu đánh đôi, có thể chọn một tình huống phối hợp cần cải thiện: bỏ khoảng giữa, giao tiếp, di chuyển lên kitchen, xử lý cú thứ ba, hoặc không có vấn đề cụ thể. V3.3 tổng hợp tối đa 20 trận đánh đôi gần nhất đã ghi phân loại.
4. Các lượt tập và trận cũ không có trường mới **vẫn hợp lệ**. Hệ thống chỉ phân tách chúng ra thành dữ liệu chưa ghi đủ điều kiện, không tự suy diễn rằng chúng tương đương.
5. Bản sao lưu/khôi phục JSON sử dụng các khóa cũ và chấp nhận trường bổ sung; dữ liệu lưu trong trình duyệt, không tự đồng bộ đa thiết bị.

**Hạn chế khoa học:** Ngay cả khi cách cấp bóng, tốc độ và vùng mục tiêu trùng nhau, sự khác nhau về đối tác, vị trí sân, mệt mỏi và việc đếm lượt cũng có thể ảnh hưởng kết quả. Chênh lệch 0–20 không chứng minh quan hệ nguyên nhân hoặc thay thế xếp hạng DUPR.

**Mã nguồn V3.3:** `practice-conditions.js`, `training-evaluation-core.js`, `training-evaluation-ui.js`, `training-evaluation.css`. Kiểm thử `npm run test:unit` và `npm run test:responsive`, gồm `tests/training-evaluation.test.js`, `tests/evaluation-responsive.spec.cjs`. Cần nghiệm thu thêm trên thiết bị iOS thực tế.

### V3.4 – Website chia thành 7 trang chức năng

**Giao diện mới** dùng thanh điều hướng đầy đủ bảy trang và giữ thanh menu dưới bốn mục trên mọi thiết bị. Các trang riêng được định tuyến tĩnh bằng `?page=` (không cần backend):

| Trang | URL | Chức năng |
|---|---|---|
| Tổng quan | `?page=home` | Giới thiệu, buổi mẫu, liên kết nhanh |
| HLV cá nhân | `?page=coach` | Tự đánh giá + hai HLV cơ bản/nâng cao |
| Trên sân | `?page=court` | Timer, hướng dẫn drill, 20 lượt và sơ đồ |
| Học viện | `?page=academy` | 80 buổi tập và roadmap |
| Tiến bộ | `?page=progress` | Dashboard, lịch sử, báo cáo điều kiện, chuyển cấp |
| Thi đấu | `?page=matches` | Ghi trận đơn/đôi và phân tích chiến thuật |
| Dữ liệu | `?page=settings` | Sao lưu/khôi phục, xóa riêng điểm sáu tuần mẫu |

Ví dụ: `https://pickleup-staging.home-309.workers.dev/?page=coach`. Chuyển trang giữ nguyên trạng thái JavaScript và `localStorage`, đồng hồ đã chạy không bị tự đặt lại; nút Back/Forward hoạt động. Các URL hash cũ như `/#academy` vẫn được nhận diện.

**Refactor mã nguồn:** `index.html` chuyển những đoạn JS nhúng sang `modules/weekly-practice.js`, `modules/assessments-and-backup.js`, `modules/academy-page.js`, `modules/pwa-client.js`; router và cấu hình trang ở `modules/page-router.js` / `modules/page-catalog.js`, kiểu trình bày ở `modules/page-layout.css`. Không sao chép mã nguồn thành nhiều file HTML.

**Kiểm thử:** `npm run test:unit` gồm `tests/page-catalog.test.js` và `tests/page-router.test.js`; `npm run test:responsive` chạy Playwright 7 trang trên nhiều khung nhìn. Chưa xác nhận thiết bị vật lý iPhone/iPad và toàn bộ pipeline CI đã đạt.

Chi tiết cấu trúc và giới hạn: [ARCHITECTURE.md](ARCHITECTURE.md).

### V3.5 Beta – Tối ưu tốc độ từng trang

Từ V3.5, PickleUp **chỉ tải mã JavaScript của trang bạn đang mở**. Trang Tổng quan sử dụng một module bài tập mẫu; những module của Học viện, HLV nâng cao, Tiến bộ và Thi đấu chỉ được tải ở lần truy cập đầu tiên. Các module chung được tái sử dụng khi chuyển trang, không đặt lại đồng hồ.

Các tối ưu đi kèm: stylesheet báo cáo chuyên sâu được tải theo trang; font web không chặn CSS chính; PWA precache **14 tài nguyên lõi** và cache module trang sau khi đã mở. Bạn có thể kiểm tra các số đo trên chính thiết bị tại **Dữ liệu → Tốc độ tải từng trang**.

**Quan trọng với chế độ offline:** Hãy mở trang cần sử dụng ít nhất một lần khi có Internet để module được lưu vào cache. Không xóa dữ liệu Safari/PWA; các điểm tập và lịch sử cũ giữ nguyên.

Kiểm thử: `npm run test:unit` gồm `page-loader.test.js`, `npm run test:responsive` gồm `page-performance.spec.cjs`. Các kiểm tra browser/thiết bị thật và kết quả tốc độ cần được đo riêng trước khi phát hành ổn định. Chi tiết: [PERFORMANCE.md](PERFORMANCE.md).

### V3.6 Beta – Web Vitals & cập nhật tài nguyên an toàn

Tại trang **Dữ liệu → Tốc độ tải từng trang**, PickleUp đo FCP/LCP/CLS khi trình duyệt cho phép; hiển thị độ trễ tương tác **ước tính**, không phải điểm INP chính thức, và thời gian chuyển giữa các trang SPA. Mọi dữ liệu đo chỉ tồn tại trên thiết bị, không gửi ra ngoài.

Phiên bản **3.6.0** sử dụng URL asset có số phiên bản (`?v=3.6.0`) để giảm tình trạng script cũ trong cache PWA. Người dùng chỉ cần tải lại khi có mạng; không xóa dữ liệu Safari/PWA. Các trang chưa mở online vẫn có thể thiếu module offline.

Bộ kiểm thử mới: `npm run test:unit` gồm `tests/web-vitals.test.js`; giao diện đo route được kiểm tra trong `tests/page-performance.spec.cjs`. Xem [PERFORMANCE.md](PERFORMANCE.md) và [ROADMAP.md](ROADMAP.md) để biết giới hạn đã xác minh và bước đo thiết bị thật.

Ở V3.6, stylesheet nâng cao (`advanced.css`) cũng được tải theo trang; màn hình Tổng quan không tải stylesheet này. Chỉ số FCP/LCP không được gán cho mỗi lần chuyển route, mà hiển thị riêng với thời gian chuyển trang nội bộ.

### V3.7 Beta – Giao diện tải theo trang

Từ V3.7, trang mở đầu đã giảm khoảng 42% số ký tự HTML nguồn (47,3 nghìn → 27,3 nghìn) vì giao diện của HLV, sân, học viện, tiến bộ, thi đấu và báo cáo được đặt ở `pages/*.html`.

- Thanh menu dưới và bảy URL `?page=` vẫn dùng như cũ.
- Lần đầu mở một trang chuyên môn, ứng dụng tải mảnh HTML của trang đó trước khi khởi tạo module JavaScript. Chuyển đi rồi quay lại sẽ dùng lại DOM, giữ giá trị trường nhập và trạng thái đồng hồ.
- Nếu cần dùng offline ở sân, hãy mở **Trên sân** khi có Internet để cache cả HTML và mã chương trình.
- V3.7 không đổi bất kỳ khóa `localStorage` nào; không cần xóa dữ liệu, cài lại PWA hay nhập điểm lại.

Kiểm thử mới: `tests/page-fragments.test.js` và `tests/page-fragments.spec.cjs`. Xem [PERFORMANCE.md](PERFORMANCE.md) để biết kết quả kiểm tra cấu trúc, giới hạn và kế hoạch đo tốc độ trên iPhone/iPad thực tế.

### PickleUp V3.8 Beta

V3.8 bổ sung benchmark bốn profile trình duyệt (iPhone/iPad/PC giả lập), tối ưu DOM Học viện và Dashboard, cùng kiểm thử nâng cấp PWA từ các cache cũ. Kết quả benchmark sẽ được lưu thành JSON trong GitHub Actions nếu workflow chạy thành công. Đây không phải phép đo thiết bị vật lý; cần nghiệm thu riêng trên iOS Safari.

Tải lại PickleUp khi có Internet để nhận tài nguyên phiên bản 3.8.0. Dữ liệu luyện tập vẫn được lưu tại trình duyệt như trước, không cần xóa cache bằng tay hoặc gỡ ứng dụng.

### V3.9 Beta – CI và PWA ổn định

Kiểm tra GitHub Actions V3.8 cho thấy 54/55 unit tests đạt, một test chờ hai khung hình quá cứng nên bị thất bại trong CI. V3.9 sửa test theo trạng thái thực tế và điều chỉnh service worker để không tự ghi đè asset có phiên bản khi đã cache. Mã tài nguyên chuyển sang 3.9.0, điểm tập, lịch sử và dữ liệu trên thiết bị vẫn giữ nguyên. Xem [GitHub Actions](https://github.com/ndlong78/Pickleball/actions) để kiểm tra kết quả chạy; kiểm thử trên iPhone/iPad vật lý vẫn cần nghiệm thu.

### PickleUp V3.9.0 Stable

Bản phát hành chính thức đánh dấu bằng version `3.9.0`. [Xem ghi chú phát hành](docs/releases/RELEASE_V3.9.0.md), [CI](https://github.com/ndlong78/Pickleball/actions) và [website](https://ndlong78.github.io/Pickleball/). Dữ liệu luyện tập trên trình duyệt không thay đổi; các trang cần dùng offline phải được mở một lần khi có mạng.

### Node.js 24 (CI và phát triển)

PickleUp sử dụng Node.js 24 cho bộ kiểm thử và công cụ phát triển. Workflow `.github/workflows/responsive.yml` dùng `actions/checkout@v5`, `actions/setup-node@v5` và `actions/upload-artifact@v6` (runtime Node 24) thay cho các action nền Node 20 cũ. Thêm kiểm tra phiên bản Node 24 trực tiếp trên CI. `package.json` quy định `engines.node` là `>=24 <25` và `.nvmrc` chứa `24`. Khi phát triển cục bộ có thể chạy `nvm use`, `npm install`, `npm run test:unit` và `npm run test:responsive`.

Việc nâng Node ở CI **không thay đổi JavaScript chạy trực tiếp trên trình duyệt** hoặc dữ liệu PWA. Chỉ xem nâng cấp thành công sau khi CI của commit mới đạt.

### V4.0 Beta – Trải nghiệm học tập có tính liên tục

- Học viện ghi nhớ bài học được chọn gần nhất bằng `pickleup_academy_last_lesson_v4` (localStorage), tự khôi phục khi quay lại hoặc tải lại trang.
- Thanh tiến độ hiển thị số giáo án đã có kết quả hợp lệ (điểm 0–20) trên tổng 80 bài; không tự nhận là đã thành thạo hoặc đã hoàn thành kỹ thuật.
- Nút **Tiếp tục bài gần nhất** và **Bài chưa hoàn thành tiếp theo** dùng dữ liệu Học viện hiện có, không làm mất hoặc di chuyển dữ liệu điểm cũ.
- Giao diện responsive có nút mục tiêu chạm ít nhất 44px; Playwright có test trải nghiệm Học viện ở 390/820/1440px.
- PWA shell và asset lên `4.0.0-beta.1`, tách cache khỏi V3.9 Stable.
- Trạng thái: Beta; cần kiểm tra CI trên commit mới và nghiệm thu iPhone/iPad thật trước khi gọi Stable.

### V4.5 Stable — Tiến bộ theo kỹ năng

Ở trang **Tiến bộ → Tiến bộ theo từng kỹ năng**, chọn cấp độ, kỹ năng và **giáo án** để xem tối đa 12 lần kiểm tra gần nhất của chính giáo án đó. Số lượt tổng hợp phản ánh kỹ năng trong cấp độ đang chọn, nhưng trung bình, biểu đồ và biến động chỉ tính theo bài đã chọn; biến động dùng tối đa 6 lượt gần nhất cùng bài. Không xem biến động điểm như DUPR hay xác nhận lên cấp. Dữ liệu V4.4 và trước đó tiếp tục được đọc ở localStorage và có thể sao lưu từ mục Dữ liệu.

### V4.6.0 — Mục tiêu tuần và nhịp tập 8 tuần

Trang **Tiến bộ → Mục tiêu và nhịp tập 8 tuần** cho phép đặt 1–5 ngày/tuần và chọn cấp độ để được gợi ý giáo án. Mỗi ngày có ít nhất một kết quả Học viện hoặc nhật ký bài tập hợp lệ được tính một lần, kể cả lưu nhiều lượt trong cùng ngày. Biểu đồ 8 tuần dùng lịch Thứ Hai–Chủ nhật theo ngày địa phương; không kết luận người chơi đã hoàn thành buổi tập 60 phút. Lịch sử Học viện V4.4 có ưu tiên hơn một điểm latest cũ để không đếm trùng. Dữ liệu V4.6 được thêm tùy chọn vào file sao lưu V1, tệp cũ vẫn khôi phục được. Gợi ý ưu tiên bài cùng giáo án có điểm giảm từ 3/20, bài dưới mục tiêu riêng của bài, hoặc bài chưa thử. Các kết luận chỉ mang tính hỗ trợ tập luyện, không phải DUPR.

### PickleUp V4.7.0 — Lịch tập thông minh theo tuần

Mở **Tiến bộ → Lịch tập đề xuất trong tuần**. Ứng dụng chia từ 1–5 ngày tập/tuần theo mục tiêu V4.6, xen ngày hồi phục (tối đa 2 ngày tập liên tiếp). Chọn 20/30/45/60 phút hoặc **Tuần nhẹ hơn** (giới hạn 30 phút), sau đó lưu trên thiết bị. Bài ưu tiên được chọn theo kết quả giảm trong cùng bài, chưa đạt mốc riêng, bài chưa tập, rồi bài cần ôn. Mỗi ngày có liên kết đến giáo án đầy đủ tại Học viện. Dữ liệu đã ghi chỉ hiển thị nhãn tham khảo; không tự gán lịch đề xuất thành buổi đã tập. Bản sao lưu có trường `weeklyPlan` tùy chọn, tương thích tệp cũ. Điểm /20 không phải DUPR, các phiên rút gọn không tương đương tự động với bài kiểm tra đủ 60 phút.

### PickleUp V4.8.0 — Nhật ký buổi tập thực tế

Trong **Tiến bộ → Lịch tập đề xuất trong tuần**, mỗi ngày đã đến cho phép nhập **số phút thực tế** (5–180), xác nhận **Đã tập**, chọn **Bỏ qua** hoặc **Xóa ghi nhận**. Có thể xác nhận ngày hồi phục nếu thực sự tập ngoài lịch. Một ngày chỉ có một trạng thái; điểm kiểm tra Academy hoặc lịch đã tạo không tự đánh dấu hoàn thành. Chỉ những xác nhận thủ công mới được cộng vào báo cáo 8 tuần. Dữ liệu V4.8 lưu tại khóa `pickleup_week_checkins_v48` và được đưa vào sao lưu JSON với trường `weeklyCheckins` tùy chọn; tệp cũ vẫn khôi phục được. Hướng dẫn lập trình bền vững cho Codex: `AGENTS.md`.

### PickleUp V4.9.0 — Kế hoạch và thực tế

**Tiến bộ → Kế hoạch và thực tế** đối chiếu lịch tập hiện tại với nhật ký người dùng đã **tự xác nhận** ở V4.8. Bốn số liệu: ngày xác nhận trên mục tiêu, ngày trùng lịch đã đến, ngày tập ngoài lịch và số phút thực tế. Biểu đồ 8 tuần chỉ tính ghi nhận thủ công, không coi ngày không ghi nhận là bỏ tập. Gợi ý thay đổi lịch chỉ xuất hiện sau ít nhất 3 trong 4 tuần đã kết thúc có ghi nhận; không tự giảm/tăng lịch. Do chưa lưu snapshot lịch từng tuần trong V4.7/V4.8, dữ liệu lịch sử chỉ được so với **mục tiêu hiện tại để tham khảo**. Không thay đổi các khóa localStorage, schema backup hoặc dữ liệu cũ. Tính năng hoạt động offline sau khi trang Tiến bộ được tải vào cache PWA.

### PickleUp V5.0.0 — Hành trình luyện tập thống nhất

Trang **Hành trình** (`?page=journey`) là trung tâm sáu bước: (1) đánh giá kỹ năng, (2) chọn mục tiêu & lịch tập, (3) chọn hoặc tiếp tục giáo án Học viện, (4) mở đồng hồ bài học Học viện hoặc giáo án cá nhân trên sân, (5) tự xác nhận số phút tập thực tế, (6) xem tiến bộ và gợi ý bước tiếp theo. Các trang chuyên môn vẫn còn nguyên, truy cập từ menu cố định.

Trạng thái hiển thị dựa trên dữ liệu thật đang có trên thiết bị, không suy đoán đã hoàn thành khi xem bài, chạy đồng hồ hoặc lưu điểm. Có thể chọn giáo án từ Hành trình và tiếp tục trong Học viện qua khóa hiện có `pickleup_academy_last_lesson_v4`. Bước xác nhận ngày hôm nay dùng trực tiếp khóa V4.8 `pickleup_week_checkins_v48`; dữ liệu sao lưu/khôi phục tiếp tục tương thích V4.9. Không thêm tài khoản, backend hoặc di chuyển dữ liệu. Tất cả dữ liệu vẫn lưu cục bộ trong trình duyệt. Nếu chưa có bài đánh giá, bạn vẫn có thể mở giáo án và tập.

### V5.1 — Sau buổi tập

Hành trình hiển thị tóm tắt sau xác nhận thủ công hôm nay: số phút thực tế, giáo án gắn với bản ghi và số ngày/phút trong tuần so với mục tiêu hiện tại. Bản ghi không có lessonId được ghi rõ chưa có giáo án, không suy đoán từ lựa chọn mới. Đạt mục tiêu tuần, chế độ nhẹ hoặc buổi từ 60 phút ưu tiên hồi phục; có điểm cùng bài hôm nay thì xem kết quả; còn lại chuẩn bị lịch kế tiếp. Tóm tắt giữ qua reload, cập nhật khi sửa và ẩn khi bỏ qua/xóa. Không thêm storage key/schema, không tự xác nhận từ đồng hồ/điểm.

V5.1 đã merge/deploy qua #9; QA thiết bị thật chưa được xác minh. Các thay đổi sau đó đã lên main đến V5.5.0/#22; [bản rà soát hiện hành](docs/V6_PROGRESS_REVIEW.md) ghi tiến độ và bằng chứng riêng cho từng mốc.

Hợp đồng triển khai V6 đã merge: [Auth PR1b](docs/AUTH_PR1B.md), [repository PR2](docs/LOCAL_REPOSITORY_PR2.md), [rescue PR3a](docs/RESCUE_PREVIEW_PR3A.md), [atomic import PR3b](docs/ATOMIC_IMPORT_PR3B.md), [importer PR3c](docs/IMPORT_PILOT_PR3C.md), [real browser PR3d](docs/AUTH_IMPORT_BROWSER_PR3D.md), [pull PR4a](docs/CANONICAL_PULL_PR4A.md), [sender PR4b](docs/SYNC_SENDER_PR4B.md), [source UI PR4c](docs/SYNC_UI_PR4C.md), [event foundation PR5a1](docs/ACTIVITY_SYNC_PR5A1.md). Sau #36 Auth bật, bốn flags dữ liệu vẫn tắt; chưa rollout dữ liệu thật. Kiểm thử tự động không thay thế QA iPhone/iPad/Android thật.

**Backup guest sau audit #41:** validate toàn bộ V1, phần vắng mặt giữ nguyên/null xóa rõ ràng, journal trước ghi và recovery trước feature reads; quota/conflict chưa an toàn thì giữ dữ liệu và dừng. Raw rescue18 key không phụ thuộc quét khóa lạ. Không backup/restore cloud hoặc Auth; xem [hợp đồng và giới hạn](docs/GUEST_BACKUP_SAFETY.md).

## Lưu trữ ROADMAP cũ (tiến độ V6, trạng thái và nghiệm thu từng phiên bản)

### Tiến độ hiện hành và bước tiếp theo

[Rà soát V6](docs/V6_PROGRESS_REVIEW.md) giữ snapshot lịch sử sau #22 và tiến độ mới. PR1a–PR4c, PR5a1 và PR5a2a/b/c và PR5b1a/b/c, PR5a2d đã merge. Auth bật sau #36; PR6a chỉ mở mục tiêu/check-in; PR6b mở thêm hoạt động/giáo án khi URL thử mới khớp staging origin/project, mỗi nguồn chọn riêng; importer luôn tắt. Pages không có nghĩa cloud pilot đã bật.

| Trạng thái | Công việc | Gate chính |
|---|---|---|
| Đã merge #24–#26 | Lifecycle/repair, Academy, assessments và matches UI | Source rõ, stable UUID/frozen requests, review và Auth thật; không dual-write/attendance |
| Đã merge #29 | [PR5b1c/V5.8.0: UI giáo án/lựa chọn cá nhân](docs/PLAN_UI_PR5B1C.md) | Basic/advanced Coach, Journey/Court, manual sync/review/delete/restore; fixture backend đã sửa ở #30 |
| Đã merge #30 | [PR5a2d/V5.9.0: nhật ký tập tài khoản](docs/TRAINING_ACCOUNT_PR5A2D.md) | Own plan ACK, manual send/review; readiness fixture sync-ui đã sửa ở #31 |
| Đã merge #31 | [PR5b2a/V5.10.0: Academy account selection](docs/ACADEMY_SELECTION_PR5B2A.md) | Một nguồn choice, sparse CAS giữ personal plan, route/A→B/privacy, clean PR và main CI; đã merge/deploy |
| Đã merge #32 | [PR5b2b1/V5.11.0: checklist/bước tập trung account/browser](docs/ACADEMY_DEVICE_STATE_PR5B2B1.md) | Atomic local patches, reload/offline/two tabs/A→B/quota/corrupt; timer/backup/purge chưa thuộc lát cắt này |
| Đã merge #33 | [PR5b2b2/V5.12.0: điểm dừng Court local](docs/COURT_CHECKPOINT_PR5B2B2.md) | Explicit paused save/restore, own ACK/fenced CAS, không ghi đè tab khác; chưa full backup/purge |
| Đã merge #34 | [PR5b2c1/V5.13.0: toàn cache rescue/preview chỉ đọc](docs/ACCOUNT_RESCUE_PR5B2C1.md) | Bảy stores own account, consistent snapshot, credentials/lifecycle fences; chưa restore/purge |
| Chuẩn bị staging | [Hướng dẫn deploy Supabase](docs/SUPABASE_STAGING_DEPLOYMENT.md) | Đối chiếu sáu migrations/metadata, các ca OTP/SMTP/A/B/multi-tab/path/PWA còn lại; không mở signup/pilot |
| Đã merge #36 | [V5.13.1: cấu hình Auth và CI test host](docs/CLOUDFLARE_STAGING_PR36.md) | HTTPS URL, guest HTTP/SW fixture, readiness bền vững, cache upgrade; main Auth bật, chưa xác minh Managed |
| Đã merge #37 | [Static build/Wrangler và cấu hình domain](docs/CLOUDFLARE_WORKERS_STAGING.md) | Main CI và Pages sạch; deployment Cloudflare thực tế chưa đối chiếu SHA |
| Staging Auth cơ bản | [Operator xác nhận ngày 09/11](docs/STAGING_AUTH_VERIFICATION.md) | Đã nhận email/login/kiểm dữ liệu riêng; tiếp theo A→B/expiry, SMTP và A/B dữ liệu riêng |
| PR6a đang triển khai | [URL thử mục tiêu/check-in staging](docs/STAGING_SYNC_PR6A.md) | Gate origin/project/query; manual opt-in/read/send; mock/native IDB + Auth local CI, Managed A/B/conflict còn cần owner thử |
| Kế hoạch cloud mặc định | [CLOUD_DEFAULT_PLAN](docs/CLOUD_DEFAULT_PLAN.md) | Owner quyết 15/11: đăng nhập mới lưu, mời nhập dữ liệu cũ, mở đăng ký; lộ trình A1→A2→C→B→D, chưa có mã |
| PR5b2d2 | [Khôi phục từ tệp cứu hộ](docs/RESTORE_DESIGN_PR5B2D2.md) | 2a–2c đã code (V5.30.0): chỉ cứu thao tác chưa gửi của mục tiêu/check-in, từng mục; 2d thử Managed staging còn chờ owner |
| Phục hồi tiếp theo | PR5b2b/c device state/đủ route, full V6 backup round-trip/purge | Bảo toàn base/pending/frozen/conflicts/provenance/device state; V5 export riêng |
| Trước pilot | PR6 staging và vận hành | SMTP/Managed gateway, expiry browser, importer repair, encrypted backup/Auth restore/deletion, load/privacy và physical QA |

Các hạng mục phục hồi tiếp theo và PR6 là kế hoạch, chưa phải PR mở hoặc lịch phát hành cam kết. Giữ không tự merge, không production/chi phí hoặc public signup. Main đã có giáo án/nhật ký tài khoản; Academy choice đã merge ở #31; legacy latest snapshots không thành attempts giả. Gate/việc owner cấu hình ở [bản rà soát](docs/V6_PROGRESS_REVIEW.md).

### Lịch sử roadmap V1–V5

Các checklist dưới đây ghi trạng thái tại từng phiên bản, không phải trạng thái release hiện hành. Các mục chưa có evidence thiết bị thật/HLV vẫn cần nghiệm thu; không suy từ việc CI mới xanh.

### Trạng thái phiên bản
| Phiên bản | Phạm vi | Trạng thái |
|---|---|---|
| V1.0 | 6 buổi mẫu, đồng hồ, lưu tiến bộ | Đã đưa mã nguồn |
| V1.1 | PWA, tự đánh giá 6 kỹ năng, backup/restore | Đã đưa mã nguồn |
| V2.0 beta | 36 buổi 1.0–3.0, bộ lọc, lưu kết quả riêng | Đã đưa mã nguồn |
| V2.1 beta | 36 bài với cách triển khai theo kỹ năng, vùng mục tiêu, kỹ thuật và sơ đồ sân minh họa | Đã đưa mã nguồn; cần kiểm thử thực địa |
| V2.2 beta | Dashboard 6 kỹ năng, tỷ lệ hoàn thành, kết quả từng tuần và ưu tiên luyện tập | Đã đưa mã nguồn; cần kiểm thử giao diện |
| V2.3 beta | Kiểm tra 6 kỹ năng, lưu lịch sử, đánh giá chuyển nhóm giáo án nội bộ | Đã đưa mã nguồn; cần kiểm thử và hiệu chỉnh ngưỡng |
| V2.4 beta | Tạo giáo án cá nhân từ 6 điểm, 24 drill, ưu tiên 3 kỹ năng, lịch sử và đo tiến bộ | Mã nguồn đã triển khai; cần kiểm thử trên thiết bị |
| V2.5 beta | Chế độ trên sân: đồng hồ theo 6 phần, sơ đồ cho 24 drill, điều khiển và tiếp tục sau tải lại | Đã đưa mã nguồn; cần kiểm thử trình duyệt/thiết bị |
| V2.6 beta | Mobile-first: kết quả nhiều lần/cùng drill, biểu đồ so sánh cùng cấp độ và giữ màn hình sáng nếu hỗ trợ | Đã cập nhật mã nguồn; chờ kiểm thử thiết bị |
| V3.0 beta | 44 giáo án 3.0–4.0, kiểm tra kỹ năng chuyên sâu, nhật ký trận đấu | Đã đưa mã nguồn; cần kiểm thử thiết bị và HLV duyệt |
| V3.1 beta | Personal Coach 3.0–4.0, đồng hồ, sơ đồ, điểm sau tập và lịch sử kế hoạch | Đã cập nhật mã nguồn; cần QA trên sân/thiết bị |
| V3.2 beta | Phản hồi sau trận → báo cáo tiến bộ cùng bài → gợi ý giáo án theo lựa chọn người tập | Đã cập nhật mã nguồn; chờ kiểm thử trình duyệt và thực địa |
| V3.3 beta | Ghi điều kiện tập, so sánh tương đương và theo dõi tình huống đánh đôi | Đã cập nhật mã nguồn; cần nghiệm thu thiết bị và sư phạm |
| V3.4 beta | Phân loại bảy trang, tách module, router tĩnh tương thích PWA | Đã triển khai mã nguồn; còn nghiệm thu UX và CI |
| V3.5 beta | Tải JS/CSS theo trang, PWA cache lõi, đo tốc độ tại thiết bị | Đã triển khai; chờ nghiệm thu browser và đo tốc độ |
| V3.6 beta | Web Vitals cục bộ, đo route và versioned assets chống cache cũ | Đã đưa mã nguồn; cần benchmark và QA iOS |
| V3.7 beta | Tách HTML theo trang, giảm DOM khởi động, cache fragments | Đã triển khai mã nguồn; còn CI và kiểm thử thiết bị thật |
| V3.8 beta | Benchmark profile thiết bị, tối ưu render Học viện/Dashboard, PWA migration | Đã triển khai mã nguồn; chờ kết quả CI và thiết bị thật |
| Nội dung 4.0–5.0 | Chiến thuật đôi và thi đấu áp lực | Kế hoạch nội dung, không phải số phiên bản app V4.0 |
| Sau phạm vi V6 hiện hành | Quản trị huấn luyện viên | Ý tưởng dài hạn; Auth/sync được theo dõi riêng ở kế hoạch V6 |
| V5.37.0 → tiếp | Phân tích video động tác trên thiết bị ([ADR-0006](docs/decisions/0006-video-analysis.md)) | V5.37: tư thế chuẩn bị. V5.38: lưu số đo lên tài khoản ([ADR-0007](docs/decisions/0007-video-analysis-store.md)). Tiếp: đo trên iPhone/Android thật → dink, volley, serve |

### Phạm vi nội dung dự kiến
- 1.0–2.0: 8 buổi
- 2.0–2.5: 12 buổi
- 2.5–3.0: 16 buổi
- Tổng 36 buổi cơ bản; 3 drill mỗi buổi.
- 3.0–3.5: 20 buổi mới; 3.5–4.0: 24 buổi mới, đưa tổng thư viện lên 80 buổi.
- 4.0–5.0: dự kiến phát triển sau khi có phản hồi tập luyện và thi đấu thực tế.

### Định nghĩa hoàn thành V2.1
- [x] 36 mã buổi học ổn định PU-001...PU-036.
- [x] Có mục tiêu, setup, ba drill, sai lầm, tiêu chí đánh giá.
- [x] Hiển thị sơ đồ sân dạng minh họa chung.
- [x] Không đổi key lưu điểm cũ: pickleup_scores, pickleup_academy_v2, pickleup_assessment_v1.
- [ ] Kiểm thử trực tiếp bằng trình duyệt và màn hình nhỏ.
- [ ] Huấn luyện viên rà soát bài tập, đặc biệt tính đúng luật và tiến độ giữa cấp độ.
- [x] Sơ đồ theo sáu nhóm kỹ năng (minh họa cơ bản, chưa là bản vẽ vị trí chính xác cho từng drill).
- [ ] Kiểm thử và hiệu chỉnh hình minh họa theo từng bài cụ thể, phù hợp đúng luật.
- [ ] Kiểm thử sao lưu/khôi phục trên ít nhất hai trình duyệt.

### Kiến trúc tại baseline V2 (lịch sử)
- GitHub Pages tĩnh, không máy chủ dữ liệu.
- index.html: UI; curriculum.js: dữ liệu giáo án; sw.js: PWA offline cache.
- localStorage: điểm, bài tự đánh giá và lịch sử.
- Dữ liệu của các trình duyệt không tự đồng bộ. Sao lưu trước khi xóa cache.

### V2.2 – tiêu chí nghiệm thu
- [x] Hiển thị 6 nhóm kỹ năng, số giáo án đã lưu và tỷ lệ thành công trung bình.
- [x] Biểu đồ kết quả theo tuần, biểu đồ thanh theo kỹ năng.
- [x] Gợi ý nội dung tập dựa trên kỹ năng yếu nhất có dữ liệu.
- [x] Đọc dữ liệu V2.1, không thay đổi khóa localStorage; PWA cache mã mới.
- [ ] Kiểm thử trình duyệt/điện thoại thật và trường hợp điểm bị lỗi.
- [ ] Ghi lịch sử nhiều lần thực hiện trong cùng buổi; hiện lưu kết quả gần nhất của mỗi tuần.
- [ ] Đánh giá trọng số độ khó để so sánh công bằng giữa các kỹ năng.

### V2.3 – Nghiệm thu
- [x] Nhập 6 kỹ năng (mỗi kỹ năng 0–20), kết quả và đề xuất ôn tập.
- [x] Ba nhóm giáo án 1.0–2.0, 2.0–2.5, 2.5–3.0.
- [x] Lưu lịch sử kiểm tra riêng, hỗ trợ sao lưu/khôi phục.
- [x] PWA cache module đánh giá.
- [ ] Huấn luyện viên xác định bài kiểm tra tiêu chuẩn riêng cho từng kỹ năng.
- [ ] Hiệu chỉnh ngưỡng 11/14/16 bằng dữ liệu thực tế, không dùng làm chứng nhận rating.
- [ ] Kiểm thử end-to-end trình duyệt và thiết bị.

### V2.4 – Personalized Training Engine (beta)

**Đã triển khai**
- [x] Nạp sáu điểm từ kiểm tra V2.3 gần nhất; nếu chưa có thì lấy bài học Học viện V2 và cho nhập/sửa thủ công.
- [x] Chọn ba kỹ năng có điểm thấp nhất; xử lý trường hợp bằng điểm một cách nhất quán.
- [x] 24 bài tập cụ thể chia sáu kỹ năng, bốn bài mỗi kỹ năng; xoay vòng để tránh lặp ngay khi tạo kế hoạch mới.
- [x] Lập buổi 60 phút gồm khởi động 10, ba bài 12/12/15, kiểm tra 6 và thả lỏng 5 phút.
- [x] Lưu kế hoạch, nguồn điểm đầu vào, kết quả sau buổi tập và chênh lệch điểm ưu tiên.
- [x] Dùng kết quả sau buổi tập cập nhật đầu vào của giáo án tiếp theo; không ghi đè kết quả bài kiểm tra V2.3.
- [x] Sao lưu và khôi phục kế hoạch tương thích định dạng JSON cũ; phiên bản PWA cache mới.
- [x] Bộ test thuần Node tại `tests/personalized-core.test.js`.

**Cần hoàn thiện trước khi phát hành ổn định**
- [ ] Chạy `node --test tests/personalized-core.test.js` và kiểm tra UI trên iPhone Safari, Android Chrome, máy tính, cả online/offline.
- [ ] Kiểm thử nhập điểm sai, lưu đầy bộ nhớ, hai thiết bị khác nhau và sao lưu/khôi phục.
- [ ] Huấn luyện viên rà soát độ phù hợp và điều chỉnh mục tiêu theo độ khó drill.
- [x] Bổ sung nhật ký nhiều lần tập của cùng bài tại V2.6, vẫn giữ dữ liệu tổng kết V2.4.
- [ ] Đồng bộ chọn bài tập với mô-đun đếm giờ và hướng dẫn hình sân, hiện bài được hiển thị dạng giáo án văn bản.

**Nguyên tắc:** Giáo án được chọn bởi bộ quy tắc xác định, chưa sử dụng mô hình AI. Không suy ra cấp độ DUPR, không tự chuyển rating và không đảm bảo đạt 5.0 theo số tuần.

### V2.5 beta – Chế độ tập trên sân

**Phạm vi đã thực hiện**
- [x] Đồng hồ theo sáu phần của giáo án cá nhân hóa (10, 12, 12, 15, 6, 5 phút = 60 phút).
- [x] Điều khiển bắt đầu/tạm dừng, phần trước/tiếp theo, đặt lại. Chuyển phần bằng thao tác người chơi; không tự báo đã hoàn thành bài nếu mới hết giờ.
- [x] Hẹn giờ dựa trên mốc thời gian để hạn chế sai lệch khi tab bị throttling hoặc trình duyệt tải lại.
- [x] Lưu trạng thái tạm trên thiết bị với khóa `pickleup_practice_state_v25`, chỉ khôi phục khi chọn đúng kế hoạch. Dữ liệu kết quả và giáo án V2.4 vẫn dùng khóa cũ.
- [x] Mô-đun sơ đồ vector cho 24 bài tập ở sáu nhóm kỹ năng, trình bày vị trí xuất phát, hướng di chuyển/hướng bóng và vùng minh họa.
- [x] Chuyển nhanh từ Personal Coach sang chế độ tập, và từ phần kiểm tra sang ô ghi kết quả cuối buổi.
- [x] Cache các mô-đun mới trong PWA để sử dụng sau khi đã tải phiên bản khi có mạng.
- [x] Thêm bộ test Node cho countdown engine (`tests/practice-clock.test.js`).

**Chưa nghiệm thu chính thức**
- [ ] Kiểm thử hiển thị và điều khiển thực tế trên iPhone Safari, Chrome Android và máy tính; kiểm thử khóa màn hình, âm báo, tab nền.
- [ ] Kiểm tra thủ công với người chơi trên sân để hiệu chỉnh 24 sơ đồ (sơ đồ chỉ minh họa, không đo chính xác kích thước/điểm rơi).
- [ ] Kiểm thử end-to-end đầy đủ việc lưu kết quả, offline, khôi phục dữ liệu và cập nhật bản PWA mới.
- [ ] Kích hoạt giữ sáng màn hình hoặc âm báo đáng tin cậy chỉ sau khi kiểm thử thiết bị; hiện timer không phát thông báo ngoài ứng dụng.
- [ ] Chưa tự động phân tích video, chưa xếp hạng thi đấu chính thức.

**Bước kế tiếp**
- V2.6 beta: đã thêm giao diện di động, lưu từng lần tập và biểu đồ so sánh cùng bài/cấp độ. Cần kiểm thử thực địa.
- V3.0: mở rộng giáo trình và bài kiểm tra chuyên sâu lên 3.0–4.0 khi V2.1–2.5 đã được kiểm chứng.

### V2.6 beta – Mobile Training Log

**Phạm vi hiện có**
- [x] Ghi số lần thành công trên 20 lần cho từng drill trong ba giai đoạn bài tập trên sân, hỗ trợ ghi chú ngắn.
- [x] Mỗi lần thực hiện được lưu thêm vào nhật ký `pickleup_training_log_v26` (tối đa 1000 lượt gần nhất), không ghi đè bài trước.
- [x] Ghi lần kiểm tra cuối buổi khi người chơi hoàn thành kế hoạch V2.4 lần đầu. Chỉnh sửa lại điểm cũ không giả làm một lần tập mới.
- [x] Biểu đồ so sánh **cùng mã drill + cùng cấp độ + cùng loại đánh giá**; cần ít nhất hai lần mới tính tăng/giảm.
- [x] Lọc theo sáu kỹ năng và drill, xem 12 lần gần nhất, ghi chú từng lần.
- [x] Trình bày thân thiện điện thoại: trường số 16px, mục tiêu chạm >=44px, đồng hồ có vị trí bám khi cuộn trong khu vực.
- [x] Tùy chọn `Screen Wake Lock` nếu trình duyệt hỗ trợ. Không bảo đảm hoạt động khi khóa màn hình, chuyển app hoặc tiết kiệm pin.
- [x] Bản sao lưu/khôi phục JSON mang theo `trainingLog` và kiểm tra schema; mã nguồn từ các phiên bản trước vẫn tương thích.
- [x] PWA cache V2.6, bài test Node tại `tests/training-log.test.js`.

**Giới hạn và kiểm thử còn lại**
- [ ] Xác nhận chạy website và cài PWA trên iOS Safari, Android Chrome, máy tính.
- [ ] Kiểm thử thực tế trên sân cùng huấn luyện viên: thước đo '20 lần đạt' phải phù hợp cho từng drill.
- [ ] So sánh xu hướng chỉ có ý nghĩa tương đối nếu giữ giống người cấp bóng, mục tiêu và điều kiện.
- [ ] Đo/hiệu chỉnh không mất dữ liệu khi trình duyệt đầy quota hoặc người dùng xóa dữ liệu cục bộ.
- [ ] Chưa hỗ trợ đồng bộ đa thiết bị, báo cáo video hay xếp hạng DUPR.

**Tiếp theo**: kiểm thử nghiệm thu V2.6 và rà soát sư phạm trước khi phát triển giáo trình V3.0 (3.0–4.0).

### V2.6.1 – Responsive iPhone / iPad hotfix

**Đã cập nhật mã nguồn**
- [x] Bổ sung CSS responsive cuối trang: điện thoại ≤749px, iPad dọc 750–1023px, tablet ngang 1024–1199px; xử lý hình, biểu đồ và ô nhập tránh tràn ngang.
- [x] Bổ sung vùng an toàn Safari `viewport-fit=cover`, padding cho tai thỏ/Home Indicator.
- [x] Điều hướng dưới cho điện thoại và iPad dọc; điều hướng trên cho iPad ngang.
- [x] Touch target ≥44px cho các nút chính, cỡ chữ ô nhập ≥16px trên màn hình cảm ứng và xử lý khi bàn phím đang mở.
- [x] Responsive PWA cache với `responsive.css` và `mobile-ui.js`.
- [x] Có test tự động Chromium/WebKit ở năm kích thước iPhone/iPad, triển khai workflow CI.
- [x] Tài liệu [RESPONSIVE_QA.md](RESPONSIVE_QA.md) hướng dẫn kiểm thử thực tế.

**Chưa kết luận nghiệm thu**
- [ ] Kiểm tra kết quả pipeline CI và sửa mọi lỗi còn lại.
- [ ] Kiểm tra bằng iPhone/iPad thật trên Safari, PWA đã cài, bàn phím, khi xoay màn hình.
- [ ] Phân tích phản hồi trực quan và độ dễ dùng trực tiếp từ người tập.

**Lưu ý**: chỉ thay đổi trình bày, không thay đổi các điểm hoặc lịch sử luyện tập trước đây.

### V2.6.2 – Thanh điều hướng cố định thống nhất

- [x] Menu bốn mục hiện diện trên mọi cỡ màn hình: PC, iPad dọc/ngang và iPhone.
- [x] Trên PC menu cố định giữa cạnh dưới; trên thiết bị hẹp menu chiếm hết chiều rộng và chừa vùng an toàn iOS.
- [x] Loại bỏ menu điều hướng trùng trên header.
- [x] Cập nhật màu nhấn mục đang đọc theo vị trí cuộn hoặc khi điều hướng.
- [x] Dự phòng không gian ở cuối trang để menu không đè nội dung.
- [x] Cập nhật cache PWA, test menu cố định và điều hướng ở các kích thước gồm PC 1440px.
- [ ] Nghiệm thu trực tiếp trên Safari iPhone/iPad và Chrome/Edge PC; xác minh hành vi khi bàn phím ảo mở.

### V3.0 beta – Chiến thuật từ 3.0 đến 4.0

**Đã triển khai**
- [x] Giữ nguyên mã 36 buổi cơ bản (PU-001..PU-036). Thêm 20 giáo án 3.0–3.5 và 24 giáo án 3.5–4.0 (PU-037..PU-080).
- [x] 11 nhóm tình huống nâng cao, 44 tiêu đề/bài kiểm tra khác nhau, ba drill cho mỗi buổi, tổng 60 phút.
- [x] Các trọng tâm: third-shot drop, chọn drop/drive, cú thứ năm, reset và transition, dink dưới áp lực, counter volley, phối hợp đánh đôi, phòng thủ sang phản công.
- [x] Bổ sung bộ lọc cấp độ Học viện và sơ đồ chiến thuật minh họa theo 11 tình huống.
- [x] Dashboard thống kê theo cấp độ: không gộp khó/dễ mà không thể chọn lọc, tiến độ được tính dựa trên 80 buổi.
- [x] Kiểm tra riêng sáu kỹ năng chiến thuật nâng cao cho hai nhóm 3.0–3.5 và 3.5–4.0, lưu lịch sử cục bộ.
- [x] Nhật ký trận đấu đơn/đôi: lưu tỷ số, kỹ thuật trọng tâm và ghi chú, không yêu cầu tên đối thủ.
- [x] Bản sao lưu JSON hỗ trợ 80 kết quả học viện và hai nguồn mới `advancedChecks`, `matchJournal`; không xóa dữ liệu V2.
- [x] Tài nguyên V3 cache trong PWA; thêm kiểm thử hồi quy `tests/advanced-curriculum.test.js`.
- [x] Giữ nguyên menu bốn mục cố định dưới trên PC/iPad/iPhone.

**Chưa nghiệm thu ổn định**
- [ ] Chạy workflow và kiểm thử thực tế theo iOS Safari, Android Chrome, desktop.
- [ ] Huấn luyện viên đối chiếu từng bài với luật hiện hành, mức vận động và khả năng tiến bộ thực tế.
- [ ] Xác thực ngưỡng 13/15 của kiểm tra chuyên sâu bằng dữ liệu tập thật; tuyệt đối không sử dụng làm rating DUPR.
- [x] V3.1 đã tích hợp Personal Coach 3.0–4.0 với đồng hồ; hiện cần QA thực tế và kiểm chứng bài tập.
- [ ] Nhật ký trận hiện lưu tỷ số một trận, chưa phân tích điểm số theo rally hoặc vị trí.

**Kế tiếp:** V3.1 kiểm thử sư phạm, cải thiện biểu đồ chiến thuật và mở Personalized Coach riêng cho 3.0–4.0; V4.0 sau khi nghiệm thu mới mở 4.0–5.0.

### V3.1 beta – Cá nhân hóa huấn luyện nâng cao

**Đã triển khai**
- [x] Bộ tạo kế hoạch nâng cao theo sáu kết quả thực hành: third-shot, reset, movement, counter volley, doubles và quyết định cú đánh.
- [x] Ưu tiên ba kỹ năng có điểm thấp nhất, chọn ba bài từ đúng nhóm 3.0–3.5 hoặc 3.5–4.0, tránh lặp bài mới tập khi còn lựa chọn.
- [x] Kế hoạch 60 phút: khởi động 10, ba drill 12/12/15, kiểm tra 6 và thả lỏng 5 phút.
- [x] Form nạp điểm V3.0 hoặc nhập điểm thủ công; có lịch sử giáo án và kết quả sau tập.
- [x] Tích hợp cùng đồng hồ hiện hữu, sơ đồ sân chiến thuật và form ghi kết quả ngay trong chế độ tập.
- [x] Nhật ký nhiều lần tập hỗ trợ mã `ADV-PU-037` đến `ADV-PU-080`; so sánh theo cùng bài, cấp độ và loại bài kiểm tra.
- [x] Lưu riêng tại `pickleup_advanced_plans_v31`; chọn giáo án tại `pickleup_selected_plan_v31` và không thay khóa lưu điểm V2.
- [x] Tích hợp xuất/nhập JSON, PWA offline, test kỹ năng và kiểm thử luồng nâng cao trên iPhone/iPad/PC.
- [x] Giữ nguyên thanh menu bốn mục cố định trên mọi thiết bị.

**Giới hạn**
- [ ] Chạy xác nhận CI WebKit/Chromium và kiểm thử thủ công trên iPhone/iPad/PWA cài màn hình chính.
- [ ] Huấn luyện viên kiểm chứng độ khó, thiết bị cần thiết, lỗi phổ biến và kỹ thuật đúng luật trên 44 buổi nâng cao.
- [ ] Mỗi bài đang ghi 20 tình huống; muốn dùng tiến bộ chính xác cần chuẩn hóa độ khó và đối tác cấp bóng.
- [ ] Chưa có đồng bộ tài khoản hoặc phân tích video. Rating 3.0–4.0 là nhóm giáo án nội bộ, không phải DUPR.

**Đề xuất kế tiếp:** V3.2 nghiệm thu mobile + trải nghiệm thực địa và báo cáo kỹ năng sau trận, sau đó mới mở V4.0.

### V3.2 beta – Tactical Insights và QA thiết bị

**Đã triển khai trong mã nguồn**
- [x] Tạo báo cáo từ 10 trận gần nhất trong nhật ký V3.0, nhóm lại theo 6 kỹ năng nâng cao.
- [x] So sánh số lần thực hiện đúng cho cùng mã bài, cùng cấp độ và cùng kiểu kiểm tra từ V2.6/V3.1; hiển thị số mẫu và mức chênh lệch.
- [x] Chọn cấp độ trong báo cáo và đồng bộ khi đổi cấp độ của HLV nâng cao.
- [x] Nút người dùng chủ động đưa trọng tâm sau trận vào giáo án; không tự động thay đổi kết quả kiểm tra.
- [x] Mô hình V3.1 chấp nhận tùy chọn `matchFocus` mà vẫn đọc được các kế hoạch cũ.
- [x] Mobile-first layout, giữ menu cố định bốn mục; kiểm tra smoke flow Chromium/WebKit cho iPhone/iPad/PC.
- [x] Cập nhật PWA offline và README. Không thêm máy chủ, không chuyển dữ liệu cá nhân ra ngoài.

**Chưa nghiệm thu**
- [ ] Chạy thành công toàn bộ CI/Playwright và test PWA trên iPhone/iPad thật.
- [ ] Kiểm tra tình huống dữ liệu cũ, sửa điểm và sao lưu/khôi phục trên hai thiết bị.
- [ ] Huấn luyện viên rà soát mapping tình huống trận đấu vào nhóm kỹ năng và thống nhất protocol kiểm tra 20 lần.
- [ ] Không thể kết luận thay đổi trình độ hoặc nguyên nhân thắng/thua dựa trên dữ liệu hiện có.

**Hướng tiếp theo:** V3.3 thử nghiệm trên sân, dashboard theo điều kiện tập và phân tích tình huống đánh đôi; chỉ tiến tới V4.0 sau nghiệm thu sư phạm.

### V3.3 beta – Practice Conditions & Doubles Review

**Đã triển khai mã nguồn**
- [x] Cách cấp bóng, tốc độ bài tập và độ rộng vùng mục tiêu cho từng lượt tập mới; lưu trong bản ghi theo schema tùy chọn để bảo toàn dữ liệu V2.6/V3.1.
- [x] Kiểm tra dữ liệu đầu vào và chặn lưu lượt mới khi chưa chọn đủ ba điều kiện, không làm mất bản ghi cũ.
- [x] Báo cáo lọc theo cấp độ, nhóm dữ liệu cùng bài, loại đánh giá và ba điều kiện; loại các bản ghi cũ thiếu điều kiện khỏi phép so sánh tương đương.
- [x] Nhật ký đánh đôi bổ sung một tình huống cần cải thiện (tùy chọn); tổng hợp tối đa 20 trận gần đây có phân loại.
- [x] Lịch sử lần tập cũ hiện phân nhóm theo điều kiện và ghi rõ dữ liệu thiếu điều kiện.
- [x] CSS mobile-first, menu cố định PC/iPad/iPhone giữ nguyên.
- [x] PWA cache mới và kiểm thử Node + Playwright/Chromium/WebKit trong repository.

**Chưa nghiệm thu**
- [ ] Xác nhận pipeline GitHub Actions đạt và thao tác đúng trên iPhone/iPad thật, cả chế độ PWA offline.
- [ ] Huấn luyện viên rà soát giao thức 20 lượt kiểm tra theo từng drill để bảo đảm độ khó tương đương.
- [ ] Kiểm thử thao tác phục hồi bản sao lưu cũ/mới trên hai trình duyệt và trường hợp dung lượng lưu trữ đầy.
- [ ] Xem lại yêu cầu nhập điều kiện sau thử nghiệm thực tế để tránh làm buổi tập bị gián đoạn.
- [ ] Không suy ra DUPR hay quan hệ nhân quả từ chênh lệch điểm.

**Sau V3.3:** Dùng phản hồi trên sân để chuẩn hóa bài kiểm tra và cải thiện chiến thuật đánh đôi trước khi mở giáo án 4.0–5.0.

### V3.4 beta – Tách trang & module theo chức năng

**Đã triển khai**
- [x] Phân loại nội dung từ website một trang thành bảy trang: Tổng quan, HLV cá nhân, Trên sân, Học viện, Tiến bộ, Thi đấu, Dữ liệu.
- [x] URL trang `?page=`, liên kết tới section `#id`, hỗ trợ liên kết cũ và Back/Forward.
- [x] Giữ menu bốn mục cố định trên PC/iPad/iPhone và bổ sung điều hướng đủ bảy trang.
- [x] Tách JavaScript lớn khỏi `index.html` thành bốn module nghiệp vụ, giảm mã nhúng và giữ nguyên chức năng.
- [x] Bổ sung router/catalog/style cho trang, giữ DOM module đã mount để không reset timer khi đổi trang.
- [x] Các nút chuyển HLV ↔ sân ↔ lưu điểm và chiến thuật → HLV dùng đúng route.
- [x] Nhật ký trận đứng trước báo cáo chiến thuật; điều khiển xóa điểm mẫu đưa sang Dữ liệu.
- [x] Cập nhật PWA precache, kiểm thử unit và Playwright.
- [x] Tài liệu kỹ thuật [ARCHITECTURE.md](ARCHITECTURE.md).

**Chưa nghiệm thu**
- [ ] Kiểm thử CI/browser thực tế trên iPhone/iPad/PC (URL sâu, Back, offline, PWA update).
- [ ] Đo tốc độ tải trang từng page để quyết định lazy-load các module nặng ở phiên bản kế tiếp.
- [ ] Kiểm thử chuyển luồng giữa HLV, timer, kết quả và sao lưu trên nhiều thiết bị.
- [ ] Chưa có server-side routing; dùng query routing phù hợp GitHub Pages, không chia thành nhiều bản HTML độc lập.

**Ưu tiên V3.5:** kiểm thử giao diện thực tế và cải thiện performance/lazy loading trước khi tăng giáo trình 4.0–5.0.

### V3.5 Beta – Page Loading Performance

- [x] Không tải đồng loạt JS của cả 7 trang từ `index.html`; bộ khởi động chỉ còn 5 script.
- [x] Dynamic lazy-loading của từng trang với kiểm soát thứ tự phụ thuộc và tái sử dụng module.
- [x] Khởi tạo an toàn khi JS được tải sau `DOMContentLoaded`.
- [x] Chỉ yêu cầu `tactical-insights.css` và `training-evaluation.css` ở các trang sử dụng.
- [x] Hoãn font tải ngoài mà vẫn có font hệ thống dự phòng.
- [x] SW precache 14 tài nguyên lõi; cache script/style của trang sau khi đã truy cập.
- [x] Thêm bảng đo thời gian nạp module cho từng trang trong Dữ liệu, chỉ đo trên thiết bị.
- [x] Mở rộng test Node và Playwright để phát hiện tải trùng/lỗi luồng đa trang.
- [ ] Xác nhận GitHub Actions, WebKit/Chromium và kết quả iPhone/iPad thực.
- [ ] Đo Lighthouse/LCP/CLS/INP khi online và sau cache; so sánh với V3.4.
- [ ] Tối ưu tiếp HTML/DOM và kết hợp/giảm tệp nhỏ dựa trên số liệu thực tế.

**Thỏa hiệp offline:** trang chưa được mở online có thể chưa đủ module để hoạt động offline. Chi tiết trong [PERFORMANCE.md](PERFORMANCE.md).

### V3.6 beta – Đo tốc độ hiển thị và bảo đảm asset mới

- [x] Dùng PerformanceObserver cho FCP/LCP/CLS/interaction latency ước tính (khi trình duyệt hỗ trợ).
- [x] Đo thời gian route SPA tới khung hình sau khi module hoàn tất, tách khỏi số liệu lần mở trang đầu.
- [x] Nâng trang Dữ liệu thành dashboard hiệu năng cục bộ; không gửi telemetry.
- [x] Gắn version query `v=3.6.0` cho boot JS/CSS và các module tải theo trang.
- [x] Cập nhật cache PWA V3.6 để giảm nguy cơ script/CSS cũ sau deploy.
- [x] Bổ sung kiểm thử Node `tests/web-vitals.test.js` và browser route metrics.
- [ ] Nghiệm thu thực tế WebKit/Chromium, iPhone/iPad và kiểm tra nâng cấp PWA.
- [ ] Đo Lighthouse/Core Web Vitals để có baseline thực tế trước khi công bố cải thiện tốc độ.
- [ ] Tối ưu HTML/DOM và request mạng tiếp theo dựa trên báo cáo, không phỏng đoán.

- [x] Bổ sung tối ưu thực tế: bỏ `advanced.css` khỏi đường tải trang Tổng quan; chuyên trang mới tải khi cần, không nạp trùng.

### V3.7 Beta – Lazy HTML fragments & DOM reduction

- [x] Tách 12 khối giao diện chuyên môn ra khỏi `index.html` thành sáu mảnh HTML độc lập theo trang.
- [x] Giảm HTML khởi động ~42% về số ký tự; không nhầm với mức tăng hiệu năng thực tế.
- [x] Tải và kiểm tra fragment trước khi chạy JavaScript UI, không khởi tạo trùng.
- [x] Duy trì DOM/state khi Back/Forward và chuyển trang; cuộn đến deep link sau khi fragment có mặt.
- [x] Giữ module dùng chung và menu cố định bốn mục trên PC/iPad/iPhone.
- [x] Cache fragment theo lượt truy cập online; cập nhật phiên bản tài nguyên `3.7.0`.
- [x] Kiểm tra unique ID và mapping trang; bổ sung test Node/Playwright cho thiết bị responsive.
- [ ] Xác minh GitHub Actions/Chromium/WebKit chạy thành công.
- [ ] Kiểm thử offline/cache migration PWA V3.6 → V3.7 và dữ liệu cũ trên iPhone/iPad thật.
- [ ] Đo Lighthouse/TTFB/LCP/CLS/INP và thời gian route trước/sau để có số liệu hiệu năng thực.

**Ưu tiên V3.8:** tối ưu module DOM có chi phí dựng lớn dựa vào số liệu đo thật, kiểm tra tiếp sao lưu và cập nhật PWA.

### V3.8 Beta – Device profile benchmark, render optimization, PWA migration

- [x] Bộ benchmark tự động cho 4 profile màn hình, nhãn giả lập, có artifact JSON.
- [x] Giảm dựng lại DOM không cần thiết ở Học viện; dashboard cập nhật biểu đồ theo lô.
- [x] Nâng phiên bản PWA và bổ sung kiểm thử nâng cấp cache từ V3.6/V3.7.
- [x] Thêm test/CI cho thời gian tải và offline sử dụng trang đã cache.
- [ ] Xác nhận toàn bộ GitHub Actions chạy thành công trong Chromium/WebKit; sửa nếu phát hiện lỗi.
- [ ] Chạy benchmark thiết bị vật lý iPhone/iPad/PC và lưu số liệu trước–sau.
- [ ] Dùng kết quả thực tế để quyết định bước tối ưu tiếp theo (DOM, CSS, hydration).

### V3.9 Beta – Khắc phục CI và ổn định PWA

- [x] Đọc log GitHub Actions V3.8, xác nhận 54/55 unit tests đạt; lỗi duy nhất đến từ phép chờ 2 khung hình không xác định trong test Web Vitals.
- [x] Đổi test Web Vitals sang chờ điều kiện hoàn thành có deadline thay vì đợi số lượt event-loop cố định.
- [x] Giữ tài nguyên JS/CSS phiên bản cố định trong cache, không ghi đè ngầm bằng byte của release khác.
- [x] Nâng tên cache, URL tài nguyên và version package lên 3.9.0.
- [x] Đồng bộ các kiểm thử PWA/browser với phiên bản mới.
- [ ] Xác nhận CI V3.9 hoàn tất; sửa các lỗi browser nếu kết quả phát sinh.
- [ ] Chạy nghiệm thu trên iPhone/iPad thật, kiểm tra offline sau cập nhật, theo dõi Core Web Vitals.

**Trạng thái:** mã nguồn đã cập nhật, các workflow mới đang được GitHub Actions xử lý. Không công bố tốc độ cải thiện khi chưa có benchmark thành công.

### Kiểm tra CI V3.9 – 28/10/2026

Từ GitHub Actions run 40638439251: bước Node unit test đã đạt; Chromium/WebKit responsive còn lỗi. Các lỗi đã xác định gồm (1) kế hoạch được chọn ở HLV trước khi module Trên sân tải xong nên player không nhận kế hoạch; đã sửa bộ tải bằng cách phát lại sự kiện `pickleup:plan-selected` sau khi module Court sẵn sàng; (2) test page-fragments còn kiểm tra URL HTML phiên bản 3.7.0 dù runtime là 3.9.0; đã đồng bộ; (3) test lưu lượt tập chưa kiểm tra player sẵn sàng trước khi thao tác. CI mới được kích hoạt và phải chờ kết quả từ GitHub trước khi đánh dấu hoàn thành. Không xem 98 bài browser đã qua là toàn bộ suite đạt.

### V3.9 Stable – Đóng gói phát hành

- [x] CI trước phát hành trên commit `ea862e9f4`: unit và Chromium/WebKit responsive đều thành công.
- [x] Version `3.9.0`, sửa cache-first cố định cho tài nguyên phiên bản, thêm regression test SW.
- [x] Release notes và hướng dẫn nâng cấp.
- [ ] Xác nhận CI xanh sau toàn bộ các commit đóng gói bản Stable.
- [ ] Nghiệm thu PWA trên thiết bị iPhone/iPad vật lý.

### Xác nhận CI Node.js 24 – 28/10/2026

Lượt [GitHub Actions #40643096905](https://github.com/ndlong78/Pickleball/actions/runs/40643096905) ở commit `d28ce9a5e8d` đã **SUCCESS**: xác nhận Node.js 24, cài browser, JavaScript unit test và Playwright responsive đều thành công. Các commit tiếp theo chỉ thay đổi tài liệu cấu hình phát hành; chưa có phép đo iPhone/iPad vật lý. Phiên bản package `3.9.0`, service worker `pickleup-shell-v3-9-stable`.

### V4.0 Beta – Trải nghiệm học tập có tính liên tục

- Học viện ghi nhớ bài học được chọn gần nhất bằng `pickleup_academy_last_lesson_v4` (localStorage), tự khôi phục khi quay lại hoặc tải lại trang.
- Thanh tiến độ hiển thị số giáo án đã có kết quả hợp lệ (điểm 0–20) trên tổng 80 bài; không tự nhận là đã thành thạo hoặc đã hoàn thành kỹ thuật.
- Nút **Tiếp tục bài gần nhất** và **Bài chưa hoàn thành tiếp theo** dùng dữ liệu Học viện hiện có, không làm mất hoặc di chuyển dữ liệu điểm cũ.
- Giao diện responsive có nút mục tiêu chạm ít nhất 44px; Playwright có test trải nghiệm Học viện ở 390/820/1440px.
- PWA shell và asset lên `4.0.0-beta.1`, tách cache khỏi V3.9 Stable.
- Trạng thái: Beta; cần kiểm tra CI trên commit mới và nghiệm thu iPhone/iPad thật trước khi gọi Stable.

### V4.1 Beta – Thực hành theo từng bước

- [x] Mỗi giáo án Học viện có checklist sáu bước: khởi động, ba bài tập, kiểm tra, thả lỏng.
- [x] Tiến độ checklist lưu trong `pickleup_academy_steps_v41`, độc lập với điểm `/20` tại `pickleup_academy_v2`.
- [x] Hỗ trợ bỏ đánh dấu và làm lại checklist của riêng giáo án hiện tại mà không xóa điểm.
- [x] Thêm kiểm thử Playwright cho 390px, 820px và 1440px; kiểm tra lưu, khôi phục và reset.
- [x] Version `4.1.0-beta.1`, cache PWA riêng.
- [ ] Xác nhận CI V4.1 trên commit mới và nghiệm thu thiết bị thật.

### V4.2 Beta – Chế độ luyện tập tập trung

- [x] Học viện: bật/tắt chế độ hiển thị một bước tại một thời điểm, đọc hướng dẫn và chuyển bước trước/sau.
- [x] Ghi nhớ bước hiện tại theo từng giáo án với `pickleup_academy_focus_v42`.
- [x] Đánh dấu hoàn thành từ chế độ tập trung đồng bộ checklist V4.1 mà không sửa điểm đánh giá `/20`.
- [x] Tối ưu nút chạm cho điện thoại, máy tính bảng và PC; bổ sung bài test responsive V4.2.
- [x] Phiên bản `4.2.0-beta.1`, service worker cache riêng `pickleup-shell-v4-2-focus`.
- [ ] Xác nhận CI trên commit đóng gói cuối cùng và kiểm thử thực tế trên điện thoại.

### V4.2 Stable – Phát hành

- [x] Node.js 24 CI beta xanh: #40653222296.
- [x] Đồng hồ từng bước, tạm dừng khi ẩn trang, chuyển bước có xác nhận thủ công.
- [x] Chốt package v4.2.0, tách PWA cache stable và cập nhật hồi quy.
- [x] [Release notes](docs/releases/RELEASE_V4.2.0.md).
- [ ] Xác nhận CI của chính commit Stable cuối cùng.
- [ ] Nghiệm thu thực tế iPhone/iPad PWA offline.

### V4.3 Beta – Gợi ý luyện tập theo điểm thực tế

- [x] Gợi ý kỹ năng điểm thấp nhất dựa trên kết quả Học viện đã lưu, hoặc bài khởi đầu khi chưa có điểm.
- [x] Mở giáo án đề xuất ngay trên Học viện, không thay đổi dữ liệu điểm.
- [x] Thêm kiểm thử đề xuất theo dữ liệu và tình huống chưa có dữ liệu.
- [x] Version `4.3.0-beta.1` và cache PWA riêng, đồng bộ kiểm thử phiên bản.
- [ ] Xác nhận CI trên commit mới; chưa nghiệm thu iPhone/iPad vật lý.

### V4.4 Beta – Lịch sử và xu hướng kết quả Học viện

- [x] Lưu tối đa 500 lượt kiểm tra Học viện trong `pickleup_academy_history_v44` (không ghi đè điểm mới nhất V4.3).
- [x] Tính trung bình tối đa 3 lượt gần nhất theo cùng kỹ năng và cùng cấp độ, hiển thị biến động điểm khi có từ 2 lượt.
- [x] Không giả định lịch sử cho điểm cũ chỉ có một bản ghi; vẫn gợi ý từ dữ liệu V4.3 trước đây.
- [x] Sao lưu và khôi phục trường `academyHistory` với kiểm tra dữ liệu, giữ tương thích file backup cũ.
- [x] Unit tests cho giới hạn dữ liệu, trường hợp giảm/tăng điểm và phân loại cấp độ; Playwright 390px/820px/1440px.
- [x] Chạy unit tests trước khi cài browser, hủy các CI cũ bị phiên bản mới thay thế.
- [ ] Đạt CI của commit cuối cùng và kiểm thử PWA thực tế trên thiết bị.

### V4.5 Beta – Skill Insights trên trang Tiến bộ

- [x] Biểu đồ tối đa 12 lượt theo từng kỹ năng và cấp độ (không trộn độ khó cấp độ).
- [x] Chỉ tính biến động xu hướng từ các lượt kiểm tra lặp lại **cùng giáo án**, tối đa 6 lượt để tránh so sánh các bài khác nhau.
- [x] Bộ lọc cấp độ và kỹ năng, tóm tắt số lượt, điểm trung bình và chiều hướng thay đổi.
- [x] Gợi ý điều chỉnh thực hành với dữ liệu ít, giảm điểm, ổn định hoặc cải thiện.
- [x] Liên kết về Học viện và tiếp tục đúng giáo án được đề xuất.
- [x] Giữ nguyên localStorage V4.4 và xử lý một điểm V4.3 cũ mà không giả định xu hướng.
- [x] Node.js 24 unit tests + Playwright Chromium/WebKit ở 390/820/1440 px.
- [x] CI commit V4.5 cuối: [GitHub Actions #40668170539](https://github.com/ndlong78/Pickleball/actions/runs/40668170539) — success (Node.js 24, Unit, Chromium, WebKit).
- [ ] Nghiệm thu PWA trên iPhone/iPad vật lý và thử offline.

**Giới hạn:** Điểm từ bài khác nhau không phản ánh trực tiếp tiến bộ kỹ năng; nhận định chiều hướng chỉ từ cùng bài kiểm tra, tốt nhất thực hiện trong điều kiện tương tự.

### V4.5 Stable — Skill Insights (28/10/2026)

- [x] Bộ lọc cấp độ / kỹ năng / giáo án riêng; biểu đồ chỉ hiển thị lượt của cùng một giáo án, tránh gây ngộ nhận khi xem các bài khác độ khó.
- [x] Số lượt tổng hợp theo kỹ năng, trung bình theo giáo án, biến động tối đa 6 lần gần nhất cùng bài; giữ một kết quả legacy duy nhất nếu chưa có lịch sử mới.
- [x] Phản hồi theo dữ liệu thực tế, điều hướng luyện lại bài và giao diện responsive.
- [x] Tăng coverage unit + Playwright cho bộ lọc bài, trộn bài, dữ liệu cũ; Node.js 24 và CI pull request.
- [ ] Xác minh CI của nhánh stable và kiểm thử PWA thực tế trên iPhone/iPad ở chế độ offline.
- [ ] Huấn luyện viên xác nhận điều kiện kiểm tra 20 lượt tương đương giữa các phiên tập.

### V4.6.0 — Weekly Goals & Progress (28/10/2026)

- [x] Mục tiêu tùy chỉnh 1–5 ngày/tuần, cấp độ huấn luyện; lưu trên thiết bị.
- [x] Biểu đồ số ngày có ghi kết quả trong 8 tuần, gộp trùng ngày; lọc lượt có ngày tương lai bất thường.
- [x] Gợi ý bài theo mức giảm trong cùng bài, mục tiêu của bài, hoặc chưa có dữ liệu; không suy diễn rating.
- [x] Giữ nguyên dữ liệu V4.5 và tích hợp backup/restore tương thích ngược (optional weeklyGoal).
- [x] Unit & Playwright test bổ sung, Node.js 24, PWA version 4.6.
- [ ] Kiểm thử PWA offline và tương tác trên thiết bị iPhone/iPad thực, xác nhận bài tập với HLV.

### V4.7.0 — Smart Weekly Plan (28/10/2026)

- [x] Phân bổ 1–5 buổi gợi ý trong tuần theo lịch Thứ Hai–Chủ nhật; có ít nhất hai ngày nghỉ với mục tiêu tối đa.
- [x] Bài ưu tiên theo lịch sử cùng giáo án, xen kỹ năng khi có lựa chọn; xem/tiếp tục bài qua Học viện.
- [x] Tùy chọn thời lượng 20/30/45/60 phút và tuần nhẹ, tự động tính phần khởi động/kỹ thuật/kiểm tra/thả lỏng.
- [x] Lưu dữ liệu độc lập V4.7 và sao lưu/khôi phục optional, không ghi đè V4.6.
- [x] Thêm unit & browser regressions, nâng PWA cache và Node.js 24 CI.
- [ ] Thử trên sân và kiểm tra PWA thực tế iPhone/iPad (đặc biệt offline và khôi phục).

### V4.8.0 — Manual check-ins & Codex guardrails (29/10/2026)

- [x] Phân biệt lịch dự kiến, ngày có điểm kiểm tra và ngày người dùng xác nhận đã tập.
- [x] Ghi số phút thực tế, đánh dấu bỏ qua hoặc xóa ghi nhận, không cho điểm danh trước ngày tập.
- [x] Tổng hợp 8 tuần theo xác nhận thủ công, không đếm trùng nhiều lượt ghi điểm trong ngày.
- [x] Backup/restore mở rộng tùy chọn có validation; giữ nguyên dữ liệu V4.6/V4.7.
- [x] `AGENTS.md` hướng dẫn Codex tuân thủ kiến trúc, Node 24 CI và kiểm soát phát hành.
- [ ] Kiểm thử thực địa và PWA cài trên iPhone/iPad thật; không suy từ automation.

### V4.9.0 — Plan vs actual, 8-week manual check-in trends (29/10/2026)

- [x] Số ngày xác nhận tập / mục tiêu tuần, khớp với lịch đã đến, ngoài lịch và số phút thực tế.
- [x] Biểu đồ 8 tuần chỉ dùng trạng thái V4.8 do người dùng xác nhận; ngày chưa ghi nhận không tự coi là bỏ tập.
- [x] Gợi ý điều chỉnh không tự thay đổi dữ liệu, tối thiểu 3 trong 4 tuần hoàn tất có xác nhận.
- [x] Gắn nhãn đối chiếu lịch sử với mục tiêu *hiện tại*, không tuyên bố có lịch mục tiêu từng tuần của quá khứ.
- [x] Thêm logic test và browser test responsive, đồng bộ PWA cache 4.9.0.
- [ ] QA trên iPhone/iPad thật và kiểm tra PWA đã cài qua nhiều lần nâng cấp.

### V5.0.0 — Unified training journey (29/10/2026)

- [x] Trang Hành trình độc lập, lazy-loaded, điều hướng trên PC, iPad, iPhone, URL sâu.
- [x] Sáu bước liên kết đánh giá, mục tiêu, Học viện, đồng hồ, xác nhận thực tế và báo cáo.
- [x] Chọn/tiếp tục giáo án từ dữ liệu đã lưu; phân biệt đồng hồ Học viện với chế độ trên sân có giáo án cá nhân.
- [x] Xác nhận, bỏ qua, xóa buổi tập ngày hôm nay dùng khóa V4.8; không tự cộng điểm /20 thành buổi đã tập.
- [x] Bảo toàn lịch sử và backup; nâng PWA 5.0.0, bổ sung Node 24 + WebKit/Chromium tests.
- [ ] Nghiệm thu offline PWA trên iPhone/iPad thực và kỹ thuật tập luyện ngoài sân.

### V5.1 — Sau buổi tập

Hành trình hiển thị tóm tắt sau xác nhận thủ công hôm nay: số phút thực tế, giáo án gắn với bản ghi và số ngày/phút trong tuần so với mục tiêu hiện tại. Bản ghi không có lessonId được ghi rõ chưa có giáo án, không suy đoán từ lựa chọn mới. Đạt mục tiêu tuần, chế độ nhẹ hoặc buổi từ 60 phút ưu tiên hồi phục; có điểm cùng bài hôm nay thì xem kết quả; còn lại chuẩn bị lịch kế tiếp. Tóm tắt giữ qua reload, cập nhật khi sửa và ẩn khi bỏ qua/xóa. Không thêm storage key/schema, không tự xác nhận từ đồng hồ/điểm.

V5.1 đã merge/deploy ở #9. Đến #22, mã Auth/importer, source UI mục tiêu/check-in và nền event sync đã merge; các mốc tiếp theo/gates được theo dõi ở đầu roadmap và [bản rà soát V6](docs/V6_PROGRESS_REVIEW.md). Auth bật sau #36, bốn flags dữ liệu vẫn tắt, chưa cloud pilot; kiểm thử tự động không thay thế QA iPhone/iPad/Android thật.

**Backup guest sau audit #41:** validate toàn bộ V1, phần vắng mặt giữ nguyên/null xóa rõ ràng, journal trước ghi và recovery trước feature reads; quota/conflict chưa an toàn thì giữ dữ liệu và dừng. Raw rescue18 key không phụ thuộc quét khóa lạ. Không backup/restore cloud hoặc Auth; xem [hợp đồng và giới hạn](docs/GUEST_BACKUP_SAFETY.md).
