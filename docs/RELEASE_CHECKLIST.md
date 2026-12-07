# PickleUp — RELEASE CHECKLIST & CODEX WORKFLOW (V5.x)

**Hiện hành — 12/11/2026:** main `6e22b1f` /5.17.0 sau #46 đã merge; UI/Pages/Cloudflare success cùng SHA, logs UI sạch. [PR5b2d1/V5.19.0](RESTORE_PREVIEW_PR5B2D1.md) bổ sung đối chiếu tệp cứu hộ với cache hiện tại và danh sách việc cần kiểm trước khôi phục; đang PR, chưa merge/deploy. Chỉ đọc, chưa restore/replay/ghi đè, giữ IDB3/SQL/Auth/signup và dữ liệu khách. Các mốc thấp hơn là lịch sử.


**Bản vá sau audit #41 (đang PR, chưa áp dụng Managed):** migration7 `20261111000100` thêm first-epoch legacy guard; user đã có head phải dùng writer fenced cho8 kind, profile PR1a giữ nguyên. Source có7 migrations/17 bảng/10 public RPC; staging operator trước đó mới xác nhận6/16/10. [Hợp đồng, giới hạn và SQL Editor6→7](LEGACY_EPOCH_GUARD.md). Các mốc sáu migrations dưới đây là baseline lịch sử, không phải bộ upgrade mới.

**Rà soát sau #41 — 11/11/2026:** main `1f6ecd9` /5.15.0 có UI post-merge557 pass/1 flaky, chưa đạt release sạch dù Pages/backend success. Bản vá5.15.1 chặn Auth ngoài staging/local backend, đóng signup frontend, sửa readiness và khóa dependency CI; đang PR, chưa merge/deploy. [Đánh giá và việc còn lại](REVIEW_SAFETY_2026_11.md).

**Căn cứ:** [`../AGENTS.md`](../AGENTS.md) (quy tắc hiện hành theo rule ID; quyết định tại [`decisions/`](decisions/README.md); bài học tại [`LESSONS_LEARNED.md`](LESSONS_LEARNED.md)), [`PRODUCT_SPEC.md`](PRODUCT_SPEC.md), [`ENGINEERING_STANDARDS.md`](ENGINEERING_STANDARDS.md). Quy trình này áp dụng cho feature, bugfix, performance và thay đổi tài liệu. **Đừng tự tuyên bố Stable từ việc code đã viết hoặc workflow có trạng thái xanh nhưng còn flaky.**

**V6:** đọc thêm [tiến độ hiện hành](V6_PROGRESS_REVIEW.md), [kiến trúc và PR gates](ARCHITECTURE_V6_DATABASE.md), [migration/backend CI runbook](MIGRATION_RUNBOOK.md), [dictionary](DATA_DICTIONARY.md), [threat model](THREAT_MODEL.md). PR0 là mốc tài liệu lịch sử; backend workflow đã chạy Supabase local, REST và Auth thật từ các PR triển khai. Main sau #37 có Academy device state, Court checkpoint, cứu hộ bảy stores và preview tệp chỉ đọc; backend/UI/Pages cùng merge SHA sạch theo progress. [Hướng dẫn staging](SUPABASE_STAGING_DEPLOYMENT.md) chuẩn bị operator trên dữ liệu giả; [bằng chứng ngày 09/11](STAGING_AUTH_VERIFICATION.md) ghi nhận OTP/login/kiểm dữ liệu riêng, restore và logout hai tab do owner xác nhận, chưa đủ A/B/expiry/SMTP/pilot. Sau #39/main6cfec8d, Auth bật và sync mục tiêu/check-in chỉ opt-in trên staging; importer/activity/plan còn tắt. Bản sửa5.14.1 giữ các gate này, kiểm stale success sau queue mới cùng tab/qua tab khác và upgrade từ5.14.0. Phải có CI HEAD mới sạch trước ready review. Evidence local không thay staging/production hoặc QA thật. Giữ gate Node24/browser, không reset/test trên production; merge theo [MERGE-01]–[MERGE-03] trong `AGENTS.md` ([ADR-0003](decisions/0003-auto-merge.md)); quyền staging không suy thành quyền production.

