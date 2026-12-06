---
name: interactive-slides
description: "Use when converting PowerPoint (PPTX), PDF, or Markdown lecture notes for any subject (STEM, Economics, Law, History, Medicine, Languages, Military, or Digital Electronics) into offline interactive HTML5 Reveal.js slides with quizzes, KaTeX math, chalkboard, and optional domain widget packs (chuyển giáo án PPTX/PDF/MD mọi môn học thành bài giảng HTML5 offline). Not for exporting .pptx files, codebase walkthroughs, Google Slides, Word reports, or marketing decks."
license: ISC
metadata:
  version: "5.3.1"
---

# Interactive Slides (v5.3.1 — Gemini Web & CLI)

Convert PPTX, PDF, or Markdown lecture notes for **any subject** (STEM, Economics, Law, History, Medicine, Languages, Military, Digital Electronics) into **1 self-contained offline HTML5 Reveal.js 5.2 deck** with Chalkboard (`B`/`C`), Menu (`M`), Speaker Notes (`S`), A+/A- scaling (20–56px), bilingual UI (`vi`/`en`), quizzes, random picker, optional KaTeX, and optional subject packs.

## Progressive Disclosure References

Load only what the current lesson needs:
- `references/authoring-contract.md`: 4-marker format (`@@META@@`, `@@TITLE@@`, `@@THEME_OVERRIDE@@`, `@@SLIDES@@`), widget contract, `.diagram-img`.
- `references/slide-patterns.md`: reusable `<section>` layout patterns (cover, columns, visuals, quizzes, summary).
- `references/pedagogy-general.md`: default universal classroom pedagogy (all subjects, `vi`/`en`).
- `references/widget-catalog.md`: JSON schemas for core & domain widgets.
- `references/pedagogy-hvhq.md`: load **only** for Học viện Hải quân (HVHQ) or Digital Electronics (DTSo).
- `scripts/build_web.py` & `assets/TEMPLATE-offline.html`: Python 3 stdlib builder (Linux/macOS/Windows) & offline runtime.

## 2-Step Workflow

1. **Outline Checkpoint:** Analyze source file/topic → propose slide list + quiz/widget plan for approval (skip if asked to build immediately).
2. **Build Offline HTML (2 paths):**
   - **Path 1 (Python sandbox / Gemini CLI):** write markers to `content.md` and run:
     ```bash
     python3 scripts/build_web.py --content content.md --template assets/TEMPLATE-offline.html --out lecture-offline.html
     ```
     Add `--pptx <file.pptx|auto>` for PPTX images/GIFs; flags: `--profile general|hvhq`, `--pack auto|none|dtso`, `--logo auto|none|hvhq|<path>`, `--logo-alt <text>`, `--lang <bcp47>`, `--no-katex`.
   - **Path 2 (Gemini Web without Python):** output plain-text markers (`@@META@@`, `@@TITLE@@`, `@@THEME_OVERRIDE@@`, `@@SLIDES@@`), keeping images as `<img class="diagram-img" src="image1.png" alt="Description">`. Paste into `merge.html` (+ drag-drop `.pptx`) → **Ghép & Tải HTML**.
   - **Large decks (> 25 slides):** split into `part1.md`, `part2.md`...; pass `--content part1.md part2.md` to `scripts/build_web.py` or append in `merge.html` via **+ Nối thêm phần**.

## 4-Marker Format (`@@META@@` Optional)

```html
@@META@@
{"lang":"vi","profile":"general","packs":["auto"],"logo":"none"}
@@TITLE@@
Concise Lecture Title
@@THEME_OVERRIDE@@
/* Optional :root CSS token overrides */
@@SLIDES@@
<section class="slide-center">
  <h1>LECTURE TITLE</h1>
  <p class="subtitle">Subject • Module</p>
  <aside class="notes">Opening speaker cues.</aside>
</section>
```

## Widget Contract (`data-widget` + `data-config`)

Use `<div data-widget="<id>" data-config='{...}'></div>` (single quotes outside, valid JSON inside):
- **Core:** `quiz` (`mcq` 0-based `correct`, `tf`, `fill` + optional numeric `tolerance`; require `explanation`), `random-picker` (`{"max":30}` or `{"items":["Team A","Team B"]}`).
- **DTSo Pack (17, auto-loaded only when used):** `gate-simulator`, `truth-table`, `timing-diagram`, `circuit-builder`, `combined-circuit`, `kmap`, `number-converter`, `code-converter`, `boolean-demo`, `boolean-steps`, `ic-pinout`, `gate-conversion`, `conversion-exercise`, `tt-exercise`, `td-exercise`, `ff-simulator`, `counter-simulator`.

## Guardrails & Verification

1. **100% Offline:** No `http(s)://` in `<script>/<link>/<img>/CSS`; no inline `<script>`, `<iframe>`, `on*=`, `Reveal.initialize()`, or `@@QUIZ_ENGINE@@`.
2. **Theme Tokens:** No hardcoded hex in inline `style="..."` (except `<svg>`); use `var(--accent)`, `var(--bg-card)`, `var(--text-primary)`, `var(--border-color)`.
3. **Pedagogy:** Cover `<h1>`, progressive `fragment fade-up`, ≥ 2–3 quizzes (≤ 1 exercise/slide), Summary slide, `<aside class="notes">` on every slide, `alt` on every `<img>`.
4. **Done Criteria:** Confirm `build_web.py` returns `ok: true` (0 leftover markers, 0 external URLs, 0 invalid widget JSON, 0 unresolved images).
