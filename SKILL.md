---
name: interactive-slides
description: Tạo bài giảng tương tác HTML5 offline hoàn toàn (Reveal.js) cho môn Điện tử số và các học phần học viện từ PowerPoint (PPTX), PDF hoặc Markdown kèm mô phỏng mạch số, quiz tự kiểm chứng và QA tự động. Dùng khi giảng viên cần chuyển giáo án sang slide tương tác giảng đường không cần Internet; không dùng để xuất tệp .pptx mới, không dùng cho trình diễn walkthrough kiến trúc mã nguồn (ak-preview), slide marketing, Google Slides trực tuyến hoặc báo cáo Word thuần túy.
when_to_use: Use when converting PowerPoint (PPTX), PDF, or Markdown lecture notes into offline interactive HTML5 Reveal.js slides; not for exporting new .pptx files, codebase walkthroughs (ak-preview), marketing decks, online Google Slides, or Word reports.
compatibility: "Linux, macOS, Windows; Node.js >=18, Python 3.10+ (requirements.txt)"
metadata:
  version: "5.1.0"
  domain: "digital-electronics-education"
  platforms: "linux, macos, windows"
---

# Interactive Slides v5.1

## Phạm vi kích hoạt & bàn giao

- **Khi dùng:** chuyển giáo án PowerPoint (PPTX), PDF hoặc Markdown (Điện tử số & học phần học viện) sang 1 tệp HTML5 Reveal.js offline.
- **Ngoài phạm vi (not for):** xuất `.pptx` mới, walkthrough mã nguồn (`ak-preview`), slide marketing, Google Slides trực tuyến, báo cáo Word thuần túy.
- **Bàn giao:** 1 tệp `.html` tự chứa (Reveal.js 5.2, Chalkboard, CustomControls, Menu, Notes, KaTeX offline, Toolbar 20–56px, 19 widget, ảnh base64) + kết quả QA.

## Quy trình 6 bước

Thứ tự dưới đây bảo đảm đầu ra bước trước làm đầu vào bước sau:

1. **Trích xuất:** `node scripts/run_py.mjs scripts/extract_source.py --input <file> --out-dir <dir>` (chữ, dàn ý, ảnh gốc, giữ GIF động Proteus).
2. **Duyệt dàn ý (Checkpoint):** đối chiếu `references/pedagogy-hvhq.md`, lập dàn ý phân bổ widget/bài tập và chờ giảng viên duyệt.
3. **Soạn nội dung:** viết 3 marker `@@TITLE@@`, `@@THEME_OVERRIDE@@` (tùy chọn), `@@SLIDES@@` và `<div data-widget="<name>" data-config='{...}'></div>` (`references/authoring-contract.md`). Khi thay ảnh tĩnh PPTX bằng widget, thêm `<!-- replaced-image: filename (lý do) -->` để `--outline --strict` pass. Không dùng URL CDN hay hex nội tuyến (dùng `.diagram-img`).
4. **Build offline:** `node scripts/build.mjs --content <content.html> --out <deck.html>` (tự nhúng ảnh cục bộ vào `templates/deck.html`).
5. **Kiểm chứng 3 cổng:**
   - `node scripts/validate.mjs <deck.html> --outline <outline.json> --strict`
   - `node scripts/check_logic.mjs <deck.html>`
   - `node scripts/run_py.mjs scripts/qa.py <deck.html> --screenshots-dir <dir>`
6. **Bàn giao:** gửi tệp HTML offline + báo cáo 3 cổng (thiếu Playwright thì báo trạng thái một phần).

## Tài liệu tham chiếu (nạp theo tình huống)

| Tài liệu | Khi nào nạp |
|---|---|
| `references/authoring-contract.md` | Marker, `quiz`/`verify`, `data-verify-expr`, `kmap.indexing`, `truth-table.hidden`, `.diagram-img` |
| `references/widget-catalog.md` | Schema 19 widget (tự sinh qua `build.mjs --generate-catalog`) |
| `references/slide-patterns.md` | 12 mẫu `<section>` chuẩn (bìa, KTBC, cổng logic, `td-exercise`, tổng kết) |
| `references/pedagogy-hvhq.md` | Chuẩn sư phạm giảng đường HVHQ, K-map Binary→Gray, GIF Proteus |
| `references/terminology-vi.md` | Thuật ngữ Điện tử số, CĐR1–4, Đồng nhất vs Cưỡng bức/Null, 5 loại FF |
| `references/subject-adapter.md` | Mở rộng widget cho môn học khác ngoài Điện tử số |

## Tiêu chí hoàn thành (Definition of Done)

Hoàn tất (done) khi có bằng chứng kiểm chứng (verification evidence):

- `validate.mjs --outline ... --strict` pass: 0 lỗi, 0 URL ngoài, 0 hex nội tuyến, đủ ảnh nguồn (`replaced-image`) và `<aside class="notes">`.
- `check_logic.mjs` pass: 0 sai lệch bảng chân lý, Boolean, K-map, hệ đếm, 5 loại FF và quiz.
- `qa.py` pass offline: 0 lỗi console/page, 0 ảnh vỡ, icon plugin hiển thị, 28px/56px cuộn mượt không tràn ngang.
- Đạt `evals/rubric.md`: ≤1 bài tập/slide, bảng trạng thái ẩn mặc định, giản đồ xung Đặt lại chạy từng mốc.

## Môi trường & Script

- **OS & Setup:** Linux, macOS, Windows | Node.js ≥ 18, Python 3.10+ (`pip install -r requirements.txt`, `playwright install chromium`).
- **Python xuyên nền tảng:** gọi `node scripts/run_py.mjs ...` (tránh stub `python3` MS Store trên Windows).
- **Scripts:** `run_py.mjs`, `extract_source.py`, `build.mjs`, `validate.mjs`, `check_logic.mjs`, `qa.py`, `export_bundles.mjs` (`npm test`).
