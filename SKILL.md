---
name: interactive-slides
description: Tạo bài giảng tương tác HTML5 offline hoàn toàn (Reveal.js) cho môn Điện tử số và các học phần học viện từ PowerPoint (PPTX), PDF hoặc Markdown kèm mô phỏng mạch số, quiz tự kiểm chứng và QA tự động. Dùng khi giảng viên cần chuyển giáo án sang slide tương tác giảng đường không cần Internet; không dùng để xuất tệp .pptx mới, không dùng cho trình diễn walkthrough kiến trúc mã nguồn (ak-preview), slide marketing, Google Slides trực tuyến hoặc báo cáo Word thuần túy.
when_to_use: Use when converting PowerPoint (PPTX), PDF, or Markdown lecture notes into offline interactive HTML5 Reveal.js slides; not for exporting new .pptx files, codebase walkthroughs (ak-preview), marketing decks, online Google Slides, or Word reports.
compatibility: "Linux, macOS, Windows; Node.js >=18, Python 3.10+ (requirements.txt)"
metadata:
  version: "5.2.1"
  domain: "digital-electronics-education"
  platforms: "linux, macos, windows"
---

# Interactive Slides v5.2.1

## Phạm vi & bàn giao

- **Khi dùng:** chuyển PPTX/PDF/Markdown (Điện tử số & học phần học viện) sang 1 tệp HTML5 Reveal.js offline.
- **Ngoài phạm vi (not for):** xuất `.pptx` mới, walkthrough mã nguồn (`ak-preview`), marketing, Google Slides trực tuyến, Word thuần túy.
- **Bàn giao:** 1 tệp `.html` tự chứa (Reveal.js 5.2, Chalkboard, CustomControls, Menu, Notes, KaTeX, Toolbar 20–56px, 19 widget, base64) + báo cáo QA.

## Quy trình 6 bước

1. **Trích xuất:** `node scripts/run_py.mjs scripts/extract_source.py --input <file> --out-dir <dir>` (chữ, dàn ý, ảnh gốc, giữ GIF Proteus).
2. **Duyệt dàn ý (Checkpoint):** đối chiếu `references/pedagogy-hvhq.md`, lập dàn ý phân bổ widget/bài tập, chờ giảng viên duyệt.
3. **Soạn nội dung:** viết `@@TITLE@@`, `@@THEME_OVERRIDE@@` (tùy chọn), `@@SLIDES@@`, `<div data-widget="<name>" data-config='{...}'></div>` (`references/authoring-contract.md`). Thay ảnh PPTX bằng widget cần `<!-- replaced-image: filename (lý do) -->` cho `--outline --strict`. Không dùng URL CDN/hex nội tuyến (dùng `.diagram-img`).
4. **Build offline:** `node scripts/build.mjs --content <content.html> --out <deck.html>` (tự nhúng ảnh vào `templates/deck.html`).
5. **Kiểm chứng 3 cổng:**
   - `node scripts/validate.mjs <deck.html> --outline <outline.json> --strict`
   - `node scripts/check_logic.mjs <deck.html>`
   - `node scripts/run_py.mjs scripts/qa.py <deck.html> --screenshots-dir <dir>`
6. **Bàn giao:** gửi HTML offline + báo cáo 3 cổng (thiếu Playwright thì báo trạng thái một phần).

## Tài liệu tham chiếu

| Tài liệu | Khi nào nạp |
|---|---|
| `references/authoring-contract.md` | Marker, `quiz`/`verify`, `data-verify-expr`, `kmap.indexing`, `truth-table.hidden`, `.diagram-img` |
| `references/widget-catalog.md` | Schema 19 widget (tự sinh: `build.mjs --generate-catalog`) |
| `references/slide-patterns.md` | 12 mẫu `<section>` chuẩn (bìa, KTBC, cổng logic, `td-exercise`, tổng kết) |
| `references/pedagogy-hvhq.md` | Chuẩn sư phạm giảng đường HVHQ, K-map Binary→Gray, GIF Proteus |
| `references/terminology-vi.md` | Thuật ngữ Điện tử số, CĐR1–4, Đồng nhất vs Cưỡng bức/Null, 5 loại FF |
| `references/subject-adapter.md` | Mở rộng widget cho môn học khác |

## Definition of Done

Hoàn tất (done) khi đủ bằng chứng kiểm chứng (verification evidence):

- `validate.mjs --outline ... --strict` pass: 0 lỗi, 0 URL ngoài, 0 hex nội tuyến, đủ ảnh nguồn (`replaced-image`) và `<aside class="notes">`.
- `check_logic.mjs` pass: 0 sai lệch bảng chân lý, Boolean, K-map, hệ đếm, 5 loại FF và quiz.
- `qa.py` pass offline: 0 lỗi console/page, 0 ảnh vỡ, hiện icon plugin, 28px/56px cuộn mượt không tràn ngang.
- Đạt `evals/rubric.md`: ≤1 bài tập/slide, bảng trạng thái ẩn mặc định, giản đồ xung Đặt lại theo từng mốc.

## Môi trường & Script

- **Setup:** Linux, macOS, Windows | Node ≥ 18, Python 3.10+ (`pip install -r requirements.txt`, `playwright install chromium`).
- **Python:** gọi `node scripts/run_py.mjs ...` (tránh stub MS Store trên Windows).
- **Scripts:** `run_py.mjs`, `extract_source.py`, `build.mjs`, `build_web.py`, `validate.mjs`, `check_logic.mjs`, `qa.py`, `export_bundles.mjs` (`npm test`).
- **Đóng gói đa nền tảng:** `node scripts/export_bundles.mjs` xuất từ 1 nguồn chung **Gemini Web Skill** (`exports/gemini-skill/interactive-slides-gemini-skill.zip`), **ChatGPT Web Plugin** (`exports/chatgpt-plugin/interactive-slides-chatgpt-plugin.zip` + `.agents/plugins/marketplace.json`) và GPTs/Gems dự phòng.
