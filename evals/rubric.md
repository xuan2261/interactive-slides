# Thang Đánh Giá Chất Lượng Bài Giảng (Eval Rubric)

Tiêu chí chấm điểm khách quan gồm 7 chiều kỹ thuật – sư phạm (R1–R7), phiếu kiểm nghiệm trực tiếp (Đa môn `U1–U5` và HVHQ/Điện tử số `P1–P10`), cùng ngưỡng cổng kiểm chứng tự động khớp với từng hồ sơ (`--profile general|hvhq`, v6.0.0).

## 1. Bảy tiêu chí cốt lõi (R1–R7, thang 1–5)

| Mã | Tiêu chí | Mức 1 (Chưa đạt) | Mức 3 (Đạt tối thiểu) | Mức 5 (Xuất sắc — Chuẩn lên lớp) |
|---|---|---|---|---|
| **R1** | **Tự chứa & Offline** | Còn URL CDN/font ngoài; mở offline bị vỡ hoặc treo | Mở offline được nhưng mất icon Menu/Chalkboard, thừa KaTeX/pack không dùng hoặc lỗi ảnh | `0` request mạng khi chặn Internet; Reveal, Chalkboard, Menu (icon rõ), ảnh base64/GIF động sạch; tự cắt gọn KaTeX/pack qua `--pack auto` (phi-STEM core-only `≤ 450 KB`; có `universal` không KaTeX `≤ 600 KB`) |
| **R2** | **Chính xác chuyên môn** | Sai kiến thức/số liệu/công thức chuyên môn; sai đồ thị tình huống, tọa độ điểm nóng hoặc bảng chân lý/FF/K-map | Đúng nội dung chính nhưng còn lỗi nhỏ về đơn vị, ký hiệu, biên công thức hoặc thuật ngữ | `0` lỗi `check_logic.mjs`: sạch `universal-quiz` (`mcq`/`tf`/`fill`/`cloze` + `tolerance` + `verify.kind="formula"`), sạch `verifiers/universal.mjs` (`diagram-hotspot` `[0,100]`, `branching-scenario` không nút cụt, `parametric-plot` không `NaN`), và nếu dùng `dtso` thì sạch 100% K-map, bảng chân lý, hệ đếm, 5 loại FF (`RS-NAND`), `quiz.verify` & `references/terminology-vi.md` |
| **R3** | **Tương tác & Mô phỏng** | Widget lỗi mount (`.widget-error`) hoặc bài giảng hoàn toàn tĩnh không có tương tác | Có widget cơ bản nhưng phản hồi thiếu giải thích, quay số lặp, hoặc mô phỏng DTSo/Universal bị kẹt trạng thái | **Đa môn & Phổ quát:** `quiz` (`mcq`/`tf`/`fill`/`cloze` + `tolerance`) phản hồi + giải thích tức thì, `random-picker` (`items[]`/`max`) không lặp, đủ/đúng `diagram-hotspot` (slot `<svg>`/`.diagram-img`), `match-order`, `branching-scenario`, `parametric-plot` (`EduMathExpr`, không `eval`) theo biến CSS.<br>**DTSo:** đủ widget `dtso` liên quan; cổng lớn không chữ, dây kín; `truth-table` `hidden: true` mặc định; xung Đặt lại chạy từng mốc |
| **R4** | **Sư phạm giảng đường (Đa môn & HVHQ)** | Chép nguyên khối chữ từ nguồn; nhồi ≥ 2 bài tập/slide; thiếu quiz hoặc thiếu `<aside class="notes">` | Có `fragment` và quiz nhưng thiếu quay số/tương tác, nhịp trình chiếu dồn hoặc sót `notes` vài slide | **Đa môn (`general`):** đúng nhịp **5 chặng** (`pedagogy-general.md`), `fragment fade-up` 3–5 ý/slide, **≥ 2 quiz** (khuyến nghị 2–3+ Bloom), `≤ 1` bài tập/slide (`match-order`, `branching-scenario`, DTSo), `100%` slide có `notes`, UI đồng bộ `lang` (`vi`/`en`).<br>**HVHQ (`hvhq`):** đúng **8 chặng** (`pedagogy-hvhq.md`), KTBC `random-picker` + 1 câu/slide (`.diagram-img`), `.justify-list` CĐR1–4, **≥ 3 quiz** Bloom, `≤ 1` bài tập/slide, `100%` `notes` |
| **R5** | **Bố cục, Cỡ chữ & Trợ năng** | Tràn ngang/dọc ở `28px` (`scrollHeight > 720px`), dính dấu đảo `.over`, mất nội dung khi tăng chữ hoặc đè logo | Đọc ổn ở `28px` nhưng tràn dọc/ngang hoặc kẹt cuộn ở `56px` hoặc thừa khoảng đệm logo khi không có logo | Sạch cả Sáng/Tối (`0` hex nội tuyến); `28px` không tràn ngang và `scrollHeight ≤ 720px`; `56px` (`A+`) không tràn ngang, cuộn dọc mượt không nhãn chữ thừa; `100%` `<img>` có `naturalWidth > 0` & `alt`; đúng logo (`has-deck-logo` khi bật, hoặc `logo_indent_leaks = []` khi `logo: "none"`) |
| **R6** | **Bao phủ nội dung nguồn** | Bỏ sót tiểu mục, thiếu bảng tra cứu/sơ đồ câu hỏi, mất GIF Proteus hoặc số liệu gốc | Giữ ý chính nhưng sót ảnh/bảng/bài tập gốc chưa giải trình | Chuyển `100%` nội dung trọng tâm, giữ nguyên GIF động, mọi ảnh nguồn trích xuất hoặc nhúng trực tiếp hoặc ghi rõ `<!-- replaced-image: ... -->` |
| **R7** | **Hợp đồng & Bảo trì** | Hardcode màu hex nội tuyến, nhét SVG vào JSON thay vì slot-content, sai JSON `data-config` | Build ra HTML nhưng còn cảnh báo hợp đồng hoặc thiếu `notes` | `100%` dùng `data-widget` + `data-config` (slot-content cho `diagram-hotspot`), `@@META@@`, biến CSS & `.diagram-img`, pass `validate.mjs --profile general\|hvhq [--outline ...] --strict` |

