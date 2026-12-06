# Project Handoff — Interactive Slides (`v6.0.0` Universal Cross-Discipline Widgets)

> **Cập nhật:** 2026-12-06 · **Phiên bản:** `v6.0.0` (triển khai Đợt 2A trên nền `v5.3.1`, commit `5aa732e`)  
> **GitHub:** https://github.com/xuan2261/interactive-slides (CI xanh trên `main` & tags)  
> **Google Drive:** `Skill_Slide/interactive-slides` (thư mục cũ đã lưu trữ gọn vào `Skill_Slide/_ARCHIVE`)

Tài liệu bàn giao này tổng hợp đầy đủ ngữ cảnh, lịch sử xây dựng, các quyết định kiến trúc đã chốt, bẫy kỹ thuật phải giữ nguyên, trạng thái hiện hành tại `v6.0.0` và lộ trình kế tiếp để mở phiên mới mà không mất ngữ cảnh.

---

## 1. Tóm tắt trạng thái hiện tại (`v6.0.0`)

`interactive-slides` đã hoàn thành **Đợt 2A (`v6.0.0`)** theo đúng thiết kế kiến trúc *Core + Nguyên thủy Phổ quát / Domain Packs nạp lười / Hồ sơ đơn vị*, mở rộng sức mạnh tương tác cho **mọi môn học** mà không phình kích thước khi không sử dụng.

### Tổng hợp thay đổi trọng tâm ở `v6.0.0`

| Hạng mục | Nội dung triển khai |
|---|---|
| **Bộ 4 Widget Phổ quát (`universal` pack)** | Bổ sung `diagram-hotspot` (slot-content `<svg>` / `.diagram-img`, `explore` & `quiz`), `match-order` (`match` / `order`, gắn `isExercise`), `branching-scenario` (`nodes`, `choices`, `outcome`, gắn `isExercise`), và `parametric-plot` (đồ thị SVG 2D theo thanh trượt + bộ tính `EduMathExpr` không `eval()`), kèm CSS riêng (`components-universal.css`) & sentinel `PACK:universal`. |
| **Nâng cấp `quiz-engine` (`core`)** | Bổ sung `type: "cloze"` (`{{blank}}`, `blanks[]`, hỗ trợ `tolerance`) và metadata kiểm chứng công thức `verify.kind = "formula"` (`expr`, `vars`, `tolerance`). |
| **Kiểm chứng & QA (`scripts/`)** | Mở rộng `packs.mjs`, `build.mjs`, `build_web.py`, `export_bundles.mjs`/`merge.html` hỗ trợ pack `universal` (`--pack auto\|universal`); thêm `scripts/verifiers/universal.mjs` (kiểm tra đồ thị `branching-scenario`, tọa độ `diagram-hotspot` `[0,100]`, biên `parametric-plot`, công thức `formula` & `cloze`); cập nhật `validate.mjs` & `qa.py` (`28px` `≤ 720px` & test widget `universal`). |
| **3 Bộ bài giảng đối chứng mới/nâng cấp** | Tạo `evals/cases/kinh-te-vi-mo.content.md` (26 slide Tiếng Việt — Kinh tế Vi mô), `evals/cases/luat-hop-dong.content.md` (25 slide Tiếng Việt — Pháp luật Hợp đồng, **0 KaTeX**, `~575 KB` / `≤ 600 KB`), và nâng cấp `evals/cases/demo-physics-en.content.md` (9 slide — thêm đồ thị SHM `parametric-plot` & `verify.kind="formula"`). |
| **Tài liệu & Phiên bản đồng bộ** | Nâng `package.json` lên `6.0.0`, cập nhật `SKILL.md` (`≤ 5,120 B`), `references/` (`authoring-contract.md`, `slide-patterns.md` 16 mẫu, `pedagogy-general.md`, `subject-adapter.md`), `evals/rubric.md`, `evals/CHANGELOG.md`, `README.md` và `docs/HANDOFF.md`. |

> **Trạng thái kiểm chứng hậu hợp nhất (`v6.0.0`):** Đã chạy xong `npm run catalog && npm run export && npm test` (**72/72 Node PASS**, **23/24 Python PASS** / 1 skipped phụ thuộc LibreOffice/biến môi trường), build & qua đủ 3 cổng (`validate.mjs --strict`, `check_logic.mjs` tổng `120` checks, `qa.py` `28px` `≤ 720px` & `56px`) trên toàn bộ 7 bộ đề (`bai-2-1`, `bai-2-2`, `bai-2-5`, `kinh-te-vi-mo` `1210.5 KB`, `luat-hop-dong` `574.7 KB` `≤ 600 KB`, `demo-physics-en` `1183.0 KB`, `demo-history-vi` `443.8 KB`), cùng kiểm thử sống Chromium `file://` trên `exports/gemini-skill/merge.html` (`0` lỗi).

