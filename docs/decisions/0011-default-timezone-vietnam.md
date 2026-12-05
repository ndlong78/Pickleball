# ADR-0011 — Múi giờ mặc định cho check-in: Asia/Ho_Chi_Minh (GMT+7)

**Trạng thái:** active.
**Ngày:** 05/12/2026.

## Bối cảnh
- Owner yêu cầu ngày 05/12/2026: "đặt múi giờ mặc định của hệ thống là Hồ Chí Minh, GMT+7".
- Trước V5.41.4, nguồn tài khoản không có múi giờ cho tới khi được đặt theo một trong hai cách:
  - người dùng bấm "Xác nhận múi giờ" trong Dữ liệu;
  - bộ tự chọn nguồn sao chép múi giờ của thiết bị, nhưng **chỉ sau lần đọc tài khoản đầu tiên** (cần mạng).
- Trong khoảng đó, nút check-in ở Hành trình bị khóa với dòng "Chọn múi giờ ghi nhận mới trong trang Dữ liệu trước khi check-in".
- Kiểm thử B3 (PR #99) gặp đúng khoảng này: đăng nhập rồi mất mạng trước lần đọc đầu thì không check-in được.
- Người dùng hiện tại tập ở Việt Nam.

## Quyết định
- Khi tài khoản chưa có múi giờ hợp lệ đã chọn, múi giờ hiệu lực cho ghi nhận mới là **`Asia/Ho_Chi_Minh`**:
  - `PickleUpDomainCore.DEFAULT_TIMEZONE`;
  - `effectiveTimezone(stored)`;
  - domain-controller dùng giá trị này ở mọi chỗ trước đây trả `null`.
- Check-in mở ngay, không chờ lần đọc đầu và không cần mạng. Mỗi check-in vẫn lưu `timezone_at_entry` (lúc này là `Asia/Ho_Chi_Minh`).
- Không còn sao chép múi giờ thiết bị: bỏ bước `settle` trong `domain-runtime.js`.
- Người dùng vẫn đổi được múi giờ trong Dữ liệu → "Múi giờ cho ghi nhận mới". Múi giờ đã chọn (kể cả múi giờ thiết bị đã lưu trước đây) luôn được ưu tiên.
- Bộ nhập dữ liệu cũ điền sẵn `Asia/Ho_Chi_Minh` thay vì múi giờ thiết bị. Người dùng vẫn sửa được trước khi nhập.

## Quy tắc bị thay
Trích nguyên văn [ARCHITECTURE_V6_DATABASE](../ARCHITECTURE_V6_DATABASE.md):
> Timezone IANA do user xác nhận, gợi ý từ thiết bị; không hardcode Việt Nam cho mọi user.

Thay bằng: múi giờ IANA mặc định là `Asia/Ho_Chi_Minh`, người dùng đổi được.

## Hệ quả
- **Không đổi:**
  - ngày check-in vẫn là ngày hiển thị trên thiết bị (`local_date` literal);
  - đổi múi giờ không dời ngày lịch sử;
  - máy chủ vẫn kiểm `timezone_at_entry` hợp lệ.
- **Không phải toàn ứng dụng:** quyết định này chỉ là múi giờ ghi kèm check-in và gợi ý nhập dữ liệu. Ngày giờ hiển thị trong ứng dụng vẫn theo đồng hồ thiết bị. Ở Việt Nam hai giá trị trùng nhau.
- **Người ở múi giờ khác:** nếu không đổi trong Dữ liệu, check-in ghi `Asia/Ho_Chi_Minh` làm múi giờ lúc ghi, dù ngày vẫn đúng ngày trên thiết bị. Đánh đổi này được owner chấp nhận.
- **Tài khoản đã lưu múi giờ:** giữ nguyên, kể cả `UTC` hay múi giờ thiết bị đã sao chép trước V5.41.4.
