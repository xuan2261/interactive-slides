# Project Handoff — Interactive Slides (`v5.3.0` → `v6.0` Multi-Subject Roadmap)

> **Cập nhật:** 2026-12-05 · **HEAD:** `1ec14b6` (`main`, tag `v5.3.0`)  
> **GitHub:** https://github.com/xuan2261/interactive-slides (CI xanh trên `main` & tags)  
> **Google Drive:** `Skill_Slide/interactive-slides` (đã đồng bộ 154 tệp tại `v5.3.0`; thư mục cũ đã lưu trữ gọn vào `Skill_Slide/_ARCHIVE`)

Tài liệu bàn giao này tổng hợp đầy đủ ngữ cảnh, lịch sử xây dựng, các quyết định kiến trúc đã chốt, bẫy kỹ thuật phải giữ nguyên, trạng thái kiểm chứng hiện hành và lộ trình tiếp theo để có thể mở bất kỳ phiên làm việc mới nào và tiếp tục ngay mà không mất ngữ cảnh.

---

## 1. Tóm tắt trạng thái hiện tại (`v5.3.0`)

`interactive-slides` đã chuyển hoàn chỉnh từ một skill cố định cho môn Điện tử số – Học viện Hải quân (HVHQ) thành **nền tảng tạo bài giảng tương tác HTML5 Reveal.js 100% offline cho mọi môn học** (STEM, Kinh tế, Luật, Lịch sử, Y học, Ngoại ngữ, Quân sự, Điện tử số...), đồng thời giữ **100% tương thích ngược** với toàn bộ giáo án Điện tử số & HVHQ.

### Chỉ số kiểm chứng thực tế tại `1ec14b6` (`v5.3.0`)

| Hạng mục | Kết quả đã đo |
|---|---|
| Bộ kiểm thử tự động (`npm test` + `INTERACTIVE_SLIDES_SAMPLE_DIR`) | **84/84 PASS** (`62/62` Node + `22/22` Python, 0 fail, 0 skip) |
| GitHub Actions CI (`.github/workflows/ci.yml`, `ubuntu-latest`) | **PASS** (17s trên `main`, 21s trên tag `v5.3.0`; test cả DTSo + 2 bài đa môn CLI & Web) |
| Bài mẫu Lịch sử Việt Nam (`evals/cases/demo-history-vi.content.md`) | **`426.3 KB`** đồng nhất trên cả 3 bộ build (`build.mjs`, `build_web.py`, `merge.html` — giảm **67.6%** vs `1,315.5 KB`); `DTSo:off`, `KaTeX:off`, `h2 margin-left = 0`, PASS 3 cổng & QA 28px/56px |
| Bài mẫu Vật lý Tiếng Anh (`evals/cases/demo-physics-en.content.md`) | **`1,056.7 KB`** đồng nhất CLI & Web (`DTSo:off`, `KaTeX:on`, `lang=en`, nút tiếng Anh `"✓ Correct!"`, `logo_indent_leaks = []`), PASS 3 cổng & QA 28px/56px |
| Tương thích ngược DTSo + HVHQ (`bai-2-1`, `bai-2-2`, `bai-2-5`) | **124/124 slide PASS** (`validate --outline --strict` 0/0, `check_logic` 75/75 checks, `qa.py` 28px & 56px); `merge.html` + `Bai_2_5.pptx` nhúng đủ logo + **21/21 ảnh (4 GIF động Proteus)** |
| Kiểm chuẩn Skill (`quick_validate.py` + `lint_cruft.py --routing`) | **0 error, 0 cruft** (`high=0 medium=0 low=0`) trên Root, Gemini Skill và ChatGPT Plugin |
| Dung lượng gói phân phối | Root `SKILL.md`: **4,826 B** · Gemini ZIP: **567.4 KB** (`SKILL.md` 4,478 B) · ChatGPT ZIP: **713.3 KB** (`SKILL.md` 4,663 B) · `merge.html`: **765.0 KB** |

---

## 2. Lịch sử xây dựng & các mốc đã hoàn thành

