# Universal Classroom Pedagogy Standard (All Subjects)

Active-learning slide design standard for **all academic disciplines** — STEM (Physics, Mathematics, Chemistry, Computer Science, Engineering, Digital Electronics) and Humanities / Social Sciences / Applied fields (Economics, Law, History, Medicine, Languages, Military Studies).

## 1. Flexible 5-Stage Lecture Arc

Adapt slide count and pacing to class length while keeping a clear cognitive progression:

1. **Title & Hook (Opening Slide):** Display the lesson `<h1>`, course/module subtitle, a motivating hook question or real-world anchor, and classroom keyboard hints (`M` Menu, `B` Chalkboard, `C` Pen, `S` Notes, `R` Reveal Quiz). Keep `"logo": "none"` in `@@META@@` unless an institutional emblem is requested so `<h2>` headings use full slide width.
2. **Learning Objectives (2–4 Measurable Outcomes):** State observable outcomes ordered along Bloom's taxonomy (Remember/Understand → Apply → Analyze/Evaluate). Use concise bullets or `.justify-list` (`line-height: 1.55`) so learners know what they must produce by the end of class.
3. **Core Concepts (Progressive Visual Delivery):**
   - Reveal ideas step-by-step with `fragment fade-up` (3–5 short points per slide; split semicolon-separated clauses onto separate lines).
   - Pair explanations with visuals: clean inline SVG diagrams styled with theme CSS variables (`var(--accent)`, `var(--text-primary)`), crisp figures using `.diagram-img`, structured comparison tables, or KaTeX (`\( ... \)` / `$$ ... $$`) **only** when formulas are needed (non-STEM decks omit KaTeX for compact offline files).
   - Preserve source animated `.gif` demonstrations and key diagrams; document any source figure replaced by an interactive widget with `<!-- replaced-image: filename (reason) -->`.
4. **Active Retrieval & Practice:**
   - Intersperse interactive `quiz` widgets (`mcq`, `tf`, and `fill` with optional numeric `tolerance` such as `0.05` for STEM/Economics calculations) across the lecture — at least 2–3 checkpoints per deck, each with immediate feedback and a concise `explanation`.
   - Use `random-picker` for equitable participation: numbered seats (`{"max": 30}`) or custom named groups/teams/cases (`{"items": ["Group A", "Group B", "Group C"], "label": "Select a team"}`), non-repeating until Reset.
   - **Strict density cap:** place **at most 1 interactive exercise or quiz per `<section>`** so prompts and answer buttons never clip or crowd when enlarged.
5. **Summary & Next Steps (Closing Slide):** Synthesize 3–4 key takeaways under a clear summary heading (`Summary` / `Key Takeaways` / `Tổng kết` / `Ghi nhớ`), followed by review questions, case-study prompts, or preparation tasks for the next session.

## 2. Cognitive Load, Readability & Dual-Theme Contrast

| Principle | Classroom Rule | Pedagogical Rationale |
|---|---|---|
| **Cognitive Load** | 1 central idea per slide, 3–5 concise bullets, progressive `fragment fade-up` | Prevents wall-of-text fatigue and lets the instructor pace verbal explanations |
| **20–56px Scaling** | Test legibility from `28px` up to `56px` (`A+`/`A−` toolbar); wrap flex columns and keep SVG/tables responsive | Guarantees back-row readability in large lecture halls with smooth vertical scroll and zero horizontal overflow |
| **WCAG Contrast (Light & Dark)** | Never hardcode hex colors (`#...`) in inline `style="..."`; always use semantic CSS tokens (`var(--bg-card)`, `var(--text-primary)`, `var(--accent)`, `var(--border-color)`) and `.diagram-img` | Keeps slides, diagrams, and feedback badges high-contrast across bright projectors (Light) and darkened rooms (Dark) |
| **Accessibility** | Provide descriptive `alt` text on every `<img>`; pair colors with text/symbols (`✓`/`✗`, labels); keep full keyboard navigation | Supports color-vision diversity and reliable lectern keyboard control |

## 3. Speaker Notes, Bilingual UI & Classroom Tools

- **Speaker Notes on Every Slide:** End every `<section>` (including the title slide) with `<aside class="notes">...</aside>` containing pacing cues, follow-up questions, common misconceptions, and transition prompts (press `S` for Speaker View).
- **Bilingual UI (`vi` / `en`):** Declare `"lang": "vi"` or `"lang": "en"` in `@@META@@` so `<html lang>` automatically localizes built-in widget controls, quiz feedback badges, default `tf` choices (`Đúng`/`Sai` vs `True`/`False`), `random-picker` labels, and toolbar tooltips.
- **Offline Lectern Controls:** Menu (`M`) for non-linear navigation, Chalkboard (`B`) for worked derivations or timelines, Pen (`C`) for live slide annotation, and Reveal (`R`) to display quiz solutions during class review.

## 4. Discipline Adaptation Matrix

| Discipline Group | Recommended Visuals & Packs | Active-Learning Widgets |
|---|---|---|
| **STEM (Physics, Math, Chemistry, CS)** | KaTeX (`\(...\)`, `$$...$$`), theme-aware inline SVG models/graphs, `.diagram-img` | `quiz` (`mcq`, `fill` + numeric `tolerance`), `random-picker` (`max` or `items[]`) |
| **Digital Electronics (Điện tử số)** | KaTeX + `dtso` pack (17 circuit/K-map/FF/counter widgets), Proteus `.gif` | `quiz` + `verify`, `tt-exercise`, `td-exercise`, `conversion-exercise` (≤ 1/slide) |
| **Economics & Management** | KaTeX (optional elasticity/ROI formulas), clean SVG supply-demand curves, tables | `quiz` (`mcq`, `fill` + `tolerance`), `random-picker` (`items[]` for case teams) |
| **History, Military & Social Sciences** | Zero KaTeX (lightweight offline HTML), SVG timelines/maps, archival `.diagram-img` | `quiz` (`mcq`, `tf`), `random-picker` (`items[]` for squad/seminar debates) |
| **Law, Medicine & Languages** | Zero KaTeX (unless dosing/biostatistics), decision-tree SVGs, case-study 2-column slides | `quiz` (`mcq` case triage, `tf` statute/diagnosis checks, `fill` terms), `random-picker` |

## 5. Conditional Specialist Overlays

Keep context lean by loading specialist standards **only** when applicable:

- **Teaching under the Naval Academy (HVHQ) 8-stage format:** also load `references/pedagogy-hvhq.md` (KTBC sequence, CĐR1–4, HVHQ crest, Proteus GIF rules).
- **Teaching Digital Electronics (Điện tử số):** also load `references/terminology-vi.md` and use the `dtso` pack widgets documented in `references/widget-catalog.md`.

## 6. Pre-Delivery Classroom Checklist

- [ ] Title slide (`<h1>`), measurable objectives, progressive `fragment fade-up` core slides, and a closing summary slide are present.
- [ ] Every `<section>` ends with `<aside class="notes">` and every `<img>` carries meaningful `alt` text.
- [ ] At least 2–3 interactive `quiz` checkpoints (≤ 1 exercise/quiz per slide) and a `random-picker` (`max` or `items[]`) engage the room.
- [ ] Language in `@@META@@` (`"vi"` / `"en"`) matches slide prose, with zero hardcoded hex colors and clean readability at `28px` and `56px`.
