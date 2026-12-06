---
name: interactive-slides
description: Tạo bài giảng HTML5 offline (Reveal.js) cho mọi môn (STEM, Kinh tế, Luật, Lịch sử, Y học, Ngoại ngữ, Quân sự, Điện tử số) từ PowerPoint (PPTX), PDF, Markdown kèm quiz (mcq/tf/fill/cloze), widget phổ quát, tự cắt gọn KaTeX/pack và QA. Không dùng xuất .pptx mới, walkthrough mã nguồn (ak-preview), marketing, Google Slides trực tuyến hay báo cáo Word.
when_to_use: Use when converting PowerPoint (PPTX), PDF, or Markdown lecture notes for any subject (STEM, Economics, Law, History, Medicine, Languages, Military, Digital Electronics) into 100% offline interactive HTML5 Reveal.js slides; not for exporting .pptx, codebase walkthroughs (ak-preview), marketing decks, online Google Slides, or Word reports.
compatibility: "Linux, macOS, Windows; Node.js >=18, Python 3.10+ (requirements.txt)"
metadata:
  version: "6.0.0"
  domain: "multi-subject-education"
  platforms: "linux, macos, windows"
---

# Interactive Slides v6.0.0

## Phạm vi & bàn giao

- **Khi dùng:** chuyển PPTX/PDF/Markdown mọi môn sang 1 file HTML5 Reveal.js offline.
- **Not for:** xuất `.pptx` mới, walkthrough mã nguồn (`ak-preview`), marketing, Google Slides trực tuyến, báo cáo Word.
- **Đầu ra:** 1 file `.html` tự chứa (Reveal.js 5.2, Chalkboard, Menu, Notes, Toolbar 20–56px, UI `vi`/`en`, `quiz`, `random-picker`, gói `universal`: `diagram-hotspot`, `match-order`, `branching-scenario`, `parametric-plot`, tự cắt gọn pack/KaTeX, ảnh base64) + QA.

## Quy trình 6 bước

1. **Trích xuất:** `node scripts/run_py.mjs scripts/extract_source.py --input <file> --out-dir <dir>` (chữ, dàn ý, ảnh, GIF).
2. **Duyệt dàn ý:** theo `references/pedagogy-general.md` (hoặc `references/pedagogy-hvhq.md` tại HVHQ), phân bổ widget/quiz, chờ duyệt.
3. **Soạn nội dung:** viết `@@META@@` (`{"lang":"vi"|"en","profile":"general"|"hvhq","packs":["auto"],"logo":"none"}`), `@@TITLE@@`, `@@THEME_OVERRIDE@@`, `@@SLIDES@@`, `<div data-widget="<name>" data-config='{...}'></div>` (`quiz` hỗ trợ `mcq`/`tf`/`fill`/`cloze` + `verify.kind="formula"`; `diagram-hotspot` đặt `<svg>`/`<img>` trong slot `<div>`). Cấm CDN URL & hex nội tuyến (dùng `.diagram-img`, CSS vars).
4. **Build offline:** `node scripts/build.mjs --content <content.md> --out <deck.html> [--profile general|hvhq] [--pack auto|universal|dtso|all|none] [--logo none|hvhq|<path>] [--lang vi|en]`. Deck dài ghép `--parts` hoặc `merge.html`.
5. **Kiểm chứng 3 cổng:**
   - `node scripts/validate.mjs <deck.html> [--profile general|hvhq] [--outline <outline.json>] --strict`
   - `node scripts/check_logic.mjs <deck.html>` (tự nạp `universal` / `dtso` verifier)
   - `node scripts/run_py.mjs scripts/qa.py <deck.html> --screenshots-dir <dir>`
6. **Bàn giao:** gửi HTML offline + báo cáo 3 cổng (thiếu Playwright thì báo một phần).

## Tài liệu tham chiếu

| Tài liệu | Khi nào nạp |
|---|---|
| `references/authoring-contract.md` | **Luôn nạp:** `@@META@@`, `quiz` (`cloze`/`formula`), 4 widget phổ quát, i18n, `.deck-logo` |
| `references/slide-patterns.md` | **Luôn nạp:** 16 mẫu `<section>` chuẩn (bìa, chọn nhóm, quiz, 4 widget phổ quát, DTSo, tổng kết) |
| `references/pedagogy-general.md` | **Luôn nạp:** sư phạm đa môn 5 chặng, WCAG, `≤720px`, `20–56px`, notes, `vi`/`en` |
| `references/widget-catalog.md` | **Luôn nạp:** schema 23 widget `core` + `universal` + `dtso` (`build.mjs --generate-catalog`) |
| `references/pedagogy-hvhq.md` | **Chỉ khi dạy tại HVHQ:** 8 chặng HVHQ, KTBC, CĐR1–4, logo HVHQ, GIF Proteus |
| `references/terminology-vi.md` | **Chỉ khi dạy Điện tử số:** thuật ngữ Điện tử số (+ nhóm `dtso` ở `widget-catalog.md`) |
| `references/subject-adapter.md` | **Chỉ khi thêm pack JS mới:** `runtime/packs.json`, CSS pack, `packs.mjs`, `verifiers/` |

## Definition of Done

Đạt khi đủ bằng chứng kiểm chứng (verification evidence):

- `validate.mjs --strict` pass (`--profile`): 0 lỗi, 0 URL ngoài, 0 hex nội tuyến, `≤ 1` bài tập/slide, 100% `<aside class="notes">`, đủ ảnh nguồn.
- `check_logic.mjs` pass: 0 sai lệch trên verifier áp dụng (`universal-quiz`, `universal`, `dtso`).
- `qa.py` pass offline: 0 lỗi console/page, 0 ảnh vỡ, đủ icon plugin, `28px`/`56px` không tràn ngang.
- Đạt `evals/rubric.md`.

## Môi trường & Script

- **Setup:** Linux/macOS/Windows | Node ≥ 18, Python 3.10+ (`pip install -r requirements.txt`, `playwright install chromium`). Gọi Python qua `node scripts/run_py.mjs`.
- **Scripts:** `packs.mjs`, `extract_source.py`, `build.mjs`, `build_web.py`, `validate.mjs`, `check_logic.mjs`, `verifiers/`, `qa.py`, `export_bundles.mjs` (`npm test`).
- **Xuất web:** `node scripts/export_bundles.mjs` tạo **Gemini Web Skill**, **ChatGPT Web Plugin** (`.agents/plugins/marketplace.json`) và GPTs/Gems dự phòng.