## 2. Phiếu kiểm nghiệm sư phạm dành cho giảng viên

### 2a. Phiếu Phổ quát Đa môn (`U1–U5` — dùng cho `--profile general`)

- [ ] **U1.** Slide 1 có `<h1>`, phụ đề môn học/chương và phím tắt gợi ý; nếu `"logo": "none"` thì `<h2>` dùng toàn bộ chiều rộng (`margin-left: 0`).
- [ ] **U2.** Slide Mục tiêu nêu 2–4 chuẩn đầu ra đo lường được; các slide nội dung dùng `fragment fade-up` (3–5 ý gọn), kèm KaTeX (nếu cần định lượng) và SVG/ảnh `.diagram-img` hoặc `diagram-hotspot` / `parametric-plot` rõ nét.
- [ ] **U3.** Có tối thiểu **2–3 câu `quiz`** (`mcq`/`tf`/`fill`/`cloze` + `tolerance`), tối đa `1` bài tập/slide (`match-order`, `branching-scenario`, DTSo), và `random-picker` (`items[]` hoặc `max`) đồng bộ đúng ngôn ngữ `vi`/`en`.
- [ ] **U4.** Kiểm tra cả chế độ Sáng/Tối (`0` hex nội tuyến): `28px` vừa khung `1280×720` (`scrollHeight ≤ 720px`, không tràn ngang), `56px` (`A+`) cuộn dọc mượt không cắt chữ.
- [ ] **U5.** `100%` `<section>` có `<aside class="notes">`, `100%` `<img>` có `alt` mô tả (`naturalWidth > 0`), và phím `M`/`B`/`C`/`S`/`R` chạy sạch khi ngắt mạng.

### 2b. Phiếu Chuyên biệt HVHQ & Điện tử số (`P1–P10` — dùng cho `--profile hvhq`)

Kiểm tra thêm trên màn chiếu giảng đường trước buổi dạy (đánh dấu `[x]` khi đạt):

