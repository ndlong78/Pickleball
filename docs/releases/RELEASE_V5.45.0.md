# PickleUp V5.45.0 — Nhập lại số đo video từ tệp dữ liệu tài khoản

Phần còn lại của B5 trong [PLAN_NEXT](../PLAN_NEXT.md). Owner: "merge khi CI xanh rồi làm tiếp" (06/12/2026). Quyết định: [ADR-0012](../decisions/0012-account-reimport.md), mục bổ sung V5.45.0.

## Vì sao
V5.42.0 nhập lại được mọi dữ liệu tập từ tệp "Tải toàn bộ dữ liệu tài khoản", trừ số đo phân tích video: chúng nằm ở kho riêng (ADR-0007), nên vẫn chỉ "giữ trong tệp".

## Mới
- **Dữ liệu → Tài khoản → Nhập lại tệp dữ liệu tài khoản:** xem trước cho biết số đo video *thêm được / đã có / lỗi*.
- **Ô chọn riêng, mặc định tắt:** "Thêm cả N số đo video tài khoản chưa có". Kho video xóa hẳn khi người dùng xóa, nên ứng dụng không phân biệt được với số đo chưa từng có; ô ghi rõ số đo đã xóa sau khi tải tệp cũng sẽ được thêm lại.
- Gửi qua chính `record_video_analysis` với `client_event_id` của tệp: idempotent, nhập lại cùng tệp không tạo bản trùng. **Không đổi backend, không SQL mới.**
- Dòng sai hợp đồng của kho (kỹ năng lạ, số đo ngoài khoảng, thời gian lạ…) bị loại trước khi gửi và được đếm.
- Dừng an toàn khi hết hạn đăng nhập, mất mạng, kho đủ 2000 số đo hoặc đổi tài khoản; báo "nhập một phần", chạy lại không trùng.
- Không đụng video, khung hình hay landmark (tệp không có); không đổi `localStorage`.
- Ghi chú trong tệp tải mới: "số đo video chỉ thêm lại khi bạn chọn riêng".

## Kiểm thử
- **Unit `tests/video-reimport.test.js` (4):** payload đúng tập khóa RPC nhận; 17 dạng dòng hỏng bị loại; chỉ thêm phần thiếu, đúng thứ tự, không trùng, giới hạn 2000; phát lại/`operation_id_reused` tính là đã có, dừng khi quota/đăng nhập/mạng/đổi tài khoản.
- **Playwright `tests/video-reimport.spec.cjs` (4):** kho video giả theo hợp đồng ADR-0007 (không dùng Supabase thật, [DATA-03]) ở 390/1440 px: cần ô riêng + xác nhận, thêm đúng 2, lần hai không gửi gì; bỏ trống ô thì không đụng kho video; kho đầy thì dừng và báo.
- Phát lại theo `client_event_id` của RPC thật đã có pgTAP `supabase/tests/010_video_analyses.test.sql`.
- **Dung lượng (gzip -9):** `video-reimport-core.js` 2,3 KB, phần thêm ở `account-import-ui.js` 0,8 KB; chỉ nạp ở trang Dữ liệu.
- **Chưa** thử với tài khoản thật trên điện thoại.

## Phiên bản
App, assets và PWA `5.45.0` (`pickleup-shell-v5-45-0-stable`).
