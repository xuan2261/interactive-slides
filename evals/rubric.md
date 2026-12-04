# Thang Đánh Giá Chất Lượng Bài Giảng (Eval Rubric v5.1)

Tiêu chí chấm điểm khách quan gồm 7 chiều kỹ thuật – sư phạm (R1–R7), phiếu kiểm nghiệm trực tiếp của giảng viên và ngưỡng cổng kiểm chứng tự động khớp thực tế công cụ.

## 1. Bảy tiêu chí cốt lõi (R1–R7, thang 1–5)

| Mã | Tiêu chí | Mức 1 (Chưa đạt) | Mức 3 (Đạt tối thiểu) | Mức 5 (Xuất sắc — Chuẩn lên lớp) |
|---|---|---|---|---|
| **R1** | **Tự chứa & Offline** | Còn URL CDN/font ngoài; mở offline bị vỡ hoặc treo | Mở offline được nhưng mất icon Menu/Chalkboard hoặc lỗi ảnh | `0` request mạng khi chặn Internet; Reveal, KaTeX, Chalkboard, Menu (icon hiển thị rõ), ảnh base64/GIF động hoạt động sạch |
| **R2** | **Chính xác chuyên môn** | Sai bảng chân lý, phương trình FF, sơ đồ chân IC, luật Boolean hoặc đáp án quiz | Đúng nội dung chính nhưng nhầm thuật ngữ (ví dụ "đồng nhất" vs "cưỡng bức/Null", "hệ đếm" vs "bộ đếm") | `0` lỗi `check_logic.mjs` (gồm 5 loại FF kể cả `RS-NAND`, `quiz.verify`, `data-verify-expr`); đúng chuẩn `references/terminology-vi.md` |
| **R3** | **Tương tác & Mô phỏng** | Widget lỗi mount hoặc chỉ hiển thị tĩnh | Chạy được nhưng giản đồ xung quá nhanh, cổng có chữ bên trong, quay số lặp | Đủ 19 widget sạch; cổng lớn không chữ, dây kín; bảng trạng thái `hidden: true` mặc định; xung Đặt lại chạy từng mốc; có `td-exercise`; quay số không lặp |
| **R4** | **Sư phạm giảng đường HVHQ** | Chép nguyên khối chữ từ PPTX; nhồi 2 bài tập/slide; thiếu KTBC hoặc notes | Có fragment và quiz nhưng thiếu quay số, chưa căn đều mục tiêu hoặc thiếu notes vài slide | Đúng 8 chặng HVHQ; KTBC 1 câu/slide (ảnh gốc `.diagram-img`); `.justify-list` cho CĐR1–4; ≤1 bài tập/slide (kéo-thả + điền); ≥3 quiz Bloom; 100% slide có `<aside class="notes">` |
| **R5** | **Bố cục, Cỡ chữ & Trợ năng** | Tràn ngang, dính dấu đảo `.over`, mất nội dung khi tăng chữ | Đọc rõ ở `28px` nhưng tràn ngang hoặc kẹt cuộn khi bấm `A+` lên `56px` | Sạch cả Sáng/Tối; `28px` và `56px` không tràn ngang, cuộn dọc thực sự mượt không nhãn chữ thừa; mọi `<img>` có `naturalWidth > 0` và `alt`; logo HVHQ góc trên trái |
| **R6** | **Bao phủ nội dung nguồn** | Bỏ sót tiểu mục, thiếu ảnh câu hỏi, mất GIF Proteus hoặc bảng số liệu gốc | Giữ ý chính nhưng sót ảnh/bài tập gốc chưa giải trình | Chuyển 100% nội dung, giữ nguyên GIF động Proteus, mọi ảnh nguồn trích xuất hoặc nhúng trực tiếp hoặc ghi rõ `<!-- replaced-image: ... -->` |
| **R7** | **Hợp đồng & Bảo trì** | Hardcode màu hex nội tuyến, trộn cú pháp lỗi thời | Build ra HTML nhưng còn cảnh báo hợp đồng hoặc thiếu `notes` | 100% dùng `data-widget` + `data-config`, biến CSS & `.diagram-img` (0 mã hex nội tuyến), pass `validate.mjs --outline ... --strict` |