---

## 2. Lịch sử xây dựng & các mốc đã hoàn thành

| Commit / Tag | Trọng tâm đã hoàn thành |
|---|---|
| `d1bf27d` (`v5.0.0`) | Dựng lại toàn bộ skill từ gốc `CDSo_Slides`: vendored offline 100% (Reveal.js 5.2, KaTeX 0.16.22 woff2-inlined, Chalkboard SVG, Menu, CustomControls, Notes), 19 EduWidgets IIFE (2 core + 17 DTSo), pipeline 5 bước, 3 deck eval thật (`bai-2-1`, `bai-2-2`, `bai-2-5`). |
| `c5dc66c` (`v5.1.0`) | Đóng toàn bộ lỗi P0/P1 sau Swarm Audit đợt 1: cuộn dọc 56px thật, thay Font Awesome bằng 7.3 KB inline SVG mask, sửa Preview `blob:null` & Gzip `merge.html`, sửa thuật toán 17 widget DTSo (`kmap.indexing`, `truth-table.hidden`, luật Null `1+X=1`), giữ GIF động Proteus, thêm `scripts/run_py.mjs`. |
| `00fd30e` (`v5.2.0`) | Đóng gói chuẩn 2026: **Gemini Web Skill** (`exports/gemini-skill/`), **ChatGPT Web Plugin** (`exports/chatgpt-plugin/` + `.agents/plugins/marketplace.json`) và trình build thuần Python 3 stdlib `scripts/build_web.py`. |
| `49b16d2` (`v5.2.1`) | Đóng XSS `postMessage` `setState` → `preview*` trong `reveal.js`, chống ZIP-bomb & UTF-16/32 XXE trong `build_web.py` & `merge.html`, thêm alias `slide-NN-img-MM.<ext>`, icon `256×256` RGBA, GitHub Actions CI. |
| `1ec14b6` (`v5.3.0`) | **Pha 1 Đa Môn Học:** tách 3 lớp `Core` / `Packs` (`runtime/packs.json`, `scripts/packs.mjs`) / `Profiles` (`general` vs `hvhq`); gắn sentinel comments; thêm `@@META@@`, `EduWidgets.i18n` (`vi`/`en`), `quiz` `tolerance`, `random-picker` `items[]`, `body.has-deck-logo`, `scripts/verifiers/dtso.mjs`, `pedagogy-general.md`, `demo-physics-en`, `demo-history-vi`. |
| `5aa732e` (`v5.3.1`) | **Đồng bộ Visual/UX & Hardening:** đưa `.card-box`/`.card-accent`/`.table-wrap`/`.mono`/`.svg-diagram` vào `theme.css`; nâng `bai-2-1` lên 60 slide / 15 bài tập vượt `N6th4`; sửa tràn `28px` tại `demo-history-vi` S06; vá `H1–H3`, `M1–M6`; thêm `--parts` / `merge.html` append. |
| **`v6.0.0` (hiện hành)** | **Đợt 2A Bộ Widget Phổ Quát:** bổ sung pack `universal` (`diagram-hotspot`, `match-order`, `branching-scenario`, `parametric-plot` + `EduMathExpr` không `eval`), `quiz` `cloze` & `verify.kind="formula"`, `scripts/verifiers/universal.mjs`, 2 bộ đề đối chứng mới (`kinh-te-vi-mo` 26 slide, `luat-hop-dong` 25 slide 0 KaTeX) & nâng cấp `demo-physics-en`. |

---

## 3. Kiến trúc hiện hành & Bộ lệnh chuẩn

### Kiến trúc phân lớp (`v6.0.0` — 23 widgets)

