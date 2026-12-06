# Project Handoff — Interactive Slides (`v6.0.0` Universal Cross-Discipline Widgets)

> **Cập nhật:** 2026-12-06 · **Phiên bản:** `v6.0.0` (commit `dc4403526e8e439acc190ae93668bac1e5032416`, tag `v6.0.0`)  
> **GitHub:** https://github.com/xuan2261/interactive-slides (CI xanh trên `main` run `47606827140` & `v6.0.0` run `47606827426`)  
> **Google Drive:** `Skill_Slide/interactive-slides` (Folder ID `1-TFpDd-FlXctvpzoRKX5df4d5ZbcJZbV` — `168` tệp / `50` thư mục đã đồng bộ sạch; cha `1ZibXsGSchQBVPzqWv-MR89LKSjtQ4Uge`, lưu trữ cũ tại `_ARCHIVE` `1FQ-AiiqBQQsyOaO0K9H3zHm-dhClWOKG`)  
> **Thư mục làm việc:** Chính `/home/antigravity/interactive-slides` · Bản sao đồng bộ `/home/antigravity/xuan2261/interactive-slides`

Tài liệu bàn giao này tổng hợp đầy đủ toàn bộ ngữ cảnh hội thoại từ `v5.0.0` → `v6.0.0`, các quyết định kiến trúc đã chốt, số liệu kiểm chứng thực nghiệm mới nhất, bẫy kỹ thuật cần tránh và hướng dẫn khôi phục nhanh ở phiên hội thoại mới mà không mất ngữ cảnh.

---

## 1. Tóm tắt toàn bộ tiến trình hội thoại & các quyết định đã chốt

### Yêu cầu xuyên suốt của người dùng
- Rà soát, đánh giá, kiểm thử toàn diện hệ thống theo tinh thần **đúng trọng tâm – chống phình – không rườm rà**.
- Chất lượng bài giảng mẫu Điện tử số ít nhất phải đạt và vượt chuẩn `bai-2-1-dai-so-logic_N6th4.html` (`60` slide, `15` bài tập, đầy đủ hiệu ứng & tương tác).
- Mở rộng kiến trúc để **áp dụng thực chất cho mọi môn học** (STEM, Kinh tế, Luật, Lịch sử, Y học, Ngoại ngữ, Quân sự...) thay vì khóa cứng vào Điện tử số / HVHQ, đồng thời giữ 100% tương thích ngược và giao diện đồng bộ Sáng/Tối, 100% offline.

### Các cột mốc đã hoàn thành từ đầu đến `v6.0.0`

