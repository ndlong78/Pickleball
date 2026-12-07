# Kiểm thử trên thiết bị thật (G2)

Mục G2 trong [kế hoạch 12/2026–05/2027](PLAN_2026-12_2027-05.md). Playwright trên CI kiểm chứng logic và bố cục, nhưng **không** thay cho thiết bị thật [UX-02]. Checklist này để owner (hoặc người thử) chạy trên điện thoại và máy tính bảng thật, ghi kết quả vào cuối tệp qua một PR tài liệu, hoặc gửi cho agent ghi hộ.

## Chuẩn bị
- **Thiết bị tối thiểu:**
  - iPhone (Safari, **đã thêm vào Màn hình chính**);
  - Android (Chrome);
  - nếu có: iPad hoặc máy tính.
- **Địa chỉ:** https://pickleup-staging.home-309.workers.dev/
- **Tài khoản:**
  - **A** là tài khoản thử của owner. Tránh tài khoản có dữ liệu quan trọng, nếu được.
  - **B** là tài khoản thứ hai, dùng cho mục đổi tài khoản.
- **Ghi phiên bản trước khi thử:** Dữ liệu → **Thông tin ứng dụng** → **Sao chép thông tin thiết bị**, dán vào ô "Thiết bị" của bảng kết quả. Nếu phiên bản chưa đúng bản mới nhất, đóng hẳn ứng dụng rồi mở lại.
- **Khi gặp lỗi (từ V5.41.2):** đừng đóng tab. Mở Dữ liệu → **Thông tin ứng dụng** → **Sao chép báo cáo lỗi**, dán vào ô "Lỗi" của khối kết quả. Báo cáo gồm thông tin thiết bị và tối đa 20 lỗi JS gần nhất của tab, đã lược email, mã, khóa và địa chỉ đầy đủ. Đóng tab là mất nhật ký; tải lại trang vẫn giữ.
- **Ký hiệu kết quả:**
  - ✅ đạt;
  - ❌ lỗi: ghi bước, điều thấy được, ảnh chụp nếu có;
  - ➖ không áp dụng.

## A. Chung (mọi thiết bị)
| ID | Thao tác | Kết quả mong đợi |
|---|---|---|
| A1 | Mở ứng dụng lần đầu, chờ tải xong | Trang Tổng quan hiện trong vài giây; không có chữ tràn ngang, không phải kéo ngang |
| A2 | Mở 4 tab dưới (Tổng quan, Học viện, Trên sân, Tiến bộ) và từng mục trong **Thêm** (Hành trình, HLV cá nhân, Thi đấu, Phân tích động tác, Dữ liệu) | Mỗi trang hiện đúng tiêu đề; nút đủ lớn để chạm; không bị che bởi tai thỏ hoặc thanh home |
| A3 | Xoay ngang và dọc ở 2 trang bất kỳ | Bố cục không vỡ, không tràn ngang |
| A4 | Tắt mạng (chế độ máy bay), mở lại các trang đã xem | Trang đã xem vẫn mở được; trang chưa xem báo ngoại tuyến rõ ràng |
| A5 | Bật mạng lại, kéo để tải lại | Ứng dụng chạy bình thường; không mất dữ liệu đã nhập lúc ngoại tuyến |

## B. Tài khoản và dữ liệu
| ID | Thao tác | Kết quả mong đợi |
|---|---|---|
| B1 | Chưa đăng nhập: thử lưu mục tiêu tuần ở Tiến bộ | Báo cần đăng nhập; không lưu |
| B2 | Dữ liệu → Tài khoản: đăng nhập A bằng mã email | "Đã đăng nhập"; mã email đến trong vòng 1–2 phút |
| B3 | Đặt mục tiêu tuần, lưu; tải lại trang | Mục tiêu giữ nguyên; trạng thái đồng bộ báo đã gửi |
| B4 | Ngoại tuyến: check-in hôm nay ở Hành trình; bật mạng lại | Check-in được giữ, rồi tự gửi khi có mạng |
| B5 | Mở cùng tài khoản trên thiết bị thứ hai | Thấy mục tiêu và check-in từ thiết bị đầu |
| B6 | Đăng xuất A, đăng nhập B | Không thấy dữ liệu của A ở bất kỳ trang nào |
| B7 | (Nếu máy có dữ liệu cũ từ trước khi có tài khoản) | Được **mời** nhập, có xem trước; không tự nhập |
| B8 | (Từ V5.41.3) Đã đăng nhập, bật chế độ máy bay **hơn 1 giờ** (hoặc qua đêm), đóng hẳn rồi mở lại ứng dụng; check-in ở Hành trình; tắt chế độ máy bay | Mở được ngay, không treo; Dữ liệu → Tài khoản ghi "đang ngoại tuyến"; check-in "chờ đồng bộ", rồi tự gửi khi có mạng; không phải đăng nhập lại |
| B9 | (Từ V5.42.0) Dữ liệu → Tài khoản: tải toàn bộ dữ liệu, rồi ở "Nhập lại tệp dữ liệu tài khoản" chọn chính tệp đó trên điện thoại, bấm Xem trước | Chọn được tệp từ Tệp/Files; báo "Tài khoản đã có mọi bản ghi…", nút Nhập khóa; không có bản trùng trong Tiến bộ/Thi đấu |
| B10 | (Từ V5.43.0) Học viện: mở 6 bài khác kỹ năng (giao, trả, dink, volley, di chuyển, chiến thuật) và một bài 4.0–5.0, bấm "Xem hình động"; thử thêm khi bật "Giảm chuyển động" của máy | Chạy mượt, phụ đề đọc được, nút bấm dễ; đường bóng đúng luật (giao chéo, nảy trước khi trả, volley ngoài kitchen); giảm chuyển động thì không tự chạy |
| B11 | (Từ V5.44.0) Trên sân: tạo giáo án cá nhân, mở đồng hồ, sang phần kỹ thuật 1, bấm "Xem hình động"; bấm Bắt đầu rồi Tạm dừng; sang phần sau | Hình động không mất khi bấm đồng hồ; sang phần sau thì sơ đồ tĩnh hiện lại; đồng hồ vẫn đúng giờ |
| B12 | (Từ V5.46.2/V5.47.0) Trên điện thoại: đăng nhập bằng tài khoản admin, mở `/cms/`, chọn một bài, mở "Gắn video hàng loạt", dán 1 dòng `PU-xxx <link>`, Xem trước; rồi mở `/cms/` ở cửa sổ ẩn danh | Admin vào được, bàn phím không che nút Xem trước/Gắn vào bài, không tràn ngang; cửa sổ ẩn danh thấy "Chỉ quản trị viên" |

