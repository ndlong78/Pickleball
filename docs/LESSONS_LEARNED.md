# Lessons learned — bài học từ lỗi thật

Sổ bài học cho agent và người phát triển. Chỉ ghi lỗi **có bằng chứng** (commit, Actions run, tài liệu sự cố) và có giá trị phòng ngừa lâu dài. Không ghi suy đoán, không ghi lỗi một lần không có khả năng lặp lại. Đọc trước khi sửa vùng mã liên quan ([DOC-05] trong `AGENTS.md`).

Mẫu bắt buộc (`tests/agent-harness.test.js` kiểm tra đủ các trường):

```md
## LL-NNN: tiêu đề ngắn
- **Triệu chứng:** điều quan sát được
- **Nguyên nhân gốc:** cơ chế thật, không chỉ thông báo lỗi
- **Phòng ngừa:** quy tắc hoặc cách làm
- **Kiểm chứng:** test/workflow bảo vệ, hoặc "chưa có test" nếu là gap
- **Nguồn:** commit/PR/run/tài liệu
- **Trạng thái:** active | retired
```

## LL-001: Version PWA không đồng bộ giữa các file
- **Triệu chứng:** người dùng có thể nhận asset cũ từ service worker sau khi release; test offline kiểm cache tên cũ.
- **Nguyên nhân gốc:** version nằm ở nhiều nơi (`package.json`, `PICKLEUP_BUILD`, mọi `?v=`, tên cache trong `sw.js`, assertion trong test PWA) và được sửa tay.
- **Phòng ngừa:** khi bump version, sửa đủ mọi vị trí trong cùng commit; thay đổi chỉ tài liệu/test thì không bump.
- **Kiểm chứng:** `tests/release-consistency.test.js`, `tests/stable-pwa-cache.test.js`, `tests/v38-pwa-upgrade.spec.cjs`. Từ 30/11/2026: `scripts/bump-version.cjs` sửa đồng loạt theo danh sách file cố định; `tests/bump-version.test.js` chạy `check()` trên repo ở mọi PR.
- **Nguồn:** `docs/RELEASE_CHECKLIST.md` §5.
- **Trạng thái:** active

## LL-002: Test đọc dữ liệu trước khi lazy script của trang khởi tạo xong
- **Triệu chứng:** WebKit 820 `ReferenceError: Can't find variable: PickleUpLocalRepository` sau `page.reload()`, qua khi retry.
- **Nguyên nhân gốc:** trang Settings render markup (nút `disabled`, link `hidden`) trước khi lazy scripts chạy; chờ các thuộc tính đó không bảo đảm repository/controller/Auth đã có.
- **Phòng ngừa:** trong test, `await PICKLEUP_PAGE_LOADER.ensure('<page>')` và chờ trạng thái do controller tạo ra, không chờ thuộc tính có sẵn trong HTML. Không thêm sleep/timeout/retry.
- **Kiểm chứng:** CI chạy thêm 10 lượt WebKit 820 với retries=0 trước suite đầy đủ.
- **Nguồn:** `docs/POSTMERGE_V5_17.md`; `docs/REVIEW_SAFETY_2026_11.md` (Academy selection WebKit).
- **Trạng thái:** active

## LL-003: Service worker mới bị kẹt ở trạng thái waiting
- **Triệu chứng:** `v38-pwa-upgrade` thỉnh thoảng thất bại; cache cũ không được dọn.
- **Nguyên nhân gốc:** khi đã có worker điều khiển, worker mới gọi `skipWaiting()` trong install đôi khi vẫn ở `waiting` (khoảng 3/100 lượt cục bộ).
- **Phòng ngừa:** `pwa-client` gửi `PICKLEUP_SKIP_WAITING` tới worker đang waiting khi tải trang và sau mỗi lần install (giới hạn số lần). Đo tỷ lệ lỗi trước/sau thay vì đoán nguyên nhân.
- **Kiểm chứng:** `tests/pwa-client.test.js`, `tests/v38-pwa-upgrade.spec.cjs`.
- **Nguồn:** commit `cc74e79`.
- **Trạng thái:** active

## LL-004: Storage event của chính tab đến tài liệu sau reload
- **Triệu chứng:** ngay sau khi khôi phục V1 thành công và reload, page-loader báo "Dữ liệu đang chờ phục hồi an toàn" (Chromium, flaky).
- **Nguyên nhân gốc:** Chromium gửi storage event xóa journal bất đồng bộ; event có thể tới tài liệu đã reload của cùng tab, khiến tab coi phục hồi của chính nó là của tab khác.
- **Phòng ngừa:** đánh dấu phục hồi đã commit trong `sessionStorage` theo tab và bỏ qua echo. Với mọi logic đa tab dựa trên storage event, xét trường hợp event đến sau reload.
- **Kiểm chứng:** `tests/backup-v1.spec.cjs`, `tests/legacy-storage.test.js`.
- **Nguồn:** commit `0fb1f3b`.
- **Trạng thái:** active