| Mốc / Commit | Trọng tâm đã triển khai |
|---|---|
| `d1bf27d` (`v5.0.0`) | Dựng lại toàn bộ skill từ `CDSo_Slides`: vendored 100% offline (Reveal.js 5.2, KaTeX 0.16.22 woff2-inlined, Chalkboard SVG, Menu, CustomControls, Notes), 19 EduWidgets IIFE (2 core + 17 DTSo), pipeline 5 bước, 3 deck eval thật (`bai-2-1`, `bai-2-2`, `bai-2-5`). |
| `c5dc66c` (`v5.1.0`) | Đóng toàn bộ lỗi P0/P1 sau Swarm Audit đợt 1: cuộn dọc `56px` thật, thay Font Awesome bằng `7.3 KB` inline SVG mask, sửa Preview `blob:null` & Gzip `merge.html`, sửa thuật toán 17 widget DTSo (`kmap.indexing`, `truth-table.hidden`, luật Null `1+X=1`), giữ GIF động Proteus, thêm `scripts/run_py.mjs`. |
| `00fd30e` (`v5.2.0`) | Đóng gói chuẩn đa nền tảng: **Gemini Web Skill** (`exports/gemini-skill/`), **ChatGPT Web Plugin** (`exports/chatgpt-plugin/` + `.agents/plugins/marketplace.json`) và trình build thuần Python 3 stdlib `scripts/build_web.py`. |
| `49b16d2` (`v5.2.1`) | Đóng XSS `postMessage` `setState` → `preview*` trong `reveal.js`, chống ZIP-bomb & UTF-16/32 XXE trong `build_web.py` & `merge.html`, thêm alias `slide-NN-img-MM.<ext>`, icon `256×256` RGBA, GitHub Actions CI. |
| `1ec14b6` (`v5.3.0`) + `1fa354e` | **Pha 1 Đa môn học:** tách 3 lớp `Core` / `Packs` (`runtime/packs.json`, `scripts/packs.mjs`) / `Profiles` (`general` vs `hvhq`); gắn sentinel comments; thêm `@@META@@`, `EduWidgets.i18n` (`vi`/`en`), `quiz` `tolerance`, `random-picker` `items[]`, `body.has-deck-logo`, `scripts/verifiers/dtso.mjs`, `pedagogy-general.md`, `demo-physics-en`, `demo-history-vi`; xuất handoff pha `v5.3.0`. |
| `5aa732e` (`v5.3.1`) | **Đồng bộ Visual/UX & Hardening:** đưa `.card-box`/`.card-accent`/`.table-wrap`/`.mono`/`.svg-diagram` vào `theme.css`; nâng `bai-2-1` lên `60` slide / `15` bài tập vượt `N6th4`; sửa tràn `28px` tại `demo-history-vi`; vá `H1–H3`, `M1–M6`; thêm `--parts` / `merge.html` append. |
| `dc44035` (`v6.0.0`) | **Wave 2A Bộ Widget Phổ Quát Đa Môn:** bổ sung pack `universal` (`diagram-hotspot`, `match-order`, `branching-scenario`, `parametric-plot` + `EduMathExpr` 0 `eval`), nâng `quiz-engine` (`cloze`, `verify.kind="formula"`), `scripts/verifiers/universal.mjs`, 2 bộ đề đối chứng mới (`kinh-te-vi-mo` 26 slide, `luat-hop-dong` 25 slide 0 KaTeX) & nâng cấp `demo-physics-en`; cập nhật `evals/rubric.md`, `references/`, `package.json` (`6.0.0`), `exports/`, CI (`ubuntu-latest`) & Drive. |

### Quyết định kiến trúc & phạm vi đã chốt (`--ultra --advice`)
1. **Universal-First 3 tầng:** Tách hẳn `core` (2 widget nền) + gói tùy chọn `universal` (4 widget phổ quát + `EduMathExpr`) + gói chuyên ngành `dtso` (17 widget) + hồ sơ (`general` mặc định vs `hvhq` tùy chọn).
2. **Single Block-Tagged Template + Sentinel Tree-Shaking:** Giữ duy nhất 1 `TEMPLATE-offline.html` với các khối comment `<!-- ASSET:katex:START/END -->`, `<!-- PACK:universal:START/END -->`, `<!-- PACK:dtso:START/END -->`, `<!-- PROFILE:logo:START/END -->` để `build.mjs`, `build_web.py` và `merge.html` tự cắt gọn đồng bộ.
3. **Ngân sách dung lượng:** Bài phi-STEM core-only `≤ 450 KB` (`demo-history-vi` thực đạt `443.8 KB`); bài phi-STEM dùng `universal` không KaTeX `≤ 600 KB` (`luat-hop-dong-v6.html` thực đạt `574.7 KB`).
4. **Kiến trúc slot-content cho `diagram-hotspot`:** Đặt `<svg>` nội tuyến hoặc `<img class="diagram-img">` trực tiếp bên trong `<div data-widget="diagram-hotspot">`, không nhúng markup vào JSON `data-config`.
5. **Đóng băng gói di sản:** `exports/gpts/` và `exports/gems/` giữ ở trạng thái đóng băng (Google chuyển sang Gemini Skills từ 17/11/2026; OpenAI ngừng Custom GPTs sau 11/12/2026).
6. **Hoãn Đợt 2B (`v6.1`):** Chỉ xem xét `chart-compare`, `timeline`, `flashcards`, `step-walkthrough` hoặc Domain Pack mới khi bài giảng thực tế chứng minh nguyên thủy `v6.0.0` chưa đáp ứng đủ.

