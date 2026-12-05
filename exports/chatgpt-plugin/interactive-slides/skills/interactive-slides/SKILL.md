---
name: interactive-slides
description: "Use when converting PowerPoint (PPTX), PDF, or Markdown lecture notes into offline interactive HTML5 Reveal.js slides for digital electronics and academy courses (chuyển giáo án PPTX/PDF/MD thành bài giảng HTML5 offline Điện tử số với 19 widget, KaTeX và quiz). Not for exporting .pptx files, Google Slides, Word reports, or marketing decks."
license: ISC
metadata:
  version: "5.2.1"
---

# Interactive Slides HVHQ (v5.2.1 — ChatGPT Web Plugin & Codex)

Chuyển giáo án PPTX/PDF/Markdown (Điện tử số & học phần Học viện Hải quân) thành **1 tệp HTML5 Reveal.js 5.2 offline 100%** kèm Chalkboard (`B`/`C`), KaTeX, Toolbar 20–56px, quay số, quiz và 17 mô phỏng Điện tử số.

## Tài liệu & công cụ đi kèm

- `references/authoring-contract.md`: hợp đồng 3 marker, `.diagram-img`, `truth-table.hidden`, `kmap.indexing`.
- `references/slide-patterns.md`: 12 mẫu `<section>` chuẩn HVHQ (Bìa, KTBC, công thức, mô phỏng, bài tập, tổng kết).
- `references/pedagogy-hvhq.md`: chuẩn sư phạm HVHQ, thuật ngữ Điện tử số Tiếng Việt, bảo toàn GIF động Proteus.
- `references/widget-catalog.md`: schema JSON đủ 19 widget tương tác.
- `scripts/build_web.py` & `assets/TEMPLATE-offline.html`: trình build Python 3 stdlib và khung runtime offline.

## Quy trình 2 bước (ChatGPT Web / Code Interpreter)

1. **Dàn ý (Checkpoint):** Phân tích tệp đính kèm (`/mnt/data/*.pptx`, `.pdf`, `.md`) hoặc chủ đề → trình bày danh sách slide + phân bổ widget/quiz chờ duyệt nhanh (bỏ qua nếu yêu cầu xuất ngay).
2. **Ghi `content.md` & xuất thẳng tệp `.html` tải về:**
   - Viết `content.md` gồm 3 marker (`@@TITLE@@`, `@@THEME_OVERRIDE@@` tùy chọn, `@@SLIDES@@`), giữ ảnh bằng `<img class="diagram-img" src="image1.png" alt="Mô tả rõ">` (hoặc `slide-01-img-01.png`).
   - Chạy trực tiếp trong Code Interpreter / Python sandbox:
     ```bash
     python3 scripts/build_web.py --content content.md --template assets/TEMPLATE-offline.html --pptx /mnt/data/<file>.pptx --out /mnt/data/<slug>-offline.html
     ```
     (Hỗ trợ `--pptx auto` tự tìm `.pptx` trong `/mnt/data` hoặc CWD; giữ nguyên GIF động Proteus. Bỏ `--pptx` nếu không có PowerPoint.)
   - Xác nhận JSON trả về (`ok: true`, 0 marker thừa, 0 URL ngoài, 0 ảnh chưa tìm thấy) rồi trả trực tiếp **link tải `/mnt/data/<slug>-offline.html`**.
   - **Dự phòng (không có Code Interpreter):** xuất khối văn bản thuần 3 marker để giảng viên dán vào `merge.html` (+ kéo thả `.pptx`).

## Định dạng 3 marker chuẩn

```html
@@TITLE@@
Tên bài giảng ngắn gọn
@@THEME_OVERRIDE@@
/* Tùy chọn: chỉ ghi đè biến màu :root nếu cần */
@@SLIDES@@
<section class="slide-center">
  <h1>TIÊU ĐỀ BÀI GIẢNG</h1>
  <p class="subtitle">Học phần • Chương / Bài</p>
  <aside class="notes">Lời dẫn mở đầu cho giảng viên.</aside>
</section>
```

## Hợp đồng 19 widget (`data-widget` + `data-config`)

Dùng duy nhất `<div data-widget="<id>" data-config='{...}'></div>` (nháy đơn ngoài, JSON nháy kép trong):
- **Core (2):** `quiz` (`mcq`/`tf`/`fill`, `correct` nguyên 0-based cho MCQ, bắt buộc `explanation`), `random-picker` (`{"max":23}`).
- **Điện tử số (17):** `gate-simulator`, `truth-table`, `timing-diagram`, `circuit-builder`, `combined-circuit`, `kmap`, `number-converter`, `code-converter`, `boolean-demo`, `boolean-steps`, `ic-pinout`, `gate-conversion`, `conversion-exercise`, `tt-exercise`, `td-exercise`, `ff-simulator`, `counter-simulator`.

## Quy tắc & Tiêu chí hoàn thành

1. **Offline 100%:** Cấm `http(s)://` trong `<script>/<link>/<img>`; không xuất `<script src>`, `Reveal.initialize()` hay `@@QUIZ_ENGINE@@`.
2. **CSS token:** Không hardcode mã màu hex trong inline `style="..."` (trừ `<svg>`); dùng `var(--accent)`, `var(--bg-card)`, `var(--signal-0)`, `var(--signal-1)`.
3. **Sư phạm HVHQ:** Đủ Bìa (`<h1>`), KTBC (`random-picker`), ≥ 3 quiz, Tổng kết; **≤ 1 bài tập tương tác**/slide; mỗi `<section>` có `<aside class="notes">`; mọi `<img>` có `alt`; không lặp logo HVHQ.
4. **Kiểm chứng & Môi trường:** `scripts/build_web.py` dùng Python 3 stdlib (chạy trên Linux, macOS, Windows và Code Interpreter; đã được kiểm thử đơn vị trong kho mã nguồn gốc — chạy độc lập trong gói xuất nên không đính kèm thư mục test). Hoàn thành khi báo cáo JSON đạt `ok: true` (0 marker thừa, 0 URL ngoài, 0 ảnh lỗi) và đáp án toán học đã xác minh.