## LL-005: Đổi câu chữ giao diện làm hỏng test chờ theo văn bản
- **Triệu chứng:** sau V5.35.0, test Auth thật và `auth.spec` không còn thấy trạng thái đã gửi mã.
- **Nguyên nhân gốc:** test chờ cụm `mã đã được gửi`; bản sửa câu chữ bỏ cụm đó.
- **Phòng ngừa:** trước khi sửa câu thông báo trạng thái, `grep` cụm cũ trong `tests/` và `scripts/test_auth_browser.cjs`; giữ cụm được test dùng hoặc sửa test trong cùng PR có nêu lý do.
- **Kiểm chứng:** `tests/auth.spec.cjs`, `npm run test:auth:browser`.
- **Nguồn:** commit `862b580`.
- **Trạng thái:** active

## LL-006: Hai `role=status` trong cùng panel làm locator mơ hồ
- **Triệu chứng:** locator `#accountPanel [role=status]` trong test purge/auth/real-Auth khớp hai phần tử.
- **Nguyên nhân gốc:** dòng trạng thái xóa tài khoản thêm `role=status` thứ hai vào `#accountPanel`.
- **Phòng ngừa:** mỗi panel chỉ một `role=status`; thông báo phụ dùng `aria-live`. Khi thêm vùng thông báo, `grep` locator đang dùng trong `tests/`.
- **Kiểm chứng:** `tests/account-delete.spec.cjs`, `tests/account-purge.spec.cjs`.
- **Nguồn:** commit `9fc94af`.
- **Trạng thái:** active

## LL-007: Xử lý nhiều khóa backup không fail-closed
- **Triệu chứng (phát hiện qua review):** import backup parse nhiều khóa trong một handler không có catch và ghi tuần tự; lỗi JSON/quota giữa chừng có thể để dữ liệu nửa cũ nửa mới.
- **Nguyên nhân gốc:** thiếu validate toàn bộ trước khi ghi và thiếu journal phục hồi.
- **Phòng ngừa:** validate toàn bộ tệp trước khi ghi; journal trước khi ghi và recovery trước khi feature đọc; khi quota/conflict chưa an toàn thì giữ dữ liệu và dừng.
- **Kiểm chứng:** `tests/backup-v1.test.js`, `tests/backup-v1.spec.cjs`.
- **Nguồn:** `docs/REVIEW_SAFETY_2026_11.md` (C1–C3), `docs/GUEST_BACKUP_SAFETY.md`.
- **Trạng thái:** active

## LL-008: Bước phụ chặn đường cứu hộ dữ liệu đã biết
- **Triệu chứng (phát hiện qua review):** `capture` gọi `discover` dù chỉ xuất 18 khóa đã biết; lỗi liệt kê khóa lạ chặn cả cứu hộ.
- **Nguyên nhân gốc:** gộp bước tùy chọn (khám phá khóa lạ) vào đường bắt buộc (cứu dữ liệu đã biết).
- **Phòng ngừa:** đường cứu hộ dữ liệu đã biết không phụ thuộc bước tùy chọn; bước tùy chọn lỗi thì degrade có cảnh báo.
- **Kiểm chứng:** `tests/rescue-core.test.js`.
- **Nguồn:** `docs/REVIEW_SAFETY_2026_11.md` (R1).
- **Trạng thái:** active

## LL-009: Push chỉ tài liệu không tạo CI trên `main`
- **Triệu chứng:** sau merge PR tài liệu, không có run `Responsive UI checks` cho merge SHA.
- **Nguyên nhân gốc:** `responsive.yml` có push path filters không gồm `AGENTS.md`/`docs/**`; PR CI vẫn chạy vì `pull_request`.
- **Phòng ngừa:** với PR tài liệu, lấy bằng chứng từ CI PR; báo rõ main không có run mới, không tuyên bố đã có.
- **Kiểm chứng:** chưa có test; quy tắc [MERGE-03].
- **Nguồn:** `docs/RELEASE_CHECKLIST.md` §5.
- **Trạng thái:** active

