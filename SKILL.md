---
name: interactive-slides
description: Tạo bài giảng tương tác HTML5 offline hoàn toàn (Reveal.js) cho môn Điện tử số (và các môn học viện) từ PPTX, PDF hoặc Markdown kèm mô phỏng mạch số, quiz tự kiểm chứng và QA tự động. Dùng khi giảng viên cần chuyển giáo án sang slide tương tác giảng đường không cần Internet; không dùng cho slide marketing, Google Slides trực tuyến hoặc báo cáo Word thuần túy.
when_to_use: Use when converting PPTX, PDF, or Markdown lecture notes into offline interactive HTML5 slides; not for marketing decks, Google Slides, or Word reports.
compatibility: Linux, macOS, Windows; Node.js >=18, Python 3.10+ (python-pptx, Pillow, playwright).
metadata:
  version: "5.0.0"
  domain: "digital-electronics-education"
  platforms: "linux, macos, windows"
---

# Interactive Slides v5

## Phạm vi kích hoạt & bàn giao

- **Khi dùng (when to use):** chuyển giáo án PPTX, PDF hoặc Markdown (Điện tử số và các học phần học viện) thành 1 tệp HTML5 Reveal.js chạy offline trên giảng đường.
- **Ngoài phạm vi (not for / out of scope):** slide marketing, Google Slides trực tuyến hoặc báo cáo Word thuần túy.
- **Bàn giao:** 1 tệp `.html` tự chứa (Reveal.js 5.2, Chalkboard, CustomControls, Menu, Notes, KaTeX offline, Toolbar 20–56px, 19 widget, ảnh base64) kèm kết quả QA.

## Quy trình 6 bước

Thứ tự dưới đây bảo đảm dữ liệu bước trước làm đầu vào cho bước sau:

1. **Trích xuất:** chạy `python3 scripts/extract_source.py --input <file> --out-dir <dir>` để lấy đủ chữ, cấu trúc và ảnh gốc.
2. **Duyệt dàn ý (Checkpoint):** đối chiếu `references/pedagogy-hvhq.md`, lập dàn ý kèm phân bổ widget/bài tập và chờ giảng viên duyệt.
3. **Soạn nội dung:** viết 3 marker `@@TITLE@@`, `@@THEME_OVERRIDE@@` (tùy chọn), `@@SLIDES@@` và cú pháp `<div data-widget="<name>" data-config='{...}'></div>` (`references/authoring-contract.md`). Không dùng URL CDN vì phòng học ngoại tuyến; không tự gõ base64 ảnh vì bộ build tự nhúng từ tệp cục bộ.
4. **Build offline:** chạy `node scripts/build.mjs --content <content.html> --out <deck.html>` (hoặc `--src <src.html>`). Không cần `@@QUIZ_ENGINE@@` vì runtime đã nằm sẵn trong `templates/deck.html`.
5. **Kiểm chứng 3 cổng:**
   - `node scripts/validate.mjs <deck.html> --outline <outline.json> --strict`
   - `node scripts/check_logic.mjs <deck.html>`
   - `python3 scripts/qa.py <deck.html> --screenshots-dir <dir>`
6. **Bàn giao:** gửi tệp HTML offline và báo cáo 3 cổng. Nếu thiếu Playwright khiến QA trình duyệt chưa chạy, báo rõ trạng thái một phần thay vì đánh dấu đạt.

## Tài liệu tham chiếu (nạp theo tình huống)

| Tài liệu | Khi nào nạp |
|---|---|
| `references/authoring-contract.md` | Soạn `@@TITLE@@`/`@@SLIDES@@`, JSON `quiz`/`random-picker`, KaTeX, ảnh, CSS token |
| `references/widget-catalog.md` | Tra cứu schema 19 widget (tự sinh qua `scripts/build.mjs --generate-catalog`) |
| `references/slide-patterns.md` | Lấy 12 mẫu `<section>` chuẩn cho bìa, KTBC, cổng logic, bài tập, tổng kết |
| `references/pedagogy-hvhq.md` | Lập dàn ý và rà soát chuẩn sư phạm giảng đường HVHQ |
| `references/terminology-vi.md` | Chuẩn hóa thuật ngữ Điện tử số, CĐR1–4 và tránh lỗi công thức |
| `references/subject-adapter.md` | Mở rộng widget cho môn học khác ngoài Điện tử số |

## Tiêu chí hoàn thành (Definition of Done)

Bài giảng đạt chuẩn hoàn tất (done) khi có bằng chứng kiểm chứng (verification evidence):

- `validate.mjs --strict` pass: 0 lỗi cấu trúc, 0 URL ngoài, 100% slide/ảnh nguồn được chuyển.
- `check_logic.mjs` pass: 0 sai lệch bảng chân lý, Boolean, K-map, hệ đếm và đáp án quiz.
- `qa.py` pass offline: 0 lỗi console/page, 0 ảnh vỡ, cỡ chữ 56px không tràn ngang.
- Đạt rubric `evals/rubric.md`: ≤1 bài tập/slide, bảng trạng thái ẩn mặc định có nút hiện, giản đồ xung ở Đặt lại chạy từng mốc, mọi slide có `<aside class="notes">`.

## Môi trường & Script

- **OS:** Linux, macOS, Windows | **Deps:** Node.js ≥ 18, Python 3.10+ (`python-pptx`, `Pillow`, `playwright`).
- **Scripts:** `scripts/extract_source.py`, `scripts/build.mjs`, `scripts/validate.mjs`, `scripts/check_logic.mjs`, `scripts/qa.py`, `scripts/export_bundles.mjs` (unit tests tại `scripts/tests/`).
