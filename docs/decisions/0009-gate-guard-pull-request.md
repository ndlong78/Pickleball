# ADR-0009 — Gate guard chạy trên `pull_request` (thay phần trigger của ADR-0005)

**Trạng thái:** active.
**Ngày:** 04/12/2026.

## Bối cảnh
- Từ sau 30/11/2026, mọi lần chạy Gate guard đều kết thúc `startup_failure` với 0 job: run 47347909950 (`ea0259b`) và 47351725810 (`5001724`, PR #90). Lần chạy xanh cuối là 46408268087 (30/11).
- Annotation trên trang run ghi: *"GitHub restricts `pull_request_target` on public repositories by default. To allow the event trigger, configure an Actions policy."*
- Workflow không đổi từ khi được thêm vào, nên đây là thay đổi chính sách mặc định của GitHub.
- `gate-guard` là check bắt buộc của ruleset `main`, nên **mọi PR bị chặn merge**. Lần chạy lỗi khởi động không thể chạy lại.
- Owner không tìm thấy mục cài đặt cho phép `pull_request_target` trong Settings → Actions → General (ảnh chụp ngày 04/12 chỉ có retention, phê duyệt workflow từ fork, quyền token). Owner chọn phương án B: đổi trigger.

## Quyết định
- `.github/workflows/gate-guard.yml` chạy trên `pull_request` (cùng `types`, kể cả `labeled`/`unlabeled`). Tên job vẫn là `gate-guard`, nên ruleset không phải sửa.
- Job vẫn checkout **nhánh base** (`github.event.pull_request.base.ref`) và chạy `scripts/gate-guard*.cjs` của base. PR không sửa được bộ kiểm tra đang chấm nó. Token chỉ đọc. Job không checkout hay chạy mã của PR.
- Các quy tắc báo lỗi và label `gates-change` (chỉ owner gắn, [MERGE-02]) giữ nguyên như ADR-0005.

## Đánh đổi so với ADR-0005
- Với `pull_request`, **file YAML của workflow lấy từ PR**. Một PR có thể sửa YAML để bỏ bước kiểm tra. Khi đó:
  - diff hiện thay đổi ở `.github/workflows/gate-guard.yml`;
  - checker của base vẫn báo "chính bộ gate-guard" nếu bước kiểm tra còn chạy;
  - thay đổi workflow phải nêu trong PR theo [CI-03].
- Như vậy cổng vẫn ở mức **có dấu vết (tamper-evident)**, đúng mức ADR-0005 đã ghi nhận, nhưng yếu hơn ở chỗ YAML không còn cố định theo `main`.
- Muốn chặn hẳn, có hai cách:
  - cho phép lại `pull_request_target` khi tìm được mục chính sách;
  - dùng "Require workflows to pass" của ruleset, để workflow lấy từ `main`.
  
  Cả hai đều do owner làm trong Settings.
- Comment đầu `scripts/gate-guard.cjs` vẫn ghi `pull_request_target`. File này là chính bộ gate-guard, nên không sửa trong PR này để giữ diff checker tối thiểu. Comment đó chỉ là mô tả, không ảnh hưởng hành vi.

## Hệ quả
- PR đổi trigger này bị chính gate-guard báo (sửa `gate-guard.yml`), nên owner phải gắn `gates-change` và **tự merge**. Agent không tự merge ([MERGE-02]).
- Từ đó mọi PR chạy gate-guard bằng `pull_request`.