## C. Luồng tập (Hành trình 6 bước)
| ID | Thao tác | Kết quả mong đợi |
|---|---|---|
| C1 | Hành trình: làm theo gợi ý bước tiếp theo | Gợi ý đúng thứ tự: mục tiêu → đánh giá (tùy chọn) → chọn bài |
| C2 | Học viện: chọn một bài, bấm **Bắt đầu tập**, chạy đồng hồ từng bước 1–2 phút | Đồng hồ chạy đúng; màn hình không tắt khi đang tập (nếu máy hỗ trợ) |
| C3 | Chuyển sang trang khác rồi quay lại bài | Đồng hồ và bước đang làm không bị mất |
| C4 | Lưu điểm /20 cho bài | Điểm lưu; **không** tự tạo check-in |
| C5 | HLV cá nhân: đánh giá 6 kỹ năng, tạo giáo án | Có giáo án 60 phút |
| C6 | Trên sân: mở giáo án vừa tạo, chạy đồng hồ 6 phần | Chuyển phần đúng; tạm dừng/tiếp tục được |
| C7 | Hành trình: check-in thủ công (số phút thật) | Tiến bộ cập nhật số ngày/phút |
| C8 | Thi đấu: ghi một trận | Trận hiện trong nhật ký |

## D. Phân tích động tác (video)
| ID | Thao tác | Kết quả mong đợi |
|---|---|---|
| D1 | Tải bộ phân tích (~21 MB, nên dùng Wi-Fi) | Báo "sẵn sàng (GPU/CPU)"; ghi thời gian tải |
| D2 | Chọn một video 3–10 s có sẵn trong máy | Hiện kích thước và độ dài video; nút Phân tích bật |
| D3 | Quay video mới bằng camera | Như D2 |
| D4 | Phân tích | Có kết quả hoặc "chưa đủ dữ liệu" kèm lý do; **dán khối "Chẩn đoán hiệu năng"** vào bảng kết quả |
| D5 | Phân tích clip thứ hai trong cùng phiên | Chạy được, không báo lỗi |
| D6 | Đã đăng nhập: **Lưu số đo vào tài khoản**, tải lại trang | Số đo còn trong "Số đo đã lưu" |
| D7 | Xóa số đo vừa lưu | Biến mất khỏi danh sách |
| D8 | Mở trang trong Zalo/Messenger | Có hướng dẫn mở bằng Safari/Chrome |

## E. Cập nhật ứng dụng
| ID | Thao tác | Kết quả mong đợi |
|---|---|---|
| E1 | Sau mỗi lần có bản mới: đóng hẳn, mở lại ứng dụng | "Thông tin ứng dụng" hiện phiên bản mới; dữ liệu còn nguyên |

## Kết quả

Mỗi lần thử thêm một khối. Không ghi email, mã OTP hay nội dung riêng tư [SEC-02].

```
### <ngày> — <thiết bị>, <hệ điều hành>, <trình duyệt / PWA>
Thiết bị: <dán "Sao chép thông tin thiết bị">
A1 ✅  A2 ✅  A3 ✅  A4 ✅  A5 ✅
B1 ✅  B2 ✅ (mã đến sau ~30 s)  B3 ✅  B4 ✅  B5 ✅  B6 ✅  B7 ➖
C1 ✅  …
D1 ✅ (tải 25 s)  D4 ✅ <dán chẩn đoán>  …
E1 ✅
Lỗi: <nếu có, dán "Sao chép báo cáo lỗi">
Lỗi: <ID> — <mô tả ngắn>
```

<!-- Kết quả thật thêm bên dưới dòng này. -->