**PR6b/V5.15.0:** thêm gate matrix shared helper, default-off/preview/key/project/query, giữ link PR6a, entry đầy đủ reload và independent consents; fresh-browser reads dùng mock/native IDB và phiên Auth thật chỉ RAM riêng biệt. Giữ node/browser/Workers/backend gates; source mới chỉ nghiệm thu dữ liệu giả. [Hợp đồng](STAGING_ACCOUNT_PR6B.md).

Playwright CI bật `failOnFlakyTests`: một ca chỉ qua sau retry vẫn làm job thất bại và giữ failure report. Countdown Học viện đợi lazy module sẵn sàng, dùng font hệ thống trong fixture; ca font mạng chậm kiểm riêng, không bỏ. WebKit countdown390 còn chạy lặp10 lần với retries=0; không tăng timeout hoặc giảm assertions để xanh.

## 1. Trước mỗi nhiệm vụ: evidence thực tế

1. Đọc `main` **HEAD SHA**, `package.json` version, PR mở, commit gần nhất, CI/Pages jobs mới nhất. Không đoán phiên bản theo lịch sử hội thoại.
2. Đọc source, tests, các tệp tài liệu liên quan; xác định **kiểu thay đổi**: code/product/UI, PWA/cache, data/schema, test/CI, tài liệu thuần.
3. Viết scope nhỏ, acceptance criteria, ảnh hưởng tới 9 route, localStorage/backup, offline, devices và khả năng rollback.
4. Tạo nhánh từ HEAD mới nhất `feature/vX.Y-description`, `fix/description` hoặc `docs/description`. Không sửa trực tiếp `main`, không force-push hoặc ghi đè nhánh người khác.
5. Với “hãy tiếp tục” và tác vụ trong phạm vi cho phép, chủ động thực hiện mà không yêu cầu xác nhận mọi bước nhỏ; **cần phê duyệt** khi thay đổi kiến trúc nền, cloud/chi phí, dữ liệu nhạy cảm, xóa dữ liệu hoặc thao tác khó đảo ngược.

**Doc-only exception:** nếu chỉ sửa Markdown như `AGENTS.md` hoặc `docs/*.md` và không thay đổi executable behavior, **không** tăng `package.json` version, `PICKLEUP_BUILD`, `?v=` hoặc tên PWA cache. Kiểm tra chính tả/liên kết/tên module/điều khoản, chạy PR CI hiện hữu; không tạo commit rỗng chỉ để kích hoạt CI.

## 2. Implementation & kiểm thử trước PR

- Tách business logic và UI đúng kiến trúc, validate dữ liệu, có trạng thái loading/empty/error/success khi phù hợp.
- Không thay storage key/schema hoặc xóa dữ liệu cũ khi chưa có migration và test tương thích. Check-in thủ công phải tách lịch và điểm.
- Đừng tự thêm framework/backend, khởi tạo dữ liệu giả thành data thật hoặc bơm tải vào Home.
- Nếu đổi UX, test ít nhất **390 / 820 / 1180 / 1440 px** (và 320 px khi hợp lý); cả route trực tiếp, Back/Forward, reload, safe-area/touch và keyboard focus.
- Kiểm tra cùng bài/cấp độ/điều kiện khi đánh giá tiến bộ; không quảng bá điểm /20 là DUPR.

**Lệnh chuẩn (trong môi trường Node.js 24):**

```bash
npm install --no-audit --no-fund
npm run test:unit
npx playwright install --with-deps chromium webkit
npm run test:responsive
```

CI chính thức: [`.github/workflows/responsive.yml`](../.github/workflows/responsive.yml) dùng `actions/setup-node` Node 24, Node built-in test runner và Playwright Chromium/WebKit. Khi môi trường đã có browsers/deps, chỉ cài phần còn thiếu. Không dùng số test cố định từ bản cũ làm chuẩn: **lấy số liệu thực từ run log và đúng commit SHA**. Từ B6 (07/12/2026), bộ Playwright chạy 2 shard song song (`responsive-shard (1/2)`, `(2/2)`); check bắt buộc `responsive` chỉ xanh khi cả hai shard xanh. Số test của một commit là **tổng hai shard**; unit test và các bước kiểm WebKit lặp lại chia cho hai shard để thời gian gần bằng nhau.

