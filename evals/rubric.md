# Thang Đánh Giá Chất Lượng Bài Giảng (Eval Rubric v5)

Tiêu chí chấm điểm khách quan gồm 7 chiều kỹ thuật – sư phạm (R1–R7), phiếu kiểm nghiệm trực tiếp của giảng viên và ngưỡng vượt qua tự động.

## 1. Bảy tiêu chí cốt lõi (R1–R7, thang 1–5)

| Mã | Tiêu chí | Mức 1 (Chưa đạt) | Mức 3 (Đạt tối thiểu) | Mức 5 (Xuất sắc — Chuẩn lên lớp) |
|---|---|---|---|---|
| **R1** | **Tự chứa & Offline** | Còn URL CDN/font ngoài; mở offline bị vỡ hoặc treo | Mở offline được nhưng thiếu icon Menu, lỗi nền Chalkboard hoặc KaTeX | 0 request mạng khi chặn Internet; Reveal, KaTeX, Chalkboard, Menu, ảnh base64 hoạt động sạch |
| **R2** | **Chính xác chuyên môn** | Sai bảng chân lý, phương trình FF, sơ đồ chân IC hoặc đáp án quiz | Đúng nội dung chính nhưng lẫn thuật ngữ (ví dụ "hệ đếm" thay "bộ đếm") | 0 lỗi `check_logic.mjs`; chuẩn thuật ngữ Việt và công thức (`references/terminology-vi.md`) |
| **R3** | **Tương tác & Mô phỏng** | Widget lỗi mount hoặc chỉ hiển thị tĩnh | Chạy được nhưng giản đồ xung quá nhanh, cổng có chữ bên trong, quay số lặp | Đủ 19 widget sạch; cổng lớn không chữ, dây kín; bảng trạng thái ẩn mặc định có nút hiện; xung Đặt lại chạy từng mốc; quay số không lặp |
| **R4** | **Sư phạm giảng đường HVHQ** | Chép nguyên khối chữ từ PPTX; nhồi 2 bài tập/slide; thiếu KTBC | Có fragment và quiz nhưng thiếu quay số, chưa căn đều mục tiêu hoặc thiếu notes | Đúng trình tự 8 chặng HVHQ; KTBC 1 câu/slide (kèm ảnh gốc); `.justify-list` cho CĐR1–4; ≤1 bài tập/slide (có kéo-thả + điền); ≥3 quiz Bloom; đủ speaker notes |
| **R5** | **Bố cục, Cỡ chữ & Trợ năng** | Tràn ngang, dính dấu đảo `.over`, mất nội dung khi tăng chữ | Đọc rõ ở 28px nhưng tràn hoặc vỡ khi bấm `A+` lên 56px | Sạch cả Sáng/Tối; `A±` 20–56px không tràn ngang, cuộn dọc mượt không nhãn chữ thừa; logo HVHQ góc trên trái; đạt WCAG AA/AAA và nút ≥44px |
| **R6** | **Bao phủ nội dung nguồn** | Bỏ sót tiểu mục, thiếu ảnh câu hỏi hoặc bảng số liệu gốc | Giữ ý chính nhưng sót hình minh họa hoặc bài tập trong giáo án | Chuyển đầy đủ 100% nội dung và hình trích xuất khớp với dàn ý đã duyệt |
| **R7** | **Hợp đồng & Bảo trì** | Hardcode màu hex, trộn nhiều cú pháp widget lỗi thời | Build ra HTML nhưng còn cảnh báo hợp đồng hoặc JSON không chuẩn | 100% dùng `data-widget` + `data-config`, biến CSS chuẩn, pass `validate.mjs --strict` |

## 2. Phiếu kiểm nghiệm sư phạm dành cho giảng viên

Kiểm tra nhanh trên màn chiếu giảng đường trước buổi dạy (đánh dấu `[x]` khi đạt):

- [ ] **P1.** Slide 1 có đúng tiêu đề Học viện Hải quân và logo góc trên bên trái gọn gàng.
- [ ] **P2.** Slide 2 quay số chọn học viên hoạt động mượt, mặc định sĩ số 23, chỉnh được số và không lặp lại học viên đã gọi.
- [ ] **P3.** Mỗi câu Kiểm tra bài cũ nằm trên 1 slide riêng; câu có hình mạch hiển thị rõ ảnh trích xuất từ giáo án gốc.
- [ ] **P4.** Slide Mục đích – Yêu cầu (CĐR1–4) căn đều hai biên (`.justify-list`); các ý sau dấu `;` tách thành từng dòng rõ ràng.
- [ ] **P5.** Ký hiệu các phần tử logic lớn, nối dây kín, không ghi chữ bên trong thân cổng.
- [ ] **P6.** Bảng trạng thái của từng phần tử logic ẩn mặc định và có nút bấm hiện để gọi học viên tự lập bảng trước.
- [ ] **P7.** Giản đồ xung khởi tạo ở trạng thái Đặt lại và chạy chậm từng mốc thời gian khi bấm Phát lại.
- [ ] **P8.** Mỗi slide bài tập chỉ chứa 1 bài tập; có dạng kéo-thả chip đáp án sẵn đồng thời giữ dạng điền đáp án.
- [ ] **P9.** Bấm `A+` tăng cỡ chữ tới 56px và chuyển Sáng/Tối đều không tràn ngang, dấu đảo `.over` không đè lên dòng trên.
- [ ] **P10.** Phím `M` (Menu), `B` (Bảng đen), `C` (Bút ghi chú), `S` (Speaker Notes) và `R` (hiện đáp án quiz) hoạt động đầy đủ khi ngắt mạng.

## 3. Ngưỡng cổng tự động (Automated Gate Thresholds)

| Cổng kiểm tra | Lệnh thực thi | Ngưỡng đạt (Pass) |
|---|---|---|
| Cấu trúc & Hợp đồng | `node scripts/validate.mjs <deck.html> --outline <outline.json> --strict` | `0` error (0 URL ngoài, 100% JSON widget hợp lệ, đủ slide nguồn) |
| Toán học & Mạch số | `node scripts/check_logic.mjs <deck.html>` | `0` sai lệch chân trị, bìa Karnaugh, chuyển hệ đếm, đáp án quiz |
| Trình duyệt Offline | `python3 scripts/qa.py <deck.html> --screenshots-dir <dir>` | `0` console error, `0` page error, `0` failed network request, `0` ảnh vỡ, `0` tràn ngang ở `28px` và `56px` |
| Tổng điểm Rubric | Trung bình R1–R7 | **≥ 4.5 / 5.0** và không có tiêu chí thành phần nào `< 4.0` |