## LL-010: Khôi phục dữ liệu phải tắt trigger, nếu không ledger epoch bị ghi trùng
- **Triệu chứng:** nạp `auth.sql` + `data.sql` vào DB mới mà không `SET session_replication_role = replica` thì lỗi `duplicate key value violates unique constraint "epoch_ledger_pkey"`.
- **Nguyên nhân gốc:** trigger `capture_first_write_epoch` (AFTER INSERT trên `pickleup_private.sync_heads`) tự ghi ledger, trong khi bản dump cũng đã chứa các dòng ledger đó.
- **Phòng ngừa:** chỉ khôi phục bằng `scripts/restore_db.sh`: một transaction, tắt trigger, chặn DB đích không trống hoặc lệch lịch sử migration, chặn ref production. Khi thêm trigger mới tự ghi dữ liệu, kiểm lại bước diễn tập khôi phục.
- **Kiểm chứng:** bước "Restore drill on local Supabase" trong `.github/workflows/backend-checks.yml`; tái hiện lỗi trên PostgreSQL 16 cục bộ với fixture (không có `replica` → lỗi trên, rollback, DB đích còn 0 dòng).
- **Nguồn:** PR thêm `scripts/restore_db.sh` (27/11/2026), migration `20261111000100_legacy_writer_epoch_guard.sql`.
- **Trạng thái:** active