---

## 2. Kết quả kiểm chứng thực nghiệm `v6.0.0` (đã chạy và xác minh)

- **Bộ kiểm thử tự động (`npm test`):**
  - **Node:** **72/72 PASS** (`0` fail, `0` skipped).
  - **Python:** **24 tests chạy trong 6.672s** — **23 PASS, 1 skipped** (`test_optional_real_pptx_env_gated` trong `scripts/tests/test_extract.py` do chưa đặt `INTERACTIVE_SLIDES_SAMPLE_DIR`).
- **Kiểm chứng sống Chromium `file://` trên `exports/gemini-skill/merge.html`:**
  - `0` console error / `0` page error khi mở và thao tác.
  - Nạp `evals/cases/luat-hop-dong.content.md`: `#statusBox` báo đúng `KaTeX: cắt gọn | Universal: bật | DTSo: cắt gọn`, mở `#btnPreview`, tải xuống `phap-luat-hop-dong-giao-ket-hieu-luc-che-tai.html` (`580,883 B`) chứa `var EduMathExpr` và cắt sạch `QuineMcCluskey`, `window.katex`, `{{SLIDES}}`.
  - Nạp đề core-only tối giản: `#statusBox` báo đúng `KaTeX: cắt gọn | Universal: cắt gọn | DTSo: cắt gọn`.
- **Ngân sách đóng gói & tài liệu Web (`npm run catalog && npm run export`):**
  - `references/widget-catalog.md`: `23` widgets, `103` dòng (`≤ 220`).
  - `SKILL.md` gốc: `5,051 B` (`≤ 5,120 B`); Gemini Web `SKILL.md`: `65` dòng / `4,529 B`; ChatGPT Web `SKILL.md`: `66` dòng / `4,577 B` (`≤ 4,800 B`).
  - `exports/gemini-skill/interactive-slides-gemini-skill.zip`: `620,330 B`; `exports/chatgpt-plugin/interactive-slides-chatgpt-plugin.zip`: `769,633 B`; `merge.html`: `~827 KB`.
- **Thang Rubric `R1–R7` (`evals/rubric.md`):** v4.1 (`2.36/5.0`) → v5.2 ĐT Số (`4.67/5.0`) → Đa môn trước Wave 2A (`3.57/5.0`) → **`v6.0.0` Đa môn `4.84/5.0`** (mọi tiêu chí thành phần `R1–R7` đạt `≥ 4.7`, vượt ngưỡng xuất xưởng `4.5/5.0`).

### Bảng kết quả 7 bộ bài giảng qua đủ 3 cổng (`validate.mjs --strict`, `check_logic.mjs`, `qa.py`)

| Bộ đề | Dung lượng | Slide | Verifiers & Checks | QA Chromium (`28px` / `56px` / widget) |
|---|---:|---:|---|---|
| `bai-2-1-v5.html` | `1644.2 KB` | `60` | `26` (`universal-quiz`, `dtso`) | `qa_ok: true` (`DTSo:on`, `Universal:off`, `KaTeX:on`; `quiz`, `random-picker`) |
| `bai-2-2-v5.html` | `1388.6 KB` | `34` | `35` (`universal-quiz`, `dtso`) | `qa_ok: true` (`quiz`, `random-picker`) |
| `bai-2-5-v5.html` | `1990.8 KB` | `39` | `19` (`universal-quiz`, `dtso`) | `qa_ok: true` (`quiz`, `random-picker`) |
| `kinh-te-vi-mo-v6.html` | `1210.5 KB` | `26` | `18` (`universal-quiz`, `universal`) | `qa_ok: true`, đủ `6/6` widget PASS; `26/26` slide `≤ 720px` tại `28px`; `.dh-stage svg` `294×138` |
| `luat-hop-dong-v6.html` | `574.7 KB` | `25` | `14` (`universal-quiz`, `universal`) | `qa_ok: true`, `5/5` widget PASS (`0` KaTeX, `≤ 600 KB`); `25/25` slide `≤ 720px` tại `28px`; `.dh-stage svg` `294×129` / `294×133` |
| `demo-physics-en` | `1183.0 KB` | `9` | `5` (`universal-quiz`, `universal`) | `qa_ok: true` (`quiz`, `random-picker`, `parametric-plot`) |
| `demo-history-vi` | `443.8 KB` | `9` | `3` (`universal-quiz`) | `qa_ok: true` (`≤ 450 KB`, core-only: `quiz`, `random-picker`) |