| Commit / Tag | Trọng tâm đã hoàn thành |
|---|---|
| `d1bf27d` (`v5.0.0`) | Dựng lại toàn bộ skill từ gốc `CDSo_Slides`: vendored offline 100% (Reveal.js 5.2, KaTeX 0.16.22 woff2-inlined, Chalkboard SVG, Menu, CustomControls, Notes), 19 EduWidgets IIFE (2 core + 17 DTSo), pipeline 5 bước, 3 deck eval thật (`bai-2-1`, `bai-2-2`, `bai-2-5`). |
| `c5dc66c` (`v5.1.0`) | Đóng toàn bộ lỗi P0/P1 sau Swarm Audit đợt 1: cuộn dọc 56px thật (`height: 100%; box-sizing: border-box`), thay Font Awesome 200 KB bằng 7.3 KB inline SVG mask (`runtime/vendor/fontawesome/fa-solid-inline.css`), sửa crash Preview `blob:null` & nén Gzip `merge.html`, sửa lỗi thuật toán/UI 17 widget DTSo (gồm `kmap.indexing`, `truth-table.hidden`, nhãn luật Null `1+X=1`), giữ 4 GIF động Proteus trong `extract_source.py`, thêm `scripts/run_py.mjs` xuyên nền tảng Windows/macOS/Linux. |
| `00fd30e` (`v5.2.0`) | Đóng gói chuẩn 2026: **Gemini Web Skill** (`exports/gemini-skill/`, thay Gems từ 17/11/2026), **ChatGPT Web Plugin** (`exports/chatgpt-plugin/` + `.agents/plugins/marketplace.json`, thay Custom GPTs từ 11/12/2026), và trình build thuần Python 3 stdlib `scripts/build_web.py`. |
| `49b16d2` (`v5.2.1`) | Đóng lỗ hổng High XSS `postMessage` `setState` → `previewIframe`/`previewImage`/`previewVideo` trong `runtime/vendor/reveal/reveal.js` (bảo toàn Speaker View `notes.js`), chống ZIP-bomb & UTF-16/32 XXE trong `build_web.py` & `merge.html`, thêm alias `slide-NN-img-MM.<ext>` + fallback đuôi ảnh (`.webp`/`.jpg` ↔ `.jpeg`/`.png`) cho `merge.html` & `build_web.py`, nâng icon ChatGPT lên `256×256` RGBA (`runtime/vendor/logo-hvhq-square.png`), tạo GitHub repo + GitHub Actions CI. |
| `52520f5` → `add76cc` | Rà soát & đồng bộ toàn bộ tài liệu theo chuẩn `ak-docs` (gỡ nhãn phiên bản cũ trên tài liệu evergreen, sửa mô tả SVG icons, đồng bộ `README.md` / `references/*` / `CHANGELOG.md` và tái xuất `exports/`). |
| `1ec14b6` (`v5.3.0`) | **Pha 1 Đa Môn Học (Decoupling Foundation):** tách 3 lớp `Core` / `Packs` (`runtime/packs.json`, `scripts/packs.mjs`, tách `components-core.css` & `components-dtso.css`) / `Profiles` (`general` vs `hvhq`); gắn HTML sentinel comments để cả `build.mjs`, `build_web.py` và `merge.html` tự cắt KaTeX/DTSo/logo; thêm `@@META@@`, `EduWidgets.i18n` (`vi`/`en`), `quiz` numeric `tolerance`, `random-picker` `items[]`, `body.has-deck-logo`, tách `scripts/verifiers/dtso.mjs`, thêm `references/pedagogy-general.md`, trung lập hóa gói Web thành `"Interactive Slides"`, và chứng minh 2 bài mẫu ngoài DTSo (`demo-physics-en`, `demo-history-vi`) ngay trên CI. |

---

## 3. Kiến trúc hiện hành & Bộ lệnh chuẩn

### Kiến trúc 3 lớp (`v5.3.0`)