## 3. Regression matrix — yêu cầu theo thay đổi

| Nhóm thay đổi | Unit | Browser | Extra evidence |
|---|---|---|---|
| Dữ liệu / backup | Trường hợp hợp lệ, thiếu, hỏng, giới hạn, duplicate; migration trước/sau | Lưu → reload → import/restore | Không mất dữ liệu thật; dữ liệu cũ giữ nguyên |
| Mục tiêu / weekly plan | Tuần bắt đầu Thứ Hai, ngày địa phương, leap day, tháng/năm, 1–5 ngày, gentle | Tạo/sửa mục tiêu; lịch 7 ngày | Không tính ngày tương lai là bỏ tập |
| Attendance V4.8 | `done`/`skipped`/`clear`; phút 5–180; một entry/ngày; max 1095 | Check-in → reload → sửa/xóa; thiết bị nhỏ | Điểm/timer/lịch không tự tăng `done` |
| Plan vs Actual V4.9 | Phân biệt planned/actual/missing; off-plan; 8 tuần; target hiện tại | Vẽ biểu đồ và cập nhật realtime | Không bịa historical goal snapshots |
| Journey V5.0 | Next action; optional assessment; resume đúng lesson level; true plan routing | Journey → Academy/Coach/Court → Back; check-in | Không trộn đồng hồ Học viện với Trên sân |
| Điều hướng / layout | Catalog section uniqueness, loader dependency order | Direct URL, Back, menu cố định, iPhone/iPad/desktop, overflow | Không reset timer/dữ liệu ngoài ý muốn |
| PWA / offline | Cache release-specific; asset version consistency | Install/upgrade từ cache cũ, reload, offline/re-online | Không mất localStorage; trang chưa cache có thông báo đúng |
| Performance | Logic không trở nên nặng không cần thiết | Benchmark cùng điều kiện trước/sau | Báo số đo, đừng suy đoán |
| Chỉ tài liệu | Link và tên chính xác; consistency với source | PR CI hiện hành không sửa ứng dụng | Không đổi version/cache không cần thiết |

**Không sửa test để che lỗi:** có thể sửa fixture/assertion sai với đặc tả và chỉ rõ lý do, nhưng không giảm độ phủ, bỏ browser, `skip` lỗi hoặc thay `expect` bằng điều kiện vô nghĩa chỉ để có màu xanh.

## 4. PR / CI / flaky rules

1. Mở Pull Request với mục tiêu, phạm vi, files, cảnh báo migration, test coverage, rủi ro và cách kiểm chứng.
2. CI PR phải **completed + conclusion=success** của đúng **`head_sha`** đang định merge; không chỉ dựa trên workflow cũ hoặc bản build trước.
3. Với test **failed**: đọc job logs/trace/screenshot, tái hiện khi có thể, sửa nguyên nhân gốc và chạy lại. **Không merge CI đỏ.**
4. Với **flaky** (một lần fail nhưng retry đạt): workflow có thể báo xanh, song **không phải clean run**. Ghi rõ test, engine, bước fail, xác định nguồn nondeterminism (thời gian, storage, async hydration, race, browser-specific); sửa hoặc có issue/risk record minh bạch. Không bỏ cảnh báo khỏi báo cáo chỉ vì job success.
5. Ví dụ bài kiểm thử V4.6 trên WebKit từng cho `#wgDays` = 3 sau reload thay vì 2 và đạt sau retry trong đợt V5.0. Đó là **vấn đề cần tiếp tục điều tra**, không là bằng chứng rằng không có lỗi.
6. Chỉ merge khi các gate bắt buộc của PR đạt, trạng thái mergeable rõ và không có blocker chưa xử lý. **Không dùng retry che lỗi nghiêm trọng về dữ liệu.**

## 5. Versioning & release gates

Áp dụng Semantic Versioning **theo tinh thần tương thích**: PATCH cho sửa lỗi/chi tiết tương thích và việc nội bộ/staging sau cờ, MINOR chỉ cho tính năng **người dùng thấy** ([PWA-03], [ADR-0008](decisions/0008-versioning-cadence.md)); MAJOR cho thay đổi hợp đồng lớn hoặc mốc sản phẩm được quyết định có chủ đích. **Không coi MAJOR là lý do cho phép phá vỡ dữ liệu**, cũng không tự ép một mốc UX tương thích thành migration phá vỡ.