*(Tổng cộng `120` checks logic sạch trên cả 7 deck; `qa_ok: true` đạt `7/7`.)*

---

## 3. Kiến trúc hiện hành & Bộ lệnh chuẩn

### Kiến trúc phân lớp (`v6.0.0` — 23 widgets)

```text
interactive-slides/
├── SKILL.md                             # ≤ 5,120 B (5,051 B), đa môn v6.0.0, định tuyến universal/dtso & --parts/merge.html
├── runtime/
│   ├── packs.json                       # Nguồn chân lý: packs (core [2], universal [4], dtso [17]) + profiles (general, hvhq)
│   ├── css/
│   │   ├── theme.css                    # .deck-logo, .hvhq-logo, .card-box, .card-accent, .table-wrap, .mono, .svg-diagram
│   │   ├── components-core.css          # CSS lõi: quiz (mcq/tf/fill/cloze), random-picker, .widget-error
│   │   ├── components-universal.css     # CSS gói Phổ quát (tự cắt khi không dùng universal)
│   │   └── components-dtso.css          # CSS gói Điện tử số (tự cắt khi không dùng dtso)
│   └── js/
│       ├── core/                        # registry (+EduWidgets.i18n vi/en, sanitizeRichHTML), quiz-engine (+cloze, tolerance), random-picker (+items[]), toolbar, menu-patch, reveal-init
│       └── widgets/
│           ├── universal/               # diagram-hotspot, match-order, branching-scenario, parametric-plot, math-expr (EduMathExpr, 0 eval, 100% IIFE)
│           └── dtso/                    # 16 tệp JS (17 widget DTSo, tự cắt khi không dùng)
├── templates/deck.html                  # Tham số {{LANG}}, {{BODY_CLASS}} + sentinel ASSET:katex, PACK:universal, PACK:dtso, PROFILE:logo
├── scripts/
│   ├── packs.mjs                        # Đọc runtime/packs.json, resolveIncludedPacks, stripSentinelBlock, parseMetaBlock
│   ├── build.mjs                        # CLI bundler (--profile, --pack auto|all|none|universal|dtso, --logo, --lang, --parts, --generate-catalog)
│   ├── build_web.py                     # Zero-dep Python 3 stdlib builder (sentinel stripping, --parts, JSON self-check)
│   ├── validate.mjs                     # Cổng 1: BCP-47 lang, --profile auto|general|hvhq, cloze/slot-content, cấm <script>/<iframe>/on*=
│   ├── check_logic.mjs                  # Cổng 2: Universal Quiz (+cloze, formula) + tự nạp verifiers/universal.mjs & verifiers/dtso.mjs
│   ├── qa.py                            # Cổng 3: Chromium offline QA (28px ≤ 720px & 56px cuộn dọc, .deck-logo, core + universal widgets)
│   ├── extract_source.py                # Trích PPTX/PDF/MD + giữ nguyên GIF động Proteus
│   ├── export_bundles.mjs               # Xuất đồng bộ Gemini Skill ZIP, ChatGPT Plugin ZIP, marketplace.json, merge.html (+ append)
│   └── run_py.mjs                       # Wrapper Python xuyên nền tảng (Windows/macOS/Linux)
├── references/                          # authoring-contract, slide-patterns (16 mẫu), pedagogy-general, widget-catalog, pedagogy-hvhq, terminology-vi, subject-adapter
├── evals/                               # cases/ (7 bộ đề chuẩn), decks/, results/, routing-cases.json, rubric.md, CHANGELOG.md
└── exports/                             # gemini-skill/, chatgpt-plugin/, gpts/ (đóng băng), gems/ (đóng băng)
```

