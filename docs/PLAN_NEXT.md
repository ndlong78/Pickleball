# Lộ trình tiếp theo (sau G1–G6)

Lập ngày 05/12/2026 theo yêu cầu của owner. **Không gắn thời gian:** sắp theo thứ tự ưu tiên và phụ thuộc; xong việc nào làm tiếp việc sau. Kế hoạch này nối tiếp [PLAN_2026-12_2027-05](PLAN_2026-12_2027-05.md), nơi phần mã của G1–G6 đã xong và đang chạy trên production V5.41.0.

**Nguyên tắc** (AGENTS.md):
- PR nhỏ, CI xanh mới merge [MERGE-01].
- Đánh số phiên bản theo [PWA-03] bằng `npm run bump`.
- Không làm tính năng nào trước khi có chứng cứ của chính nó. Ví dụ: không làm `serve-v1` khi chưa có clip.

Ký hiệu:
- **A** = việc owner làm, agent xử lý kết quả.
- **B** = agent làm được ngay.
- **C** = cần owner quyết định trước (ADR).

## Bước 1 — Làm ngay, không phụ thuộc
| # | Việc | Vì sao | Tiêu chí xong | Trạng thái |
|---|---|---|---|---|
| B1 | Nâng `@supabase/supabase-js` từ 2.57.4 lên bản ổn định mới | Thư viện đăng nhập/đồng bộ, đang chậm khoảng 60 bản | Build lại `vendor/supabase.js`; CI backend xanh (OTP thật, refresh, đổi tài khoản, đồng bộ) trên Chromium + WebKit; owner thử đăng nhập trên điện thoại | **xong**: V5.41.1 (#97); OTP thật Chromium + WebKit; owner đã đăng nhập lại được |
| B2 | Báo lỗi tại máy: Dữ liệu → "Sao chép báo cáo lỗi" (các lỗi JS gần nhất) | A1 cần log, không chỉ ảnh chụp | Không chứa email, token hay dữ liệu tập; có test | **xong**: V5.41.2 (#98) |

## Bước 2 — Chứng cứ thật (owner; nên bắt đầu sau B2)
| # | Việc | Agent xử lý kết quả |
|---|---|---|
| A1 | Checklist thiết bị thật: [DEVICE_QA_CHECKLIST](DEVICE_QA_CHECKLIST.md), iPhone + Android | Sửa lỗi tìm được; ghi bằng chứng |
| A2 | Diễn tập khôi phục lần 1 và 2 ([ACCOUNT_OPERATIONS §3](ACCOUNT_OPERATIONS.md)); chạy `scripts/db_capacity.sql`; xem trang Usage | Ghi số liệu; đóng các mục mở ở [CLOUD_DEFAULT_PLAN §5](CLOUD_DEFAULT_PLAN.md) |

## Bước 3 — Độ bền dữ liệu (agent; song song bước 2)
| # | Việc | Tiêu chí xong |
|---|---|---|
| B3 | Kiểm thử ngoại tuyến và xung đột đồng bộ: mất mạng giữa buổi tập, hai thiết bị cùng sửa một mục ([DATA-07], [DATA-08]) | Kịch bản Playwright offline → online; xung đột có giao diện giải quyết; không mất dữ liệu |
| B4 | Đo tốc độ tăng của `pickleup_private.sync_changes`; ADR cách dọn nhật ký | Có số đo từ báo cáo dung lượng (cần A2); **chỉ triển khai khi số liệu cho thấy cần** |
| B5 | Nhập lại tệp "Tải toàn bộ dữ liệu tài khoản" | Xem trước, xác nhận, idempotent, theo CAS; test với dữ liệu cũ và dữ liệu lỗi. **Phần mã: V5.42.0** ([ADR-0012](decisions/0012-account-reimport.md)) |

**Tiến độ B3 (V5.41.3, #99, đã phát hành):**
- **Rà phủ kiểm thử.** Đã có sẵn:
  - `sync-ui.spec` "two devices show both conflict versions and archive the user decision" (hai thiết bị sửa cùng mục → giao diện xung đột);
  - "offline edit, reload and lost-ack replay never duplicate";
  - xung đột thật với máy chủ trong `test_auth_browser` (Chromium + WebKit).
- **Chỗ hở tìm được:** các spec tài khoản đều dùng Auth giả luôn "đã đăng nhập", nên chưa ai kiểm **token hết hạn khi ngoại tuyến**. Thử bằng SDK thật thì thấy trang treo khoảng 26 giây rồi đòi đăng nhập. Nghĩa là ở sân không có sóng, nếu lần cuối có mạng đã quá 1 giờ thì không ghi được buổi tập.
- **Đã sửa:** [ADR-0010](decisions/0010-offline-session-hold.md), LL-016.
- **Spec mới:** `tests/offline-session.spec.cjs` với SDK thật:
  - lưu được ngay khi ngoại tuyến;
  - có mạng lại thì gửi đúng một lần;
  - refresh bị từ chối thì đăng xuất, không gửi.
- **Còn lại:** kiểm trên thiết bị thật (A1, mục B8 của checklist). Ngoại tuyến khi service worker phục vụ đã có ở `v50-journey` (chế độ khách).

**Tiến độ B5 (V5.42.0):**
- Dữ liệu → Tài khoản → "Nhập lại tệp dữ liệu tài khoản": chọn tệp → xem trước → xác nhận.
- Chỉ thêm bản ghi tài khoản thiếu; bản khác giữ bản tài khoản; bản đã xóa không quay lại; nhập lại không trùng.
- Dùng bộ nhập nguyên tử sẵn có (receipt, CAS, rollback cả batch), không đổi backend.
- Kiểm thử: unit với controller thật, Playwright 4 viewport, CI backend với Supabase local và OTP thật.
- Dòng `note` trong tệp tải đã sửa ở V5.43.2. Số đo video nhập lại ở V5.45.0 (không đổi backend, ô chọn riêng). **Còn lại:** kiểm trên điện thoại.

## Bước 4 — Video, chỉ khi có clip
| # | Việc | Điều kiện |
|---|---|---|
| A3 → `ready-v2` | 30–50 clip tư thế chuẩn bị có nhãn | Đủ 4 điều kiện ở [VIDEO_CALIBRATION §4](VIDEO_CALIBRATION.md) |
| A4 → `serve-v1` hoặc dừng | ≥ 30 cú giao volley quay 60 fps, có nhãn | Theo bảng tiêu chí ở [VIDEO_SERVE_SPIKE](VIDEO_SERVE_SPIKE.md) |

## Bước 5 — Nội dung
| # | Việc |
|---|---|
| A5 | HLV người duyệt 40 bài 4.0–5.0 và các ngưỡng 11/14/16. Agent sửa theo góp ý và bỏ nhãn "chưa HLV duyệt" ở phần đã duyệt. |
| B7 | Hướng dẫn bằng hình: H1 hình động sơ đồ sân cho 120 bài (agent/Codex), H2 video quay thật theo kịch bản sinh tự động (owner/HLV quay). Đề bài: [LESSON_ANIMATION_BRIEF](LESSON_ANIMATION_BRIEF.md). **H1 xong: V5.43.0** ([ADR-0013](decisions/0013-lesson-animation.md), trang Học viện); **V5.43.1 xuất 120 MP4 + kịch bản quay** ([LESSON_VIDEOS](LESSON_VIDEOS.md)); **V5.44.0 hình động ở màn Trên sân**; **V5.47.0: CMS gắn video hàng loạt** (dán `PU-xxx <link>` mỗi dòng); còn: owner đăng YouTube rồi gắn bằng CMS, H2 (cần người quay), owner xem trên điện thoại (checklist B10, B11). |

## Bước 6 — Hạ tầng CI (owner cần sửa ruleset)
| # | Việc |
|---|---|
| B6 | Chia job responsive thành 2 shard; gate-guard thành "Require workflows to pass" của ruleset (YAML lấy từ `main`, khép lại đánh đổi của [ADR-0009](decisions/0009-gate-guard-pull-request.md)). Đo thời gian trước và sau. **Phần shard: PR 07/12/2026** (cần owner gắn `gates-change` vì sửa workflow). Trước: 12 run gần nhất 18–24 phút, bước Playwright ~15,7 phút. Sau: run 47731987106 12 phút (shard 9/12 phút); sau khi cân lại bước WebKit lặp, run 47733379814 13 phút (shard 11/13 phút; phần Playwright shard 2 dao động 9,4–11,9 phút giữa hai lần do máy chạy). **Đã merge #111.** Phần ruleset vẫn chờ owner. |

## Làm thêm theo yêu cầu owner (06–07/12/2026)
- **CMS chỉ cho quản trị viên** (V5.46.0–V5.46.2, [ADR-0014](decisions/0014-cms-admin-access.md)): đăng nhập + bảng `content_admins` kiểm ở máy chủ; owner đã chạy SQL, cấp quyền và vào được. Hai lỗi sau merge (đường dẫn Auth, `PICKLEUP_BUILD` trên `/cms/`) ghi ở LL-017.
- **Kiểm trợ năng `/cms/`** (axe WCAG 2.1 A/AA ở 390/1440 px, trình sửa và màn khóa): 0 lỗi.

## Bước 7 — Việc agent làm được tiếp (đề xuất, chờ owner chọn)
| # | Việc | Ghi chú |
|---|---|---|
| D1 | Nhật ký sửa nội dung CMS: ghi admin nào xuất `curriculum.js` lúc nào | Cần bảng + RPC mới; owner chạy 1 file SQL. Giá trị thấp khi chỉ có 1 admin |
| D2 | Thêm `/cms/` vào checklist thiết bị thật | **Xong:** mục B12 của [DEVICE_QA_CHECKLIST](DEVICE_QA_CHECKLIST.md) |
| D3 | Ổn định thời gian CI: đo thêm 5 run `main`, cân shard theo số đo | Sửa workflow cần label `gates-change` |
| D4 | B4 dọn nhật ký đồng bộ | Vẫn chờ số đo A2 |

## Cần owner quyết trước (mỗi việc một ADR)
- **C1** Nhắc tập bằng Web Push: thêm máy chủ gửi thông báo (thay đổi kiến trúc, vẫn 0 USD).
- **C2** HLV xem tiến bộ học viên: chia sẻ dữ liệu giữa tài khoản, cần mô hình đe dọa và RLS mới.
- **C3** Thống kê ẩn danh có xin đồng ý, để hiệu chỉnh ngưỡng bằng dữ liệu nhiều người.
- **C4** Nâng gói Supabase khi báo cáo dung lượng chạm 70% (chi phí).
