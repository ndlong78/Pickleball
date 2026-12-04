# PICKLEUP — PRODUCT ROADMAP

**Hiện hành (04/12/2026):** V5.40.2 trên `main` (#92: bước "Đăng nhập để lưu" trong Hành trình; #91: WCAG 2.1 AA, test axe; #90: xu hướng số đo video, `video:eval`, gate-guard trên `pull_request`). G5: spike phân tích giao bóng (không đổi app) đang PR. Lịch sử từng bản: [CHANGELOG.md](CHANGELOG.md).

## Kế hoạch 12/2026 – 05/2027
Chi tiết, tiêu chí xong và việc của owner: [docs/PLAN_2026-12_2027-05.md](docs/PLAN_2026-12_2027-05.md). Trình tự (owner yêu cầu đưa "Gọn và nhanh" lên đầu, 29/11/2026):

| Giai đoạn | Nội dung |
|---|---|
| G1 — Gọn và nhanh | Tách lịch sử sang CHANGELOG, tăng tốc CI có số đo, rà thư viện vendor |
| G2 — Ổn định & chứng cứ | Checklist thiết bị thật 9 trang, chẩn đoán video trên máy thật, diễn tập khôi phục từ sao lưu production |
| G3 — Video v2 | Hiệu chỉnh ngưỡng tư thế chuẩn bị bằng bộ clip có nhãn (`ready-v2`), xu hướng số đo đã lưu |
| G4 — Người dùng mới | Hướng dẫn lần đầu, trạng thái trống/lỗi/ngoại tuyến, kiểm tra truy cập (axe) |
| G5 — Video kỹ năng thứ hai | Spike giao bóng (điểm chạm dưới thắt lưng); phát hành hoặc ghi lý do dừng |
| G6 — Vận hành bền | Theo dõi giới hạn Supabase Free, tải toàn bộ dữ liệu tài khoản, diễn tập khôi phục lần 2 |

## Mục tiêu sản phẩm
PWA huấn luyện Pickleball bằng tiếng Việt từ nhập môn đến 5.0. Điểm ứng dụng là đánh giá nội bộ, KHÔNG phải DUPR hoặc xác nhận rating thi đấu.

## Tiêu chuẩn giáo án
Mỗi buổi 60 phút: 10 phút khởi động + 3 drill (12/12/15 phút) + 6 phút kiểm tra + 5 phút thả lỏng.
Mỗi drill cần có cách tổ chức, điều kiện thực hiện, tiêu chí quan sát. Cần an toàn, đúng luật, theo dõi cải thiện và hạn chế lặp nguyên bài.

## Rủi ro và nguyên tắc
- Tiến bộ trình độ cần luyện tập thường xuyên, có phản hồi huấn luyện và thi đấu, không thể được chứng minh chỉ bằng 20 cú đánh.
- Tránh các bài tập đòi hỏi quá sức; tăng khó theo kỹ năng đã kiểm chứng.
- Giữ hỗ trợ offline nhưng cập nhật cache khi phiên bản đổi; kiểm tra cập nhật PWA thực tế.
- Khi thêm backend, phải có phương án đồng ý xử lý dữ liệu, bảo mật và sao lưu.