### Lệnh thao tác thường dùng

```bash
# 1. Chạy toàn bộ test (kèm giáo án .pptx mẫu thật nếu có cục bộ)
INTERACTIVE_SLIDES_SAMPLE_DIR=/path/to/CDSo_Slides npm test

# 2. Tái sinh catalog & toàn bộ gói phân phối Web sau khi sửa runtime/docs
npm run catalog && npm run export

# 3. Build bài giảng đa môn (hoặc ghép nhiều phần với --parts)
node scripts/build.mjs --content evals/cases/kinh-te-vi-mo.content.md --out /tmp/kinh-te.html
# Hoặc dùng trình build Python thuần (ChatGPT Code Interpreter / Gemini sandbox):
python3 exports/gemini-skill/interactive-slides/scripts/build_web.py \
  --content evals/cases/luat-hop-dong.content.md --out /tmp/luat-web.html --strict

# 4. Chạy đủ 3 cổng kiểm chứng trước khi lên lớp
node scripts/validate.mjs /tmp/kinh-te.html --strict --profile general
node scripts/check_logic.mjs /tmp/kinh-te.html
node scripts/run_py.mjs scripts/qa.py /tmp/kinh-te.html
```

---

## 4. Bất biến kỹ thuật & Bẫy đã biết (KHÔNG được làm vỡ)

1. **Giữ HTML sentinel comments (`<!-- ASSET:katex:START -->`, `<!-- PACK:universal:START -->`, `<!-- PACK:dtso:START -->`, `<!-- PROFILE:logo:START -->`):** Hàm `inlineHtmlAssets()` trong `scripts/build.mjs` trả về thẻ `<style>`/`<script>` trần (không giữ thuộc tính `data-*`). Tree-shaking ở `build.mjs`, `build_web.py` và `merge.html` phải bám sentinel comments.
2. **Bất biến bảo mật (`0` ngoại lệ):**
   - Khối `@@SLIDES@@` tuyệt đối cấm `<script>`, `<iframe>`, `on*=`, URL `http(s)://` (kể cả trong CSS `url(...)`).
   - Toàn bộ widget `universal` (đặc biệt `parametric-plot`) và `verify.kind="formula"` **cấm `eval()` và `new Function()`** — dùng bộ phân tích `EduMathExpr` và lọc HTML qua `EduWidgets.sanitizeRichHTML()`.
   - `diagram-hotspot` bắt buộc dùng **slot-content**; giữ bản vá `postMessage` `setState` (`preview*`) trong `reveal.js` và các vá `H1–H3`/`M1–M6` ở `build_web.py` & `merge.html`.
3. **Ngân sách Skill & Quy tắc kiểm chuẩn:**
   - Root `SKILL.md` ≤ `5,120 B`; Web `SKILL.md` ≤ `4,800 B` & ≤ `120` dòng; `references/widget-catalog.md` ≤ `220` dòng.
   - Mọi widget JS trong `runtime/js/` bọc IIFE `(function (root) { 'use strict'; ... })` với `0` `class`/`let`/`const` ở top-level (`scripts/tests/test_widgets.mjs`).
   - Không đặt tên tệp không tồn tại trong gói ZIP bên trong backtick ở `references/*.md` (tránh lỗi `test_web_packages.mjs` / `quick_validate.py`).
