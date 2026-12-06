# ADR-0012 — Nhập lại tệp "Tải toàn bộ dữ liệu tài khoản": chỉ thêm phần tài khoản thiếu

**Trạng thái:** active.
**Ngày:** 06/12/2026.

## Bối cảnh
- V5.41.0 cho tải toàn bộ dữ liệu tài khoản thành tệp JSON (`kind: "account-export"`, `schemaVersion: 1`). Tệp ghi rõ "chưa phải tệp nhập lại được".
- [PLAN_NEXT](../PLAN_NEXT.md) B5: nhập lại tệp đó, có xem trước, xác nhận, idempotent, theo CAS, test với dữ liệu cũ và dữ liệu lỗi.
- Ràng buộc: [DATA-08] không last-write-wins âm thầm, không tự merge field; [DATA-02] không tự nhập, phải xem trước và xác nhận; [DATA-11] không thêm loại dữ liệu mới vào `sync_changes`.
- Máy chủ đã có bộ nhập nguyên tử cho dữ liệu cũ (`begin_import`/`import_batch`/`finish_import`, migration `20261030000100_atomic_import.sql`): mỗi tệp một manifest theo fingerprint, receipt theo operation id, CAS theo revision, rollback cả batch, id mới tất định theo (tài khoản, fingerprint, đường dẫn mục).

## Quyết định
1. **Không đổi backend.** Thêm adapter thứ hai `account-export-1` (`modules/data/account-import-core.js`) tạo kế hoạch cùng định dạng với bộ nhập dữ liệu cũ. `import-controller.js` (checkpoint IndexedDB, gửi lại đúng request khi mất mạng, đối chiếu sau khi nhập) dùng nguyên.
2. **Chỉ cùng tài khoản.** `account.id` của tệp phải trùng tài khoản đang đăng nhập; mọi dòng phải có `user_id` đó. Tệp của tài khoản khác bị từ chối trước khi gọi máy chủ.
3. **Chỉ thêm, không ghi đè.** So từng bản ghi với dữ liệu hiện tại của tài khoản (`pull_changes`, gồm cả bản ghi đã xóa):
   - tài khoản chưa có → thêm (bản ghi có id mới do máy chủ cấp; check-in giữ đúng ngày; mục tiêu/lựa chọn chỉ thêm khi tài khoản chưa có);
   - đã có, giống nhau → bỏ qua;
   - đã có, khác → **giữ bản trong tài khoản**, không ghi đè, không merge;
   - đã xóa trong tài khoản → **không khôi phục**;
   - sự kiện cùng nội dung dưới id khác (ví dụ do lần nhập trước tạo) → coi là đã có.
4. **Idempotent hai lớp:** cùng tệp → cùng fingerprint → máy chủ tiếp tục đúng manifest cũ, client có checkpoint "đã xong"; tệp khác (ví dụ bản tải sau khi đã nhập) → so nội dung nên không thêm lần hai.
5. **Liên kết giáo án:** nhật ký tập và lựa chọn giáo án trỏ tới giáo án đã có trong tài khoản, hoặc giáo án được thêm trong cùng lần nhập (tham chiếu `$ref`, gửi sau khi giáo án đã được xác nhận). Không tìm được giáo án → mục đó vào quarantine.
6. **Dòng lỗi** (sai kiểu, thiếu trường, khóa sai, trùng, tài khoản khác) vào quarantine: được đếm, không gửi, cần thêm một xác nhận riêng mới nhập phần còn lại. Loại không nhận diện được, sổ ghi nhập dữ liệu (`legacy_imports`, `legacy_import_items`) và số đo video ở lại trong tệp.
7. **Số đo video không nhập lại** trong bản này: kho riêng ([ADR-0007](0007-video-analysis-store.md)) chưa có RPC nhập theo lô; số đo hiện chỉ được đếm "giữ trong tệp".
8. Manifest trên máy chủ ghi `source_schema = "account-export-v1"` (cột `source_kind` vẫn là `legacy` do migration cố định). Mục bỏ qua được đếm vào `local_only` để tổng khớp `source_item_count`.

## Hệ quả
- Dùng được khi tài khoản mất một phần dữ liệu (ví dụ sau khôi phục từ bản sao lưu cũ hơn). Không dùng để chuyển dữ liệu sang tài khoản khác, cũng không để "quay lại" bản ghi đã sửa hay đã xóa.
- Bản ghi khôi phục có id mới; `client_event_id` mới tất định theo tệp.
- Giao diện ở Dữ liệu → Tài khoản, cùng cổng với bộ nhập dữ liệu cũ (địa chỉ chính, chế độ mặc định, đã đăng nhập).

## Bổ sung V5.45.0 — số đo video
- Số đo video (`videoAnalyses` trong tệp) được nhập lại qua chính `record_video_analysis` ([ADR-0007](0007-video-analysis-store.md), [DATA-11]), giữ nguyên `client_event_id` của tệp. RPC idempotent theo `client_event_id`: số đo đã có thì phát lại hoặc bị từ chối `operation_id_reused`, không bao giờ trùng. **Không đổi backend.**
- Kho video xóa hẳn (không có tombstone), nên ứng dụng không phân biệt được "chưa từng có" với "đã xóa sau khi tải tệp". Vì vậy số đo video **không** đi theo xác nhận chung: có ô chọn riêng, mặc định tắt, ghi rõ số đo đã xóa cũng sẽ được thêm lại. Đây là ngoại lệ có chủ ý của quy tắc "không khôi phục bản ghi đã xóa" ở trên, chỉ khi người dùng chọn.
- Xem trước đọc `list_video_analyses` (mọi trang, tối đa 2000), so `client_event_id`; dòng sai hợp đồng của kho bị loại trước khi gửi. Gửi từng dòng theo thứ tự thời gian; dừng khi hết hạn đăng nhập, mất mạng, kho đủ 2000 hoặc đổi tài khoản; chạy lại an toàn.
- Logic: `modules/data/video-reimport-core.js`; giao diện: ô `[data-reimport-video]` trong mục nhập lại.