**Khi release ứng dụng**, đồng bộ:
Dùng `npm run bump -- patch --summary "…"` (hoặc `minor`; MAJOR chỉ qua `--to`) để sửa đồng loạt các vị trí dưới đây, thêm mục CHANGELOG, cập nhật dòng phiên bản ở README và tạo khung release notes khi là MINOR. Script từ chối khi so với `origin/main` không có file chạy trên trình duyệt nào đổi ([PWA-03]); `--dry-run` để xem trước, `--check` để kiểm. ROADMAP vẫn cập nhật tay.
- `package.json` `version`, `window.PICKLEUP_BUILD` trong `index.html`;
- tất cả asset `?v=` trong shell/service worker;
- `sw.js` release cache name;
- tests cache/version/upgrade và testMatch nếu có suite mới;
- `CHANGELOG.md` có mục mới ở đầu; `README.md`, `ROADMAP.md` (phiên bản hiện hành) đúng nội dung triển khai; bản MINOR có `docs/releases/RELEASE_VX.Y.0.md`, bản PATCH không cần tệp riêng ([PWA-03]).

**Release gate:**
1. PR CI đúng SHA xanh và kiểm thử/đánh giá không còn blocker.
2. Merge có bảo vệ expected SHA, không ghi đè thay đổi khác.
3. Kiểm tra `main` HEAD SHA == merge SHA; kiểm tra code/version đúng.
4. **Code push**: kiểm tra CI `main` và GitHub Pages **cùng merge SHA**; nếu fail điều tra/phục hồi. 
5. **Docs-only push**: `responsive.yml` có **push path filters** không bao gồm `AGENTS.md` và `docs/**` ở trạng thái V5.0.0; do đó **không có main CI mới là điều bình thường**. PR CI vẫn chạy vì workflow lắng nghe `pull_request`. Đừng tuyên bố đã có main CI cho merge SHA nếu nó không chạy; chỉ kiểm tra run thực sự được tạo, trạng thái Pages nếu được kích hoạt, và nêu ngoại lệ tài liệu.
6. QA trên thiết bị **thật** (iPhone Safari / iPad Safari / Android Chrome, nếu có yêu cầu) và PWA đã cài phải được ghi tách biệt khỏi Playwright. Không nói “đã kiểm thử iPhone thật” khi chỉ là viewport mô phỏng.

Tất cả release notes phải nói rõ: **đã viết → unit pass → browser pass (và số flaky) → PR merge → deploy Pages → CI sau merge nếu workflow kích hoạt → field QA**. Không ghi kết quả không có bằng chứng.

## 6. Báo cáo sau nhiệm vụ (tiếng Việt)

Nêu rõ phạm vi và lý do, tệp thay đổi, branch/PR/commit URLs, đúng test counts pass/fail/flaky (nếu chưa chạy thì nói chưa chạy), trạng thái CI/Pages theo SHA, rủi ro và việc chưa kiểm chứng, một bước tiếp theo hợp lý. Không cần xin xác nhận cho mỗi chỉnh sửa nhỏ trong phạm vi; không hứa công việc chạy nền ngoài automation.

**Mục tiêu cuối cùng:** hệ thống có thể cải tiến liên tục mà vẫn giữ lịch sử thực, mô hình huấn luyện đáng tin, UX nhất quán, khả năng offline và hành vi CI minh bạch.


## Cập nhật PR5b2c1 / V5.13.0 — cứu hộ cache chỉ đọc

[PR5b2c1/V5.13.0](ACCOUNT_RESCUE_PR5B2C1.md) thêm cứu hộ toàn bộ cache account trên máy và kiểm tra tệp chỉ đọc; chưa restore/purge hoặc backup toàn cloud. Năm flags false, URL/key trống; [tiến độ/gates](V6_PROGRESS_REVIEW.md). Snapshot readonly một transaction trên records/outbox/conflicts/sync_cursor/import_receipts/device_state/metadata, đúng namespace đăng nhập. Giữ cả checkpoint Court/checklist/focus và metadata identity trước đây chưa được các exports cũ bao phủ. Không đọc guest/legacy_snapshots/Auth, không SQL/RPC hoặc tự replay. Credential/owner/size/JSON validation fail toàn bộ; SHA256 không là quyền restore. A→B/logout bỏ phản hồi và link cũ. Tệp plaintext riêng tư cần lưu ngoài browser. Chưa thay gate restore/purge/backup vận hành; policy target chưa là SLA.


