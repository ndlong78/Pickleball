# ADR-0010 — Giữ phiên khi ngoại tuyến: token hết hạn không làm mất quyền lưu trên sân

**Trạng thái:** active.
**Ngày:** 05/12/2026.

## Bối cảnh
- [CLOUD_DEFAULT_PLAN](../CLOUD_DEFAULT_PLAN.md) §1 yêu cầu **"PWA phải chạy offline trên sân"**. [ARCHITECTURE_V6_DATABASE](../ARCHITECTURE_V6_DATABASE.md) yêu cầu sync **"pause khi offline/401, yêu cầu login lại khi refresh thất bại; không bỏ operation"**.
- Access token Supabase sống 1 giờ. Trước V5.41.3, adapter coi token hết hạn là "đã đăng xuất":
  - `expiryTimer` gọi `accept(null)`;
  - `getSession()` lỗi thì trả về guest.
- Thử nghiệm B3 với SDK thật (2.119.2) trên host chính, GoTrue mô phỏng, mạng bị cắt, phiên lưu đã hết hạn 60 giây:
  - Hành trình treo ở trạng thái `loading` khoảng **26 giây**, nút bị khóa, không có thông báo (SDK thử refresh nhiều lần trước khi trả lỗi).
  - Sau đó trang chuyển sang guest và báo **"Cần đăng nhập để lưu"**. Khi không có mạng thì không đăng nhập được, nên người tập **không ghi được buổi tập** ở sân không có sóng nếu lần cuối có mạng đã quá 1 giờ.
  - Cùng kịch bản nhưng token còn hạn thì lưu được ("chờ đồng bộ"). Vậy lỗi nằm ở chỗ xử lý phiên hết hạn, không ở kho offline.

## Quyết định
- **Giữ phiên (offline hold).** Adapter giữ owner mà Supabase còn lưu trên máy (`pickleup_auth_v6`: `user.id` UUID hợp lệ, có `refresh_token`) khi:
  - token đã hết hạn **và** SDK chưa refresh được vì lỗi mạng (`AuthRetryableFetchError`/fetch lỗi); hoặc
  - lúc khởi động, phiên lưu đã hết hạn hoặc còn dưới 90 giây. Đây là đường nhanh, `ready` resolve ngay, không chờ 26 giây. Kết quả `getSession()` sau đó xác nhận, thay thế hoặc kết thúc trạng thái giữ.
- **Trạng thái khi giữ:** `{status:"authenticated", user, offline:true}`. Các nguồn tài khoản mở kho IndexedDB của đúng owner đó và xếp thay đổi vào outbox như khi ngoại tuyến bình thường ([DATA-07]).
- **Không dùng token khi giữ.** `privateRpc`/`privateRead` trả `network_error`, không gửi request nào, và nhờ SDK refresh (tối đa 1 lần/10 giây, và ngay khi có sự kiện `online`).
- **Kết thúc giữ:**
  - SDK refresh thành công (`TOKEN_REFRESHED`/`getSession`): dùng token mới, outbox gửi bình thường.
  - Refresh bị từ chối dứt khoát (`SIGNED_OUT`, lỗi không phải mạng như `Invalid Refresh Token`): về guest. Thay đổi đang chờ nằm lại trong namespace của owner, không gửi, không hiện cho guest, không chuyển sang tài khoản khác. Đăng nhập lại đúng tài khoản thì gửi tiếp.
- **Không bao giờ đổi tài khoản** khi giữ: nếu phiên lưu trên máy thuộc người khác với người đang đăng nhập trong tab thì không giữ.
- **Không có phiên lưu thì như cũ:** token hết hạn là ẩn trạng thái xác thực. Test `expired session hides account while refresh is unavailable` vẫn đúng cho adapter không có nguồn danh tính lưu.
- **Hiển thị:** Dữ liệu → Tài khoản ghi "Đã đăng nhập: … · đang ngoại tuyến. Thay đổi được lưu trên máy và gửi đi khi có mạng".

## Hệ quả
- **Ranh giới thật không đổi.** Máy chủ vẫn kiểm Auth/RLS/CAS trên từng thao tác ([DATA-09]). Trạng thái giữ chỉ mở kho trên máy của chính owner, nơi dữ liệu vốn đã nằm sẵn. [THREAT_MODEL](../THREAT_MODEL.md) đã ghi rằng người có quyền OS đọc được localStorage/IndexedDB và namespace không mã hóa cache.
- **Đăng xuất khi không có mạng:** nếu SDK không xóa được phiên lưu (thu hồi lỗi), giao diện vẫn báo "Chưa đăng xuất được…". Mở lại ứng dụng khi ngoại tuyến sẽ giữ phiên như trên. Trước đây phiên đó cũng tự đăng nhập lại khi có mạng, vì SDK vẫn giữ refresh token. Muốn đăng xuất chắc chắn phải có mạng, như cũ.
- **Kiểm thử:**
  - `tests/auth-adapter.test.js`: 7 ca mới cho giữ phiên, kết thúc giữ, không đổi tài khoản, đường nhanh, đọc phiên lưu.
  - `tests/offline-session.spec.cjs`: SDK thật, Chromium + WebKit.
    - Token hết hạn khi ngoại tuyến: vào kho tài khoản dưới 5 giây, check-in "chờ đồng bộ", không có request REST, có mạng lại thì gửi đúng một lần bằng token mới, localStorage cũ không đổi.
    - Refresh bị từ chối: về guest, không gửi, guest không thấy thay đổi.
- **Thiết bị thật:** chưa kiểm. [DEVICE_QA_CHECKLIST](../DEVICE_QA_CHECKLIST.md) thêm bước kiểm.