```text
interactive-slides/
├── SKILL.md                             # ≤ 5 KB, trung lập mọi môn, Progressive Disclosure 1 cấp
├── runtime/
│   ├── packs.json                       # Nguồn chân lý chung: packs (core, dtso) + profiles (general, hvhq)
│   ├── css/
│   │   ├── theme.css                    # .deck-logo, .hvhq-logo; h2 margin-left:62px chỉ bật khi có logo
│   │   ├── components-core.css          # CSS lõi: quiz, random-picker, .widget-error (7.8 KB)
│   │   └── components-dtso.css          # CSS gói Điện tử số (23.7 KB, tự cắt khi không dùng DTSo)
│   └── js/
│       ├── core/                        # registry (+EduWidgets.i18n vi/en), quiz-engine (+tolerance), random-picker (+items[]), toolbar, menu-patch, reveal-init
│       └── widgets/dtso/                # 16 tệp JS (17 widget DTSo, 210.8 KB, tự cắt khi không dùng)
├── templates/deck.html                  # Tham số {{LANG}}, {{BODY_CLASS}} + sentinel comments ASSET:katex, PACK:dtso, PROFILE:logo
├── scripts/
│   ├── packs.mjs                        # Đọc runtime/packs.json, dò pack tự động, stripSentinelBlock, parseMetaBlock
│   ├── build.mjs                        # CLI bundler (--profile, --pack, --logo, --lang, @@META@@, --generate-catalog)
│   ├── build_web.py                     # Zero-dep Python 3 stdlib builder (cùng cơ chế sentinel stripping + JSON self-check)
│   ├── validate.mjs                     # Cổng 1: BCP-47 lang, --profile auto|general|hvhq, cấm <script>/<iframe>/on*=
│   ├── check_logic.mjs                  # Cổng 2: Universal Quiz Verifier + tự gọi scripts/verifiers/dtso.mjs khi có DTSo
│   ├── qa.py                            # Cổng 3: Chromium offline QA (28px & 56px, .deck-logo, logo_indent_leaks, vi/en)
│   ├── extract_source.py                # Trích PPTX/PDF/MD + giữ nguyên GIF động Proteus
│   ├── export_bundles.mjs               # Xuất đồng bộ Gemini Skill ZIP, ChatGPT Plugin ZIP, marketplace.json, merge.html
│   └── run_py.mjs                       # Wrapper Python xuyên nền tảng (tránh stub MS Store trên Windows)
├── references/                          # authoring-contract, slide-patterns, pedagogy-general, widget-catalog, pedagogy-hvhq, terminology-vi, subject-adapter
├── evals/                               # cases/ (bai-2-{1,2,5}, demo-physics-en, demo-history-vi), decks/, results/, routing-cases.json, rubric.md, CHANGELOG.md
└── exports/                             # gemini-skill/, chatgpt-plugin/, gpts/ (đóng băng), gems/ (đóng băng)
```

### Lệnh thao tác thường dùng

```bash
# 1. Chạy toàn bộ test (kèm giáo án mẫu thật nếu có cục bộ)
INTERACTIVE_SLIDES_SAMPLE_DIR=/path/to/CDSo_Slides npm test

# 2. Tái sinh catalog & toàn bộ gói phân phối Web sau khi sửa runtime/docs
npm run catalog && npm run export

# 3. Build 1 bài giảng đa môn (tự cắt KaTeX/DTSo/logo khi không dùng)
node scripts/build.mjs --content evals/cases/demo-history-vi.content.md --out /tmp/demo.html
# Hoặc dùng trình build Python thuần (giống ChatGPT Code Interpreter / Gemini sandbox):
python3 exports/gemini-skill/interactive-slides/scripts/build_web.py \
  --content evals/cases/demo-history-vi.content.md --out /tmp/demo-web.html --strict

# 4. Chạy đủ 3 cổng kiểm chứng trước khi lên lớp
node scripts/validate.mjs /tmp/demo.html --strict --profile general
node scripts/check_logic.mjs /tmp/demo.html
node scripts/run_py.mjs scripts/qa.py /tmp/demo.html
```

---

## 4. Bất biến kỹ thuật & các bẫy đã biết (KHÔNG được làm vỡ)

