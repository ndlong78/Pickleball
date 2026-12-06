# Decision records (ADR)

Lưu các quyết định của owner và quyết định kiến trúc **có hiệu lực lâu dài**, cùng các quy tắc đã bị thay. `AGENTS.md` chỉ chứa quy tắc đang hiệu lực và trỏ tới đây.

Quy ước:
- Tệp `NNNN-ten-ngan.md`, số tăng dần, không tái dùng.
- Mỗi tệp có các mục: **Trạng thái** (`active` / `superseded by ADR-NNNN`), **Ngày**, **Bối cảnh**, **Quyết định**, **Hệ quả**, và nếu có, **Quy tắc bị thay** (trích nguyên văn quy tắc cũ).
- Không sửa nội dung quyết định cũ; nếu đổi, tạo ADR mới và cập nhật trạng thái ADR cũ.
- Tệp mới phải được thêm vào bảng dưới; `tests/agent-harness.test.js` kiểm tra điều này.

| ADR | Tiêu đề | Trạng thái | Ngày |
|---|---|---|---|
| [0001](0001-v6-pilot-delegation.md) | Ủy quyền V6: Supabase Managed Free, CAS, agent chủ động quyết chi tiết | active (điều khoản "không tự merge" bị thay bởi 0003) | 29/10/2026 |
| [0002](0002-cloud-default.md) | Cloud là nguồn dữ liệu chính, chặn lưu khi chưa đăng nhập, mở đăng ký | active | 15/11/2026 |
| [0003](0003-auto-merge.md) | Agent được tự merge khi CI xanh | active | 25/11/2026 |
| [0004](0004-agent-rules-structure.md) | AGENTS.md V3: rule ID, decision records, sổ bài học | active | 25/11/2026 |
| [0005](0005-gate-guard.md) | Gate guard: cổng kiểm thử nằm ngoài tầm sửa của PR | active (trigger thay bởi 0009) | 25/11/2026 |
| [0006](0006-video-analysis.md) | Phân tích video động tác: route thứ 9, xử lý trên thiết bị | active | 27/11/2026 |
| [0007](0007-video-analysis-store.md) | Kho số đo phân tích video: bảng và RPC riêng, ngoài log đồng bộ | active | 28/11/2026 |
| [0008](0008-versioning-cadence.md) | Nhịp đánh phiên bản (MINOR chỉ cho tính năng người dùng thấy) và release notes ở docs/releases | active | 29/11/2026 |
| [0009](0009-gate-guard-pull-request.md) | Gate guard chạy trên `pull_request` vì GitHub chặn `pull_request_target` mặc định | active | 04/12/2026 |
| [0010](0010-offline-session-hold.md) | Giữ phiên khi ngoại tuyến: token hết hạn không làm mất quyền lưu trên sân | active | 05/12/2026 |
| [0011](0011-default-timezone-vietnam.md) | Múi giờ mặc định cho check-in: Asia/Ho_Chi_Minh (GMT+7) | active | 05/12/2026 |
| [0012](0012-account-reimport.md) | Nhập lại tệp tải dữ liệu tài khoản: chỉ thêm phần tài khoản thiếu, không ghi đè, không khôi phục bản ghi đã xóa | active | 06/12/2026 |
| [0013](0013-lesson-animation.md) | Hướng dẫn bằng hình: hình động sơ đồ sân trong app (H1), video quay thật qua `media[]` (H2); không dùng video máy tạo cho kỹ thuật | active | 06/12/2026 |
| [0014](0014-cms-admin-access.md) | Chỉ quản trị viên nội dung mở được CMS: bảng `content_admins` + RPC `cms_access`; nội dung vẫn chỉ đổi qua PR owner merge | active | 06/12/2026 |
