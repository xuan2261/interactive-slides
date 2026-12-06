---
name: interactive-slides
description: "Use when converting PowerPoint (PPTX), PDF, or Markdown lecture notes for any subject (STEM, Economics, Law, History, Medicine, Languages, Military, or Digital Electronics) into offline interactive HTML5 Reveal.js slides with quizzes, KaTeX math, chalkboard, and optional domain widget packs (chuyển giáo án PPTX/PDF/MD mọi môn học thành bài giảng HTML5 offline). Not for exporting .pptx files, codebase walkthroughs, Google Slides, Word reports, or marketing decks."
license: ISC
metadata:
  version: "6.0.0"
---

# Interactive Slides (v6.0.0 — ChatGPT Web Plugin & Codex)

Convert PPTX, PDF, or Markdown lecture notes for **any subject** into **1 self-contained offline HTML5 Reveal.js 5.2 deck** with Chalkboard (`B`/`C`), Menu (`M`), Speaker Notes (`S`), A+/A- (20–56px), `vi`/`en` UI, quizzes, random picker, optional KaTeX, and auto-stripped packs.

## References (Progressive Disclosure)

Load only what the lesson needs:
- `references/authoring-contract.md`: 4-marker format (`@@META@@`, `@@TITLE@@`, `@@THEME_OVERRIDE@@`, `@@SLIDES@@`), widget/verify contract, `.diagram-img`.
- `references/slide-patterns.md`: reusable `<section>` layouts (cover, columns, visuals, quizzes, summary).
- `references/pedagogy-general.md`: universal classroom pedagogy (all subjects, `vi`/`en`).
- `references/widget-catalog.md`: JSON schemas for all 23 widgets.
- `references/pedagogy-hvhq.md`: load **only** for HVHQ or Digital Electronics (DTSo).
- `scripts/build_web.py` & `assets/TEMPLATE-offline.html`: Python 3 stdlib builder & offline runtime.

## 2-Step Workflow (ChatGPT Web / Code Interpreter)

1. **Outline Checkpoint:** Inspect `/mnt/data/*.pptx`, `.pdf`, `.md` or topic → propose slide list + quiz/widget plan (skip if asked to build immediately).
2. **Write `content.md` & Build Downloadable `.html`:**
   - Write `content.md` with `@@META@@` (opt), `@@TITLE@@`, `@@THEME_OVERRIDE@@`, `@@SLIDES@@`; keep PPTX images as `<img class="diagram-img" src="image1.png" alt="Desc">`.
   - Run in Code Interpreter / Python sandbox:
     ```bash
     python3 scripts/build_web.py --content content.md --template assets/TEMPLATE-offline.html --pptx auto --out /mnt/data/<slug>-offline.html
     ```
     Flags: `--profile general|hvhq`, `--pack auto|all|none|universal|dtso`, `--logo auto|none|hvhq|<path>`, `--logo-alt <text>`, `--lang <bcp47>`, `--no-katex`.
   - **Large decks (> 25 slides):** write `part1.md`, `part2.md`... and pass `--content part1.md part2.md` to `scripts/build_web.py` (or append in `merge.html` via **+ Nối thêm phần**).
   - Verify `ok: true` (0 errors/unresolved images), return `/mnt/data/<slug>-offline.html`. Fallback: output markers for `merge.html` (+ `.pptx`).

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
- **Core (2):** `quiz` (`mcq` 0-based `correct`, `tf`, `fill` + opt `tolerance`, `cloze`; opt `verify.kind="formula"` & DTSo kinds; require `explanation`), `random-picker` (`{"max":30}` or `{"items":["A","B"]}`).
- **Universal Pack (4, auto-loaded):** `match-order`, `diagram-hotspot`, `branching-scenario`, `parametric-plot`.
- **DTSo Pack (17, auto-loaded):** `gate-simulator`, `truth-table`, `timing-diagram`, `circuit-builder`, `combined-circuit`, `kmap`, `number-converter`, `code-converter`, `boolean-demo`, `boolean-steps`, `ic-pinout`, `gate-conversion`, `conversion-exercise`, `tt-exercise`, `td-exercise`, `ff-simulator`, `counter-simulator`.

## Guardrails & Verification

1. **100% Offline:** No `http(s)://` in `<script>/<link>/<img>/CSS`; no inline `<script>`, `<iframe>`, `on*=`, `Reveal.initialize()`, or `@@QUIZ_ENGINE@@`.
2. **Theme Tokens:** No hex in inline `style="..."` (except `<svg>`); use `var(--accent)`, `var(--bg-card)`, `var(--text-primary)`, `var(--border-color)`.
3. **Pedagogy:** Cover `<h1>`, `fragment fade-up`, ≥ 2–3 quizzes (≤ 1 exercise/slide), Summary slide, `<aside class="notes">` per slide, `alt` on `<img>`.
4. **Done Criteria:** Confirm `build_web.py` returns `ok: true` before returning `/mnt/data/<slug>-offline.html`.