1. **Giữ HTML sentinel comments (`<!-- ASSET:katex:START -->`, `<!-- PACK:dtso:START -->`, `<!-- PROFILE:logo:START -->`):** Hàm `inlineHtmlAssets()` trong `scripts/build.mjs` trả về thẻ `<style>`/`<script>` trần (không giữ thuộc tính `data-*` trên thẻ). Mọi cơ chế tree-shaking ở `build_web.py` và `merge.html` phải dựa trên sentinel comments chứ không dựa vào thuộc tính `data-*` sau khi inline.
2. **Bất biến bảo mật (`0` ngoại lệ):**
   - Khối `@@SLIDES@@` tuyệt đối cấm `<script>`, `<iframe>`, thuộc tính `on*=`, URL `http(s)://` (kể cả trong CSS `url(...)`).
   - Mọi widget tương tác tương lai (kể cả bộ tính công thức cho `parametric-plot`) **tuyệt đối cấm `eval()` và `new Function()`** — bắt buộc dùng parser đệ quy an toàn (allowlist toán tử + hàm `Math`) và lọc rich HTML qua `EduWidgets.sanitizeRichHTML()`.
   - Bảo toàn bản vá XSS `postMessage` `setState` + `sanitizePreviewUrl()` trong `runtime/vendor/reveal/reveal.js`.
3. **Ngân sách Skill & Quy tắc kiểm chuẩn:**
   - Root `SKILL.md` ≤ `5,120 B`; Web `SKILL.md` (Gemini & ChatGPT) ≤ `4,800 B` (`SKILL_MD_MAX_BYTES`) và ≤ `120` dòng, frontmatter giữ đúng 4 trường portable (`name`, `description` bắt đầu `"Use when"`, `license`, `metadata`).
   - `references/widget-catalog.md` bị chặn ở `220` dòng (`scripts/build.mjs`). Khi thêm widget mới ở `v6.0`, cân nhắc tách phần schema DTSo sang tài liệu riêng theo Progressive Disclosure để tránh tràn giới hạn.
   - Mọi widget JS trong `runtime/js/` bắt buộc bọc IIFE `(function (root) { 'use strict'; ... })` với `0` khai báo `class`/`let`/`const` ở cấp top-level (được kiểm tra bởi `scripts/tests/test_widgets.mjs`).
   - Không viết tên tệp chưa tồn tại hoặc tệp không đóng gói vào ZIP trong dấu backtick ở `references/*.md` (vì `quick_validate.py` kiểm tra liên kết tệp); dùng placeholder `<pack>` hoặc văn bản thường.
4. **Đóng băng gói di sản:** Google đã thay Gems bằng **Gemini Skills (17/11/2026)** và OpenAI ngừng Custom GPTs (**11/12/2026**). Không đầu tư mở rộng tính năng mới cho `exports/gpts/` và `exports/gems/` — chỉ giữ ở trạng thái đóng băng không lỗi.

---

## 5. Kết quả Brainstorm `--ultra --advice` & Lộ trình `v6.0` tiếp theo

Kết quả vòng đánh giá độc lập 5 ứng viên (`ak-brainstorm --ultra` + `Kongming --advice` + `ak-sowat`):
- **Kiến trúc thắng cuộc (`Candidate B`, `103/120`, `ultra: picked=1/5 margin=low unanimous=no rejected_all=no`):** Kiến trúc 3 lớp (*Lõi + Nguyên thủy khai báo phổ quát* / *Domain Packs nạp lười* / *Hồ sơ đơn vị*) + Single Block-Tagged `TEMPLATE-offline.html` dùng sentinel comments + `@@META@@`.
- **Pha 1 (`v5.3.0`) ĐÃ HOÀN THÀNH.** Các bước tiếp theo theo đúng thứ tự ưu tiên:

### Bước tiếp theo #1 — Kiểm chứng thực địa `v5.3.0` (15–30 phút, ƯU TIÊN SỐ 1)
1. **Gemini Web:** upload `exports/gemini-skill/interactive-slides-gemini-skill.zip` (`567.4 KB`), thử soạn 1 bài giảng thật ngoài Điện tử số (và 1 bài có `.pptx` qua `merge.html`).
2. **ChatGPT Web:** import từ GitHub `xuan2261/interactive-slides` (Admin → Plugins → Import from GitHub) hoặc upload `exports/chatgpt-plugin/interactive-slides-chatgpt-plugin.zip` (`713.3 KB`), kiểm tra chạy `scripts/build_web.py` trong Code Interpreter xuất thẳng tệp `.html`.
3. **Máy giảng đường Windows 10/11 (ngắt Wi-Fi):** mở tệp `.html` mới và `evals/decks/bai-2-5-v5.html` trên Chrome/Edge; kiểm tra `F`, `S` (Speaker View), `B`/`C` (Chalkboard), `M` (Menu), `A+`/`A-` (`56px` cuộn dọc mượt), `R` (quiz) và 4 GIF động Proteus.