```text
interactive-slides/
├── SKILL.md                             # ≤ 5,120 B, đa môn v6.0.0, ghi chú universal/dtso & --parts/merge.html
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
│           ├── universal/               # 4 widget phổ quát + EduMathExpr (0 eval, 100% IIFE, tự cắt khi không dùng)
│           └── dtso/                    # 16 tệp JS (17 widget DTSo, tự cắt khi không dùng)
├── templates/deck.html                  # Tham số {{LANG}}, {{BODY_CLASS}} + sentinel comments ASSET:katex, PACK:universal, PACK:dtso, PROFILE:logo
├── scripts/
│   ├── packs.mjs                        # Đọc runtime/packs.json, dò pack tự động, stripSentinelBlock, parseMetaBlock
│   ├── build.mjs                        # CLI bundler (--profile, --pack auto|universal|dtso, --logo, --lang, --parts, @@META@@, --generate-catalog)
│   ├── build_web.py                     # Zero-dep Python 3 stdlib builder (sentinel stripping, --parts, JSON self-check)
│   ├── validate.mjs                     # Cổng 1: BCP-47 lang, --profile auto|general|hvhq, cloze/slot-content, cấm <script>/<iframe>/on*=
│   ├── check_logic.mjs                  # Cổng 2: Universal Quiz (+cloze, formula) + tự gọi verifiers/universal.mjs & verifiers/dtso.mjs
│   ├── qa.py                            # Cổng 3: Chromium offline QA (28px dọc/ngang & 56px cuộn dọc, .deck-logo, universal & core widgets)
│   ├── extract_source.py                # Trích PPTX/PDF/MD + giữ nguyên GIF động Proteus
│   ├── export_bundles.mjs               # Xuất đồng bộ Gemini Skill ZIP, ChatGPT Plugin ZIP, marketplace.json, merge.html (+ append)
│   └── run_py.mjs                       # Wrapper Python xuyên nền tảng (Windows/macOS/Linux)
├── references/                          # authoring-contract, slide-patterns (16 mẫu), pedagogy-general, widget-catalog, pedagogy-hvhq, terminology-vi, subject-adapter
├── evals/                               # cases/ (bai-2-{1,2,5}, demo-physics-en, demo-history-vi, kinh-te-vi-mo, luat-hop-dong), decks/, results/, routing-cases.json, rubric.md, CHANGELOG.md
└── exports/                             # gemini-skill/, chatgpt-plugin/, gpts/ (đóng băng), gems/ (đóng băng)
```

### Lệnh thao tác thường dùng

```bash
# 1. Chạy toàn bộ test (kèm giáo án mẫu thật nếu có cục bộ)
INTERACTIVE_SLIDES_SAMPLE_DIR=/path/to/CDSo_Slides npm test

# 2. Tái sinh catalog & toàn bộ gói phân phối Web sau khi sửa runtime/docs
npm run catalog && npm run export

# 3. Build bài giảng đa môn dùng gói Phổ quát (hoặc ghép nhiều phần với --parts)
node scripts/build.mjs --content evals/cases/kinh-te-vi-mo.content.md --out /tmp/kinh-te.html
# Hoặc dùng trình build Python thuần (giống ChatGPT Code Interpreter / Gemini sandbox):
python3 exports/gemini-skill/interactive-slides/scripts/build_web.py \
  --content evals/cases/luat-hop-dong.content.md --out /tmp/luat-web.html --strict

# 4. Chạy đủ 3 cổng kiểm chứng trước khi lên lớp
node scripts/validate.mjs /tmp/kinh-te.html --strict --profile general
node scripts/check_logic.mjs /tmp/kinh-te.html
node scripts/run_py.mjs scripts/qa.py /tmp/kinh-te.html
```

---

## 4. Bất biến kỹ thuật & các bẫy đã biết (KHÔNG được làm vỡ)

1. **Giữ HTML sentinel comments (`<!-- ASSET:katex:START -->`, `<!-- PACK:universal:START -->`, `<!-- PACK:dtso:START -->`, `<!-- PROFILE:logo:START -->`):** Hàm `inlineHtmlAssets()` trong `scripts/build.mjs` trả về thẻ `<style>`/`<script>` trần (không giữ thuộc tính `data-*` trên thẻ). Mọi cơ chế tree-shaking ở `build_web.py` và `merge.html` phải dựa trên sentinel comments chứ không dựa vào thuộc tính `data-*` sau khi inline.
2. **Bất biến bảo mật (`0` ngoại lệ):**
   - Khối `@@SLIDES@@` tuyệt đối cấm `<script>`, `<iframe>`, thuộc tính `on*=`, URL `http(s)://` (kể cả trong CSS `url(...)`).
   - Toàn bộ widget `universal` (đặc biệt `parametric-plot`) và trình kiểm chứng công thức `verify.kind="formula"` **tuyệt đối cấm `eval()` và `new Function()`** — bắt buộc dùng bộ phân tích đệ quy an toàn `EduMathExpr` (whitelist: `pi`, `e`, `+ - * / ^`, `sin`, `cos`, `tan`, `exp`, `ln`, `log10`, `sqrt`, `abs`, `min`, `max`, `floor`, `ceil`, `round`, `pow`) và lọc rich HTML qua `EduWidgets.sanitizeRichHTML()`.
   - `diagram-hotspot` bắt buộc dùng kiến trúc **slot-content** (đặt `<svg>` / `<img class="diagram-img">` trực tiếp bên trong thẻ `<div>`, không nhét chuỗi SVG/HTML vào JSON `data-config`).
   - Bảo toàn bản vá XSS `postMessage` `setState` + `sanitizePreviewUrl()` trong `runtime/vendor/reveal/reveal.js` và các bản vá `H1–H3` / `M1–M6` ở `build_web.py` & `merge.html`.