## 2. Phiếu kiểm nghiệm sư phạm dành cho giảng viên

Kiểm tra nhanh trên màn chiếu giảng đường trước buổi dạy (đánh dấu `[x]` khi đạt):

- [ ] **P1.** Slide 1 có đúng tiêu đề Học viện Hải quân và logo góc trên bên trái gọn gàng.
- [ ] **P2.** Slide 2 quay số chọn học viên hoạt động mượt, mặc định sĩ số 23, chỉnh được số và không lặp lại học viên đã gọi.
- [ ] **P3.** Mỗi câu Kiểm tra bài cũ nằm trên 1 slide riêng; câu có hình mạch hiển thị rõ ảnh trích xuất từ giáo án gốc (dùng `.diagram-img`, giữ nguyên GIF động nếu có).
- [ ] **P4.** Slide Mục đích – Yêu cầu (CĐR1–4) căn đều hai biên (`.justify-list`); các ý sau dấu `;` tách thành từng dòng rõ ràng.
- [ ] **P5.** Ký hiệu các phần tử logic lớn, nối dây kín, không ghi chữ bên trong thân cổng.
- [ ] **P6.** Bảng trạng thái của từng phần tử logic ẩn mặc định (`hidden: true`) và có nút bấm hiện để gọi học viên tự lập bảng trước.
- [ ] **P7.** Giản đồ xung khởi tạo ở trạng thái Đặt lại và chạy chậm từng mốc thời gian khi bấm Phát lại; bài tập giản đồ xung (`td-exercise`) thao tác kéo-thả/click mượt.
- [ ] **P8.** Mỗi slide bài tập chỉ chứa 1 bài tập; có dạng kéo-thả chip đáp án sẵn đồng thời giữ dạng điền đáp án.
- [ ] **P9.** Kiểm tra ở cả `28px` và khi bấm `A+` lên `56px` (Sáng & Tối): không tràn ngang, cuộn dọc thực tế hoạt động mượt, dấu đảo `.over` không đè dòng trên.
- [ ] **P10.** Các nút icon Menu (`M`), Bảng đen (`B`), Bút ghi chú (`C`), Speaker Notes (`S`) và hiện đáp án quiz (`R`) hiển thị rõ và hoạt động đầy đủ khi ngắt mạng.

## 3. Ngưỡng cổng tự động (Automated Gate Thresholds)

| Cổng kiểm tra | Lệnh thực thi | Ngưỡng đạt thực tế (Pass) |
|---|---|---|
| Cấu trúc & Hợp đồng | `node scripts/validate.mjs <deck.html> --outline <outline.json> --strict` | `0` error: `0` URL ngoài, `100%` JSON widget hợp lệ, `0` mã màu hex nội tuyến, `≤ 1` bài tập/slide, đủ `<aside class="notes">`, khớp slide/ảnh nguồn (tính cả `<!-- replaced-image: ... -->`) |
| Toán học & Mạch số | `node scripts/check_logic.mjs <deck.html>` | `0` sai lệch bảng chân lý (`data-verify-expr`), bìa Karnaugh, chuyển hệ đếm, 5 loại FF (kể cả `RS-NAND`) và đáp án quiz (`quiz.verify` / tự động nhận diện hệ đếm) |
| Trình duyệt Offline | `node scripts/run_py.mjs scripts/qa.py <deck.html> --screenshots-dir <dir>` | `0` console error, `0` page error, `0` external request, `0` local 404, `100%` `<img>` tải sạch (`naturalWidth > 0`), icon plugin (Menu/Chalkboard/Controls) hiển thị thật, cuộn dọc thực tế & `0` tràn ngang ở cả `28px` và `56px` |
| Tổng điểm Rubric | Trung bình R1–R7 | **≥ 4.5 / 5.0** và không có tiêu chí thành phần nào `< 4.0` |