## Deployment branch — PR #36

Chạy `python3 -m unittest scripts/test_static_host.py`; guest regression cần host `--guest-auth`, Auth-enabled tests vẫn có fixture/local server riêng. Kiểm URL/key công khai, cache5.13.0→5.13.1 và exact HEAD sạch, không skip hoặc nới timeout/retry. [Phạm vi/giới hạn](CLOUDFLARE_STAGING_PR36.md): cấu hình staging chưa là quyền merge main hoặc rollout production.

## Workers static deployment

Chạy `npm run check:cloudflare` (dry-run), `npm run test:cloudflare` (Workers runtime local) và regression hiện hữu; Playwright phục vụ bản build `dist` qua HTTP guest fixture. Không gọi đây là kiểm chứng Cloudflare edge hoặc Managed SMTP. [Hướng dẫn domain/build/config](CLOUDFLARE_WORKERS_STAGING.md). Không deploy trong GitHub PR workflow; owner merge/deploy riêng. Chỉ thay hạ tầng đóng gói, bytes runtime không đổi thì không bump app/PWA cache.

**Backup guest sau audit #41:** validate toàn bộ V1, phần vắng mặt giữ nguyên/null xóa rõ ràng, journal trước ghi và recovery trước feature reads; quota/conflict chưa an toàn thì giữ dữ liệu và dừng. Raw rescue18 key không phụ thuộc quét khóa lạ. Không backup/restore cloud hoặc Auth; xem [hợp đồng và giới hạn](GUEST_BACKUP_SAFETY.md).

## PR5b2c2b / V5.17.0 — UI dọn cache staging

Kiểm UI bốn viewport, /Pickleball/, export download fixture, pending/offline/cancel, A→B/hash đến muộn, extra/new tab chặn SDK, worker restart/expiry/malformed store, upgrade IDB2→3/PWA5.16.0, rollback quota và guest/B. Real GoTrue/Mailpit bổ sung product UI: OTP→private goal RPC→RAM rescue/ack→confirm→SDK logout→purge; read-only local PostgreSQL xác nhận row/revision còn nguyên sau logout. Đây không là Auth cloud/SMTP/field QA. CI đúng PR HEAD phải sạch trước ready. [Hợp đồng và giới hạn](CACHE_PURGE_UI_PR5B2C2B.md).

## Sau #45 — kiểm thử reload dọn cache

[Điều tra WebKit820](POSTMERGE_V5_17.md): disabled/hidden là markup mặc định, không chứng minh module đã khởi tạo. Test phải await `PICKLEUP_PAGE_LOADER.ensure('settings')` sau reload rồi xác nhận Auth guest và trạng thái purge guest trước khi đọc IDB. Fixture giữ việc chèn script repository ở820 tái hiện cửa sổ chưa thực thi module ngay cả khi SW đã cache bytes. CI thêm10 lượt WebKit820/retries0; failOnFlakyTests và mọi assertion bảo toàn dữ liệu giữ nguyên. Không tăng timeout/retry hoặc đổi runtime để chữa fixture.

## PR5b2d1 / V5.19.0 — đối chiếu trước khôi phục

Bổ sung compare core bảy stores, old snapshots1/2/3, canonical object order/array order, unknown keys, credentials/ownership/size và ACK không cấp quyền restore. Controller inspect chưa mở DB, compare explicit readonly, delayed A→B/storage failure clear state. Native mock UI bốn viewport/offline/no RPC/unchanged A/B/guest, unknown/XSS note/new invalid file/logout. Real Auth browser helper so file với private cache chỉ RAM và kiểm RPC/rows không đổi. CI HEAD Chromium/WebKit +50 lượt bổ sung, backend và Workers phải sạch; Managed/SMTP/field QA tách riêng. [Phạm vi, evidence và giới hạn](RESTORE_PREVIEW_PR5B2D1.md).