### Bước tiếp theo #2 — `v6.0` Đợt 2A (CHỈ làm khi có nhu cầu thực tế từ Bước #1)
Thay vì xây gói JS riêng cho từng môn học, triển khai đúng **4 widget phổ quát đòn bẩy cao nhất** trong thư mục widget phổ quát mới (~45 KB raw JS, ~12 KB gzip, 100% IIFE, dùng biến CSS Sáng/Tối, pass `qa.py` 28px & 56px, hỗ trợ `EduWidgets.i18n`):

1. **`diagram-hotspot` (~9 KB):** ghim điểm nóng tọa độ `%` trên ảnh gốc `.diagram-img` hoặc inline SVG (2 chế độ: *Khám phá* & *Tự kiểm tra vị trí*) — dùng cho Y học (giải phẫu), Quân sự (sa bàn/bản đồ), Địa lý/Lịch sử, Cơ khí/Kỹ thuật.
2. **`match-order` (~10 KB):** bài tập ghép cặp (`mode: "match"`) và sắp xếp trình tự (`mode: "order"`), hỗ trợ click + bàn phím + kéo-thả, tự gắn `isExercise: true` (`≤ 1` bài tập/slide) — dùng cho mọi môn học.
3. **`branching-scenario` (~10 KB):** cây tình huống rẽ nhánh JSON (`nodes`, `choices`, phản hồi theo quyết định, quay lại/chơi lại) — dùng cho Luật (án lệ), Y lâm sàng, Chiến thuật Quân sự, Kinh tế/Quản trị.
4. **`parametric-plot` (~16 KB, gồm parser toán học đệ quy an toàn ~3.5 KB không `eval`)** + bổ sung **`type: "cloze"`** & **`verify.kind: "formula"`** cho `quiz`: thanh trượt tham số vẽ tối đa 2–3 đường cong SVG \(y = f(x; \text{params})\) và bảng KPI — dùng cho Toán, Vật lý, Hóa học, Kinh tế (Cung–Cầu), Tài chính. *(Khóa cứng phạm vi: không 3D, không phương trình ẩn, không biến tướng thành GeoGebra).*
5. **Kèm theo:** bổ sung bộ kiểm chứng phổ quát trong `scripts/verifiers/` (kiểm tra đồ thị `branching-scenario` không node cụt, tọa độ `diagram-hotspot` trong `[0,100]`, cú pháp & biên không `NaN` của `parametric-plot`, `quiz` `verify.kind="formula"` & `cloze`), bộ test XSS/fuzzing, và hướng dẫn ánh xạ môn học gọn.

### Hoãn sang `v6.1` Đợt 2B (chưa làm sớm)
- `chart-compare`, `timeline`, `flashcards`, `step-walkthrough` — chỉ triển khai khi giáo án thực tế chứng minh Đợt 2A + `.fragment`/SVG tĩnh chưa đủ.
- Mọi Domain Pack chuyên ngành mới (Vật lý/Hóa/Luật/Y...) — chỉ thêm khi gặp mô phỏng trạng thái phức tạp thực sự không diễn đạt nổi bằng primitive phổ quát.

---

## 6. Prompt mẫu để tiếp tục nhanh ở phiên hội thoại mới

Sao chép và dán khối dưới đây vào đầu phiên hội thoại mới:

```text
Hãy đọc file docs/HANDOFF.md và README.md trong repo /home/antigravity/interactive-slides (hiện đang ở v5.3.0, commit 1ec14b6).
Tóm tắt ngắn trạng thái trong 3 dòng rồi giúp tôi thực hiện tiếp:
- [Chọn 1: (A) Vá lỗi/phản hồi từ test thực địa Gemini Web / ChatGPT Web / Windows giảng đường: <mô tả lỗi>, HOẶC (B) Triển khai v6.0 Đợt 2A gồm 4 widget phổ quát (diagram-hotspot, match-order, branching-scenario, parametric-plot + quiz cloze) cho các môn mục tiêu: <ghi 1-2 môn>, giữ nguyên mọi bất biến trong docs/HANDOFF.md mục 4.]
```