## LL-011: Test đọc biến toàn cục ngay sau một thao tác làm trang tự reload
- **Triệu chứng:** WebKit CI, `backup-v1.spec.cjs`: `ReferenceError: Can't find variable: PICKLEUP_PAGE_LOADER` sau khi khôi phục V1, qua khi retry (PR #81, run 46025178418). Cùng run, `import-pilot.spec.cjs` không thấy `[data-import-body]` trong 5 s ngay sau `goto`.
- **Nguyên nhân gốc:** khôi phục thành công gọi `location.reload()` sau khi ghi localStorage. Test chờ localStorage đổi (xảy ra trước reload) rồi `evaluate` vào document mới khi script chưa nạp. Ở test import, fragment Settings và hơn 50 module được nạp lazy, trên máy CI tải nặng có lúc mất hơn 5 s, trong khi test không chờ loader.
- **Phòng ngừa:** thao tác nào gây reload thì đặt `page.waitForEvent('load')` **trước** thao tác và `await` nó sau. Sau `goto` một trang lazy, `await PICKLEUP_PAGE_LOADER.ensure('<page>')` trước khi kiểm phần tử của fragment (như LL-002). Không tăng timeout, không thêm retry.
- **Kiểm chứng:** `tests/backup-v1.spec.cjs`, `tests/import-pilot.spec.cjs`; local Chromium lặp 5 lần: 90/90 pass. WebKit chạy trên CI.
- **Nguồn:** PR #81, commit sửa test trong PR này; `modules/assessments-and-backup.js` (reload sau restore).
- **Trạng thái:** active

## LL-012: MediaPipe VIDEO mode cần timestamp tăng dần suốt vòng đời engine
- **Triệu chứng:** phân tích clip thứ hai trong cùng phiên báo `Packet timestamp mismatch … Current minimum expected timestamp is 2800001 but received 1000`.
- **Nguyên nhân gốc:** timestamp tính theo thời gian trong clip (bắt đầu từ 0), trong khi đồ thị MediaPipe ở chế độ VIDEO yêu cầu timestamp tăng dần qua mọi lần `detectForVideo`, kể cả giữa các clip và lần khởi động nóng.
- **Phòng ngừa:** dùng một đồng hồ đơn điệu cho cả engine (`state.clock`). Mỗi clip lấy mốc mới lớn hơn mọi timestamp đã dùng. Khi đổi cách gọi engine, thử ít nhất hai clip liên tiếp.
- **Kiểm chứng:** chưa có test tự động (cần engine thật). Tái hiện và kiểm tra bản sửa bằng engine thật trong Chromium headless (V5.37.1, release notes).
- **Nguồn:** `docs/releases/RELEASE_V5.37.1.md`, `modules/video-analysis-ui.js`.
- **Trạng thái:** active

## LL-013: Markup trang lazy hiện trước khi script gắn listener; thao tác trong khoảng đó bị mất
- **Triệu chứng:** sau merge V5.38.0, CI `main` run 46210348611 báo 1 flaky: WebKit `video-analysis.spec.cjs` "non-video files are rejected…", `#vaFileStatus` rỗng sau khi `setInputFiles` ngay sau `goto`. PR #84 cùng mã thì pass.
- **Nguyên nhân gốc:** page-loader chèn fragment `pages/video.html` rồi mới nạp script theo thứ tự. V5.38.0 thêm 5 tệp Auth trước `video-analysis-ui.js`, khoảng hở giữa lúc ô chọn tệp hiện ra và lúc gắn listener `change` dài hơn. Tệp chọn trong khoảng đó phát `change` khi chưa có ai nghe, nên lựa chọn bị bỏ qua im lặng. Người dùng mạng chậm gặp đúng lỗi này ("nút upload không phản ứng"), không chỉ test.
- **Phòng ngừa:** script UI của trang lazy phải xử lý trạng thái đã có sẵn khi khởi tạo (ô tệp đã có `files`, giá trị đã nhập), không chỉ sự kiện về sau. Khi thêm script vào trước module UI của một route, xem lại tương tác nào có thể xảy ra trước khi nó chạy. Không sửa bằng retry/timeout hay chỉ thêm `ensure` trong test.
- **Kiểm chứng:** `tests/video-analysis.spec.cjs` "a file picked before the analysis script has loaded…" giữ `video-analysis-ui.js` bằng `page.route`, chọn tệp trước khi script chạy; fail chắc chắn khi bỏ bản sửa, pass khi có.
- **Nguồn:** run 46210348611 (commit `5347553`), bản sửa V5.38.1. Bổ sung: chính test này flaky trên WebKit ở PR #86 (run 46244222480): `page.route` không giữ được script do service worker phục vụ; test chặn worker (`serviceWorkers:"block"`), như test toàn vẹn engine.
- **Trạng thái:** active

## LL-014: Check bắt buộc biến mất do GitHub đổi chính sách mặc định, không do mã
- **Triệu chứng:** PR #90 xanh backend/responsive/Workers nhưng `mergeable_state: blocked`; check `gate-guard` không xuất hiện. Run Gate guard 47347909950 và 47351725810 kết thúc `startup_failure`, 0 job, không chạy lại được (`This workflow run cannot be retried`).
- **Nguyên nhân gốc:** GitHub mặc định chặn `pull_request_target` trên repo public. Annotation trên trang run nêu rõ; API run/jobs không trả lý do. Workflow không đổi từ lần xanh cuối (30/11).
- **Phòng ngừa:** khi một check bắt buộc vắng mặt hoặc `startup_failure`, đọc annotation trên trang run (public) trước khi đoán là lỗi tạm thời; đẩy commit thật để thử lại chỉ một lần. Không gỡ check khỏi ruleset để cho qua. Workflow gác cổng dùng trigger phổ thông (`pull_request`) và chạy script từ base ([ADR-0009](decisions/0009-gate-guard-pull-request.md)).
- **Kiểm chứng:** lần chạy gate-guard đầu tiên bằng `pull_request` trên PR #90 sau khi owner gắn `gates-change`.
- **Nguồn:** PR #90, run 47347909950, 47351725810, ADR-0009.
- **Trạng thái:** active

## LL-015: Trên WebKit, tải lại trang làm mọi preload đang tải bắn sự kiện `error`
- **Triệu chứng:** PR #98 (B2, run 47501108231), WebKit `app-info.spec.cjs` "B2 an uncaught error…" flaky: mong 2 lỗi trong nhật ký, nhận 20 (đúng mức tối đa). Chromium pass. Lần chạy lại pass.
- **Nguyên nhân gốc:** trang Hành trình gắn khoảng 20 `<link rel=preload>` cho module. Test gọi `reload()` khi chúng còn đang tải. WebKit hủy các lần tải đó và phát `error` ở capture phase. Bộ ghi lỗi coi đó là "lỗi tải tệp", lấp đầy 20 chỗ và đẩy mất lỗi thật. Người dùng tải lại nhanh cũng gặp đúng nhiễu này, không chỉ trong test.
- **Phòng ngừa:** bộ ghi lỗi không ghi lỗi preload/prefetch (chỉ là gợi ý; tệp hỏng thật thì thẻ dùng nó sẽ báo). Lỗi tải tệp và promise bị từ chối được giữ 0,8 giây; nếu `pagehide` xảy ra trong lúc đó thì bỏ, bất kể trình duyệt hủy tải trước hay sau `pagehide`. Lỗi JS chưa bắt vẫn ghi ngay. Không xử lý bằng retry hay nới assertion: test vẫn đòi đúng 2 mục.
- **Kiểm chứng:**
  - `tests/error-log.test.js` "cancelled preloads and anything after pagehide…";
  - `tests/app-info.spec.cjs` "loads cancelled by a reload…" giữ module của Hành trình bằng `page.route` rồi tải lại. Trên Chromium cục bộ test pass cả khi bỏ bản sửa (Chromium không phát lỗi này), nên kiểm chứng thật nằm ở job WebKit của CI.
- **Nguồn:** PR #98, run 47501108231 (`038d44b`).
- **Trạng thái:** active

## LL-016: Token hết hạn khi ngoại tuyến bị coi là đăng xuất; test giả Auth không bao giờ thấy
- **Triệu chứng:** thử nghiệm B3 (SDK thật, GoTrue mô phỏng, mạng cắt, phiên lưu hết hạn 60 giây): trang Hành trình treo `loading` khoảng 26 giây, nút bị khóa, rồi báo "Cần đăng nhập để lưu". Khi ngoại tuyến không đăng nhập được, nên người tập không ghi được buổi tập ở sân. Token còn hạn thì lưu bình thường.
- **Nguyên nhân gốc:** adapter coi "hết hạn" là "đã đăng xuất" (`expiryTimer` → `accept(null)`, `getSession()` lỗi → guest). Không phân biệt refresh **không làm được vì mạng** với refresh **bị từ chối**. Mọi spec account dùng adapter giả luôn trả `authenticated`, nên vòng đời token không được kiểm cùng chế độ offline. Spec SDK thật chỉ kiểm khi có mạng.
- **Phòng ngừa:** mọi trạng thái Auth phải được kiểm trong cả hai điều kiện mạng, bằng SDK thật, khi thay đổi adapter hoặc luồng offline. Phân biệt lỗi mạng (tạm dừng, giữ owner) với lỗi Auth dứt khoát (đăng xuất). `ready` không được chờ một thao tác mạng có retry dài khi đã có câu trả lời cục bộ. Quyết định: [ADR-0010](decisions/0010-offline-session-hold.md).
- **Kiểm chứng:** `tests/offline-session.spec.cjs` fail khi bỏ bản sửa (treo `loading` quá 5 giây) và pass khi có. `tests/auth-adapter.test.js` có 7 ca giữ phiên.
- **Nguồn:** B3 trong [PLAN_NEXT](PLAN_NEXT.md), bản sửa V5.41.3.
- **Trạng thái:** active

## LL-017: Trang mới dùng đăng nhập phải chạy đúng chuỗi khởi động Auth thật (origin, service worker); test giả che mất lỗi
- **Triệu chứng:** sau V5.46.0, owner đã cài SQL, cấp quyền admin và đăng nhập, nhưng `/cms/` vẫn khóa với mọi người.
- **Nguyên nhân gốc:** `modules/auth-origin.js` chỉ bật Auth cho các đường dẫn của app (`/`, `/index.html`, `/Pickleball/…`), nên trên `/cms/` `PICKLEUP_AUTH_CONFIG.enabled` là `false` và cổng CMS khóa với lý do "không có tài khoản". `tests/cms-access.spec.cjs` thay cả `auth-config.js` lẫn adapter bằng bản giả luôn bật, nên không chạm vào danh sách đường dẫn; 840 test xanh vẫn không phát hiện.
- **Lần hai (V5.46.1):** sau khi sửa đường dẫn, máy đã cài app vẫn báo "Không kiểm tra được quyền lúc này". `connect()` gọi `PickleUpCacheMaintenanceHost.authGate()` trước SDK; cổng này so tên cache với service worker từ `PICKLEUP_BUILD`, mà `/cms/` không khai báo biến này, nên trả `upgrade_required`. Spec CMS chặn service worker (`serviceWorkers:'block'`) và giả adapter, nên không chạm tới bước này.
- **Phòng ngừa:** khi một trang mới cần đăng nhập, phải có test chạy `auth-origin.js` + `auth-config.js` thật tại đúng URL triển khai, **và** test có service worker của app đã cài chạy bước `authGate()` trên trang đó (chỉ giả adapter/máy chủ). Trang ngoài shell cần cùng `PICKLEUP_BUILD`, do `npm run bump` đồng bộ và kiểm tra. Thêm đường dẫn vào danh sách cho phép từng mục, không mở rộng theo tiền tố.
- **Kiểm chứng:** `tests/cms-access.spec.cjs` "the real deployed Auth config is enabled on /cms/…" fail khi bỏ bản sửa và pass khi có; `tests/auth-origin.test.js` kiểm `/cms/` bật, `/cms`, `/cms/other.html`, GitHub Pages vẫn tắt; "/cms/ passes the worker maintenance gate…" (service worker thật) fail khi bỏ `PICKLEUP_BUILD` khỏi `/cms/`.
- **Nguồn:** báo cáo owner sau merge #108 (`6cd6ff4`) và #109 (`ed2d546`); bản sửa V5.46.1, V5.46.2.
- **Trạng thái:** active