3. **Ngân sách Skill & Quy tắc kiểm chuẩn:**
   - Root `SKILL.md` ≤ `5,120 B`; Web `SKILL.md` (Gemini & ChatGPT) ≤ `4,800 B` (`SKILL_MD_MAX_BYTES`) và ≤ `120` dòng, frontmatter giữ đúng 4 trường portable (`name`, `description` bắt đầu `"Use when"`, `license`, `metadata`).
   - `references/widget-catalog.md` bị chặn ở `220` dòng (`scripts/build.mjs`) — khi số lượng widget tăng lên 23, giữ mô tả schema súc tích hoặc tách phần schema dài theo Progressive Disclosure để không vượt trần `220` dòng.
   - Mọi widget JS trong `runtime/js/` bắt buộc bọc IIFE `(function (root) { 'use strict'; ... })` với `0` khai báo `class`/`let`/`const` ở cấp top-level (`scripts/tests/test_widgets.mjs`).
   - Không viết tên tệp chưa tồn tại hoặc tệp không đóng gói vào ZIP trong dấu backtick ở `references/*.md` (vì `quick_validate.py` và `test_web_packages.mjs` kiểm tra liên kết & scrubbing); dùng placeholder `<pack>` hoặc văn bản thường.
4. **Đóng băng gói di sản:** Google đã thay Gems bằng **Gemini Skills (17/11/2026)** và OpenAI ngừng Custom GPTs (**11/12/2026**). Không đầu tư mở rộng tính năng mới cho `exports/gpts/` và `exports/gems/` — chỉ giữ ở trạng thái đóng băng không lỗi.

---

## 5. Lộ trình tiếp theo (`v6.0.0` Kiểm chứng cuối & `v6.1`)

### Bước tiếp theo #1 — Tái đóng gói, QA tổng hợp & Kiểm chứng thực địa `v6.0.0`
1. **[x] Tái sinh & kiểm thử toàn kho (đã hoàn tất & xác minh):** đã chạy `npm run catalog && npm run export && npm test` (**72/72 Node PASS**, **23/24 Python PASS** / 1 skipped), kiểm thử qua đủ 3 cổng (`validate.mjs --strict`, `check_logic.mjs` tổng `120` checks, `qa.py`) trên toàn bộ 7 bộ đề (`bai-2-1`, `bai-2-2`, `bai-2-5`, `demo-physics-en`, `demo-history-vi`, `kinh-te-vi-mo`, `luat-hop-dong`) và xác minh sống `exports/gemini-skill/merge.html` trên Chromium `file://` (`0` lỗi).
2. **[ ] Gemini Web (kiểm chứng thực địa trên web app):** upload `exports/gemini-skill/interactive-slides-gemini-skill.zip` lên `gemini.google.com`, sinh bài thực tế và thử ghép thêm ca có `.pptx` + `--parts` qua `merge.html`.
3. **[ ] ChatGPT Web & Máy giảng đường offline:** kiểm tra chạy `scripts/build_web.py` trong ChatGPT Code Interpreter và chiếu thử trên Chrome/Edge Windows khi ngắt Wi-Fi (`F`, `S`, `B`/`C`, `M`, `A+`/`A-`, `R`).

### Hoãn sang `v6.1` Đợt 2B (chưa làm sớm)
- `chart-compare`, `timeline`, `flashcards`, `step-walkthrough` — chỉ triển khai khi giáo án thực tế chứng minh 4 widget `universal` (`v6.0.0`) + `.fragment`/SVG tĩnh chưa đủ.
- Mọi Domain Pack chuyên ngành mới (Vật lý/Hóa/Luật/Y...) — chỉ thêm khi gặp mô phỏng trạng thái phức tạp thực sự không diễn đạt nổi bằng nguyên thủy phổ quát (`Universal-First`).

---

## 6. Prompt mẫu để tiếp tục nhanh ở phiên hội thoại mới

Sao chép và dán khối dưới đây vào đầu phiên hội thoại mới:

```text
Hãy đọc file docs/HANDOFF.md và README.md trong repo /home/antigravity/interactive-slides (hiện đang ở v6.0.0).
Tóm tắt ngắn trạng thái trong 3 dòng rồi giúp tôi thực hiện tiếp:
- [Chọn 1: (A) Chạy QA/tái đóng gói hoặc vá phản hồi thực địa Gemini Web / ChatGPT Web / Windows giảng đường: <mô tả>, HOẶC (B) Triển khai bài giảng mẫu/tính năng mới v6.1 cho môn <tên môn>, giữ nguyên mọi bất biến trong docs/HANDOFF.md mục 4.]
```