4. **3 Bẫy cụ thể đã gặp khi kiểm thử `v6.0.0` (ghi nhớ để khỏi vấp lại):**
   - **`runtime/js/core/registry.js` chứa chuỗi i18n `'plot.missingMathExpr': 'Missing EduMathExpr parser...'`:** Khi test cắt gọn `PACK:universal` ở deck core-only, kiểm tra `!html.includes('var EduMathExpr') && !html.includes('.pp-wrapper') && !html.includes('PACK:universal')` — không kiểm tra substring `'EduMathExpr'` đơn thuần.
   - **DOM selector thật của `merge.html` (khi test Playwright):** UI dùng `#contentInput`, `#statusBox`, `#btnMergeDownload`, `#btnPreview`, `#logoMode` (không phải `#src`/`#liveStatus`/`#btnMerge`).
   - **`evals/cases/bai-2-1.content.md` không có tệp `evals/cases/bai-2-1.outline.json`:** Khi chạy `validate.mjs` cho `bai-2-1-v5.html`, dùng `--profile hvhq --strict` không kèm `--outline`.
5. **Đóng băng gói di sản:** Không đầu tư tính năng mới cho `exports/gpts/` và `exports/gems/`.

---

## 5. Lộ trình tiếp theo (`v6.0.0` Thực địa & `v6.1`)

1. **[x] Đóng gói & Kiểm chứng kỹ thuật `v6.0.0` (Đã xong 100%):** `npm run catalog`, `npm run export`, `npm test` (`72/72` Node + `23/24` Python PASS, `1` env-gated skip), 7/7 deck qua 3 cổng, Chromium live `merge.html`, phát hành GitHub `dc44035` + tag `v6.0.0`, CI xanh, đồng bộ Drive `168/168`.
2. **[ ] Kiểm chứng thực địa Web & Máy giảng đường:**
   - Upload `exports/gemini-skill/interactive-slides-gemini-skill.zip` lên **Gemini Web** (`gemini.google.com`) để sinh thử bài mới + test ghép `.pptx` + `--parts` qua `merge.html`.
   - Upload `exports/chatgpt-plugin/interactive-slides-chatgpt-plugin.zip` lên **ChatGPT Code Interpreter** để chạy thử `scripts/build_web.py`.
   - Mở `evals/decks/kinh-te-vi-mo-v6.html` và `evals/decks/luat-hop-dong-v6.html` trực tiếp trên Chrome/Edge máy Windows giảng đường khi ngắt Wi-Fi (`F`, `S`, `B`/`C`, `M`, `A+`/`A-`, `R`).
3. **[ ] Thử nghiệm trên một giáo án thật ở môn học khác** (Toán, Hóa, Sinh, Y, Chiến thuật quân sự, Ngoại ngữ...) từ `.pptx`/`.pdf`/`.md` nguồn của giảng viên.
4. **[ ] Hoãn sang `v6.1` Đợt 2B (chỉ làm khi có ca thực tế chứng minh cần thêm):** `chart-compare`, `timeline`, `flashcards`, `step-walkthrough`.

---

## 6. Prompt mẫu để tiếp tục nhanh ở phiên hội thoại mới

Sao chép và dán nguyên khối dưới đây vào đầu phiên hội thoại mới:

```text
Hãy đọc file docs/HANDOFF.md và README.md trong repo /home/antigravity/interactive-slides (hiện đang ở v6.0.0, commit dc44035 / tag v6.0.0).
Tóm tắt ngắn trạng thái hiện tại trong 3 dòng rồi giúp tôi thực hiện tiếp:
- [Chọn 1:
  (A) Soạn/chuyển đổi giáo án môn <Tên môn học> từ <đường dẫn .pptx/.pdf/.md hoặc chủ đề> sang HTML5 offline chuẩn v6.0.0 và chạy đủ 3 cổng validate/check_logic/qa.py; HOẶC
  (B) Vá lỗi hoặc tinh chỉnh từ phản hồi kiểm thử thực địa trên Gemini Web / ChatGPT Web / Windows giảng đường: <mô tả>; HOẶC
  (C) Triển khai Đợt 2B (v6.1: <widget/tính năng>), giữ nguyên mọi bất biến trong docs/HANDOFF.md mục 4.]
```