- [ ] **P1.** Slide 1 có đúng tiêu đề Học viện Hải quân và logo `.hvhq-logo` góc trên bên trái gọn gàng.
- [ ] **P2.** Slide 2 quay số chọn học viên hoạt động mượt, mặc định sĩ số `23`, chỉnh được số và không lặp lại học viên đã gọi.
- [ ] **P3.** Mỗi câu Kiểm tra bài cũ nằm trên 1 slide riêng; câu có hình mạch hiển thị rõ ảnh trích xuất từ giáo án gốc (dùng `.diagram-img`, giữ nguyên GIF động nếu có).
- [ ] **P4.** Slide Mục đích – Yêu cầu (`CĐR1–CĐR4`) căn đều hai biên (`.justify-list`); các ý sau dấu `;` tách thành từng dòng rõ ràng.
- [ ] **P5.** Ký hiệu các phần tử logic lớn, nối dây kín, không ghi chữ bên trong thân cổng.
- [ ] **P6.** Bảng trạng thái của từng phần tử logic ẩn mặc định (`hidden: true`) và có nút bấm hiện để gọi học viên tự lập bảng trước.
- [ ] **P7.** Giản đồ xung khởi tạo ở trạng thái Đặt lại và chạy chậm từng mốc thời gian khi bấm Phát lại; bài tập giản đồ xung (`td-exercise`) thao tác kéo-thả/click mượt.
- [ ] **P8.** Mỗi slide bài tập chỉ chứa 1 bài tập; có dạng kéo-thả chip đáp án sẵn đồng thời giữ dạng điền đáp án.
- [ ] **P9.** Kiểm tra ở cả `28px` và khi bấm `A+` lên `56px` (Sáng & Tối): không tràn ngang/dọc ở `28px`, cuộn dọc thực tế hoạt động mượt ở `56px`, dấu đảo `.over` không đè dòng trên.
- [ ] **P10.** Các nút icon Menu (`M`), Bảng đen (`B`), Bút ghi chú (`C`), Speaker Notes (`S`) và hiện đáp án quiz (`R`) hiển thị rõ và hoạt động đầy đủ khi ngắt mạng.

## 3. Ngưỡng cổng tự động (Automated Gate Thresholds)

| Cổng kiểm tra | Lệnh thực thi | Ngưỡng đạt thực tế (Pass) |
|---|---|---|
| Cấu trúc & Hợp đồng | `node scripts/validate.mjs <deck.html> --profile <general\|hvhq> [--min-quizzes <2\|3>] [--outline <outline.json>] --strict` | `0` error: `0` URL ngoài, `100%` JSON widget hợp lệ (`quiz` gồm `cloze`, `diagram-hotspot` slot-content), `0` mã màu hex nội tuyến, `≤ 1` bài tập/slide (`match-order`, `branching-scenario`, DTSo), `100%` `notes`, BCP-47 `lang`; khớp `--outline` & `--profile` |
| Logic & Chuyên môn | `node scripts/check_logic.mjs <deck.html>` | `0` sai lệch: luôn chạy `universal-quiz` (`mcq`/`tf`/`fill`/`cloze`, `tolerance`, `verify.kind="formula"` qua `EduMathExpr`); tự nạp `verifiers/universal.mjs` (đồ thị `branching-scenario`, tọa độ `diagram-hotspot`, biên `parametric-plot`) và `verifiers/dtso.mjs` khi có `dtso` |
| Trình duyệt Offline | `node scripts/run_py.mjs scripts/qa.py <deck.html> --screenshots-dir <dir>` | `0` console error, `0` page error, `0` external request, `0` local 404, `100%` `<img>` `naturalWidth > 0`, `logo_h2_overlaps = []`, `logo_indent_leaks = []`, icon plugin hiển thị thật, test click `quiz`, `random-picker` và widget `universal`, `28px` không tràn ngang/dọc (`≤ 720px`) & `56px` cuộn dọc mượt |
| Tổng điểm Rubric | Trung bình R1–R7 | **≥ 4.5 / 5.0** và không có tiêu chí thành phần nào `< 4.0` |
