# Project Handoff — Interactive Slides (`v5.3.1` → `v6.0` Multi-Subject Roadmap)

> **Cập nhật:** 2026-12-06 · **Phiên bản:** `v5.3.1` (nâng cấp từ nền `v5.3.0`, commit `1ec14b6`)  
> **GitHub:** https://github.com/xuan2261/interactive-slides (CI xanh trên `main` & tags)  
> **Google Drive:** `Skill_Slide/interactive-slides` (thư mục cũ đã lưu trữ gọn vào `Skill_Slide/_ARCHIVE`)

Tài liệu bàn giao này tổng hợp đầy đủ ngữ cảnh, lịch sử xây dựng, các quyết định kiến trúc đã chốt, bẫy kỹ thuật phải giữ nguyên, trạng thái hiện hành tại `v5.3.1` và lộ trình `v6.0` tiếp theo để mở phiên mới mà không mất ngữ cảnh.

---

## 1. Tóm tắt trạng thái hiện tại (`v5.3.1`)

`interactive-slides` đã hoàn thiện nền tảng bài giảng HTML5 Reveal.js 100% offline cho **mọi môn học** (`v5.3.0`) và vừa được củng cố ở bản **`v5.3.1`** về đồng bộ giao diện dùng chung, độ phủ sư phạm Bài 2.1 vượt chuẩn tham chiếu `N6th4`, bảo mật/đồng nhất CLI–Web (`H1–H3`, `M1–M6`) và ghép giáo án dài theo phần (`--parts` / `merge.html` append).

### Tổng hợp thay đổi trọng tâm ở `v5.3.1` (trên nền kiểm chứng `v5.3.0`)

| Hạng mục | Nội dung nâng cấp & kiểm chứng |
|---|---|
| **Nền `v5.3.0` (`1ec14b6`) đã đo** | `84/84` test (`62/62` Node + `22/22` Python); CI xanh; `demo-history-vi` **426.3 KB** (`DTSo:off`, `KaTeX:off`); `demo-physics-en` **1,056.7 KB** (`lang=en`); `bai-2-1/2-2/2-5` PASS 3 cổng (`75/75` logic checks); `merge.html` + `Bai_2_5.pptx` nhúng đủ **21/21 ảnh (4 GIF Proteus)**. |
| **Giao diện dùng chung & `bai-2-1.content.md` (`v5.3.1`)** | Chuyển `.card-box`, `.card-accent`, `.table-wrap`, `.mono`, `.svg-diagram` vào `runtime/css/theme.css`; mở rộng `bai-2-1.content.md` lên **60 slide** (rút gọn Slide 7 `CĐR1–CĐR4`, tách slide kết thành `TỔNG KẾT BÀI 2.1` + `ÔN TẬP & HƯỚNG DẪN TỰ HỌC`, thêm bảng `0–15` 8 hàng, ma trận `4×4`, Gray `0–15`, khôi phục đủ **11** `conversion-exercise` + **2** `tt-exercise` + **2** `td-exercise` = **15** bài tập tách riêng `1` bài/slide, `60/60` notes, `0` hex nội tuyến) — vượt bản tham chiếu `N6th4` trên cả 7 trục rubric. |
| **Sửa tràn dọc `28px` tại `demo-history-vi.content.md`** | Xóa CSS trùng trong `@@THEME_OVERRIDE@@`; rút gọn Slide 6 (`Kiểm tra nhanh — Câu 1`) hết tràn dọc `753px > 720px` ở `28px` mà vẫn giữ trọn mốc `26/1/1954` và `"Đánh nhanh, thắng nhanh"` → `"Đánh chắc, tiến chắc"`. |
| **Bảo mật & Đồng nhất CLI/Web (`H1–H3`, `M1–M6`)** | Đồng bộ xử lý an toàn giữa `build.mjs`, `build_web.py`, `merge.html`, siết chặt `validate.mjs` và bổ sung kiểm tra tràn dọc `28px` trong `qa.py`. |
| **Ghép deck dài (`--parts` & `merge.html` append)** | Hỗ trợ `--parts` trong `build.mjs` / `build_web.py` và chế độ nối thêm slide ngay trong `merge.html` cho bài giảng dài (`> 25` slide) trên Gemini Web / ChatGPT Web. |
| **Tài liệu & Thang chấm đa môn** | Tái cấu trúc `references/slide-patterns.md` (1–8 & 12 đa môn mặc định, 9–11 chuyên ngành DTSo); cập nhật `evals/rubric.md` (`R2–R5`, `U1–U5` + `P1–P10`, Section 3); thêm `.env`/`.env.*` vào `.gitignore`; nâng phiên bản `package.json` & `SKILL.md` (`v5.3.1`, ≤ 5 KB). |

> **Lưu ý:** Sau khi hợp nhất tất cả các nhánh chỉnh sửa runtime/scripts/docs của `v5.3.1`, cần chạy lại `npm run catalog && npm run export && npm test` và build/QA lại `evals/decks/bai-2-1-v5.html` trước khi đóng gói phát hành cuối.

---

## 2. Lịch sử xây dựng & các mốc đã hoàn thành

| Commit / Tag | Trọng tâm đã hoàn thành |
|---|---|
| `d1bf27d` (`v5.0.0`) | Dựng lại toàn bộ skill từ gốc `CDSo_Slides`: vendored offline 100% (Reveal.js 5.2, KaTeX 0.16.22 woff2-inlined, Chalkboard SVG, Menu, CustomControls, Notes), 19 EduWidgets IIFE (2 core + 17 DTSo), pipeline 5 bước, 3 deck eval thật (`bai-2-1`, `bai-2-2`, `bai-2-5`). |
| `c5dc66c` (`v5.1.0`) | Đóng toàn bộ lỗi P0/P1 sau Swarm Audit đợt 1: cuộn dọc 56px thật (`height: 100%; box-sizing: border-box`), thay Font Awesome 200 KB bằng 7.3 KB inline SVG mask (`runtime/vendor/fontawesome/fa-solid-inline.css`), sửa crash Preview `blob:null` & nén Gzip `merge.html`, sửa lỗi thuật toán/UI 17 widget DTSo (gồm `kmap.indexing`, `truth-table.hidden`, nhãn luật Null `1+X=1`), giữ 4 GIF động Proteus trong `extract_source.py`, thêm `scripts/run_py.mjs` xuyên nền tảng Windows/macOS/Linux. |
| `00fd30e` (`v5.2.0`) | Đóng gói chuẩn 2026: **Gemini Web Skill** (`exports/gemini-skill/`), **ChatGPT Web Plugin** (`exports/chatgpt-plugin/` + `.agents/plugins/marketplace.json`) và trình build thuần Python 3 stdlib `scripts/build_web.py`. |
| `49b16d2` (`v5.2.1`) | Đóng lỗ hổng High XSS `postMessage` `setState` → `previewIframe`/`previewImage`/`previewVideo` trong `runtime/vendor/reveal/reveal.js` (bảo toàn Speaker View `notes.js`), chống ZIP-bomb & UTF-16/32 XXE trong `build_web.py` & `merge.html`, thêm alias `slide-NN-img-MM.<ext>` + fallback đuôi ảnh, nâng icon ChatGPT lên `256×256` RGBA, tạo GitHub repo + GitHub Actions CI. |
| `1ec14b6` (`v5.3.0`) | **Pha 1 Đa Môn Học (Decoupling Foundation):** tách 3 lớp `Core` / `Packs` (`runtime/packs.json`, `scripts/packs.mjs`, tách `components-core.css` & `components-dtso.css`) / `Profiles` (`general` vs `hvhq`); gắn HTML sentinel comments; thêm `@@META@@`, `EduWidgets.i18n` (`vi`/`en`), `quiz` numeric `tolerance`, `random-picker` `items[]`, `body.has-deck-logo`, tách `scripts/verifiers/dtso.mjs`, thêm `references/pedagogy-general.md`, bổ sung `demo-physics-en` & `demo-history-vi`. |
| **`v5.3.1` (hiện hành)** | **Đồng bộ Visual/UX & Hardening:** chuyển `.card-box`/`.card-accent`/`.table-wrap`/`.mono`/`.svg-diagram` vào `theme.css`; nâng `bai-2-1.content.md` lên 60 slide / 15 bài tập vượt `N6th4`; sửa tràn `28px` tại `demo-history-vi` S06; vá bảo mật & đồng nhất CLI/Web (`H1–H3`, `M1–M6`); thêm `--parts` / `merge.html` append cho deck dài; chuẩn hóa `slide-patterns.md` & `rubric.md` (`U1–U5` + `P1–P10`). |

---

## 3. Kiến trúc hiện hành & Bộ lệnh chuẩn

### Kiến trúc 3 lớp (`v5.3.1`)

```text
interactive-slides/
├── SKILL.md                             # ≤ 5 KB, trung lập mọi môn, ghi chú --parts/merge.html
├── runtime/
│   ├── packs.json                       # Nguồn chân lý chung: packs (core, dtso) + profiles (general, hvhq)
│   ├── css/
│   │   ├── theme.css                    # .deck-logo, .hvhq-logo, .card-box, .card-accent, .table-wrap, .mono, .svg-diagram
│   │   ├── components-core.css          # CSS lõi: quiz, random-picker, .widget-error
│   │   └── components-dtso.css          # CSS gói Điện tử số (tự cắt khi không dùng DTSo)
│   └── js/
│       ├── core/                        # registry (+EduWidgets.i18n vi/en), quiz-engine (+tolerance), random-picker (+items[]), toolbar, menu-patch, reveal-init
│       └── widgets/dtso/                # 16 tệp JS (17 widget DTSo, tự cắt khi không dùng)
├── templates/deck.html                  # Tham số {{LANG}}, {{BODY_CLASS}} + sentinel comments ASSET:katex, PACK:dtso, PROFILE:logo
├── scripts/
│   ├── packs.mjs                        # Đọc runtime/packs.json, dò pack tự động, stripSentinelBlock, parseMetaBlock
│   ├── build.mjs                        # CLI bundler (--profile, --pack, --logo, --lang, --parts, @@META@@, --generate-catalog)
│   ├── build_web.py                     # Zero-dep Python 3 stdlib builder (sentinel stripping, --parts, JSON self-check)
│   ├── validate.mjs                     # Cổng 1: BCP-47 lang, --profile auto|general|hvhq, cấm <script>/<iframe>/on*=
│   ├── check_logic.mjs                  # Cổng 2: Universal Quiz Verifier + tự gọi scripts/verifiers/dtso.mjs khi có DTSo
│   ├── qa.py                            # Cổng 3: Chromium offline QA (28px dọc/ngang & 56px cuộn dọc, .deck-logo, logo_indent_leaks, vi/en)
│   ├── extract_source.py                # Trích PPTX/PDF/MD + giữ nguyên GIF động Proteus
│   ├── export_bundles.mjs               # Xuất đồng bộ Gemini Skill ZIP, ChatGPT Plugin ZIP, marketplace.json, merge.html (+ append)
│   └── run_py.mjs                       # Wrapper Python xuyên nền tảng (Windows/macOS/Linux)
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

# 3. Build 1 bài giảng đa môn (hoặc ghép nhiều phần với --parts)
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
   - Bảo toàn bản vá XSS `postMessage` `setState` + `sanitizePreviewUrl()` trong `runtime/vendor/reveal/reveal.js` và các bản vá `H1–H3` / `M1–M6` ở `build_web.py` & `merge.html`.
3. **Ngân sách Skill & Quy tắc kiểm chuẩn:**
   - Root `SKILL.md` ≤ `5,120 B`; Web `SKILL.md` (Gemini & ChatGPT) ≤ `4,800 B` (`SKILL_MD_MAX_BYTES`) và ≤ `120` dòng, frontmatter giữ đúng 4 trường portable (`name`, `description` bắt đầu `"Use when"`, `license`, `metadata`).
   - `references/widget-catalog.md` bị chặn ở `220` dòng (`scripts/build.mjs`). Khi thêm widget mới ở `v6.0`, cân nhắc tách phần schema DTSo sang tài liệu riêng theo Progressive Disclosure để tránh tràn giới hạn.
   - Mọi widget JS trong `runtime/js/` bắt buộc bọc IIFE `(function (root) { 'use strict'; ... })` với `0` khai báo `class`/`let`/`const` ở cấp top-level (được kiểm tra bởi `scripts/tests/test_widgets.mjs`).
   - Không viết tên tệp chưa tồn tại hoặc tệp không đóng gói vào ZIP trong dấu backtick ở `references/*.md` (vì `quick_validate.py` kiểm tra liên kết tệp); dùng placeholder `<pack>` hoặc văn bản thường.
4. **Đóng băng gói di sản:** Google đã thay Gems bằng **Gemini Skills (17/11/2026)** và OpenAI ngừng Custom GPTs (**11/12/2026**). Không đầu tư mở rộng tính năng mới cho `exports/gpts/` và `exports/gems/` — chỉ giữ ở trạng thái đóng băng không lỗi.

---

## 5. Kết quả Brainstorm `--ultra --advice` & Lộ trình `v6.0` tiếp theo

Kiến trúc thắng cuộc (`Candidate B`, `103/120`, 3 lớp *Core + Nguyên thủy phổ quát* / *Domain Packs nạp lười* / *Hồ sơ đơn vị*) đã hoàn tất Pha 1 (`v5.3.0`) và Pha ổn định/đồng nhất (`v5.3.1`). Các bước tiếp theo theo đúng thứ tự ưu tiên:

### Bước tiếp theo #1 — Tái đóng gói, QA tổng hợp & Kiểm chứng thực địa `v5.3.1` (ƯU TIÊN SỐ 1)
1. **Tái sinh & kiểm thử toàn kho sau hợp nhất:** chạy `npm run catalog && npm run export && npm test`, build lại `evals/decks/bai-2-1-v5.html` và chạy `validate.mjs --strict`, `check_logic.mjs`, `qa.py` (`28px` dọc/ngang & `56px`) trên đủ 5 bộ đề (`bai-2-1`, `bai-2-2`, `bai-2-5`, `demo-physics-en`, `demo-history-vi`).
2. **Gemini Web & `merge.html` append:** upload `exports/gemini-skill/interactive-slides-gemini-skill.zip`, thử soạn 1 bài giảng đa môn dài chia phần nối dần trong `merge.html` (và 1 bài có `.pptx`).
3. **ChatGPT Web:** import từ GitHub `xuan2261/interactive-slides` hoặc upload `exports/chatgpt-plugin/interactive-slides-chatgpt-plugin.zip`, kiểm tra chạy `scripts/build_web.py` (kể cả `--parts`) trong Code Interpreter xuất thẳng tệp `.html`.
4. **Máy giảng đường Windows 10/11 (ngắt Wi-Fi):** kiểm tra `bai-2-1-v5.html` (60 slide) và `bai-2-5-v5.html` trên Chrome/Edge với `F`, `S`, `B`/`C`, `M`, `A+`/`A-` (`56px`), `R` và 4 GIF động Proteus.

### Bước tiếp theo #2 — `v6.0` Đợt 2A (CHỈ làm khi có nhu cầu thực tế từ Bước #1)
Thay vì xây gói JS riêng cho từng môn học, triển khai đúng **4 widget phổ quát đòn bẩy cao nhất** trong thư mục widget phổ quát mới (~45 KB raw JS, ~12 KB gzip, 100% IIFE, dùng biến CSS Sáng/Tối, pass `qa.py` 28px & 56px, hỗ trợ `EduWidgets.i18n`):

1. **`diagram-hotspot` (~9 KB):** ghim điểm nóng tọa độ `%` trên ảnh gốc `.diagram-img` hoặc inline SVG (2 chế độ: *Khám phá* & *Tự kiểm tra vị trí*) — dùng cho Y học, Quân sự, Địa lý/Lịch sử, Cơ khí/Kỹ thuật.
2. **`match-order` (~10 KB):** bài tập ghép cặp (`mode: "match"`) và sắp xếp trình tự (`mode: "order"`), hỗ trợ click + bàn phím + kéo-thả, tự gắn `isExercise: true` (`≤ 1` bài tập/slide) — dùng cho mọi môn học.
3. **`branching-scenario` (~10 KB):** cây tình huống rẽ nhánh JSON (`nodes`, `choices`, phản hồi theo quyết định, quay lại/chơi lại) — dùng cho Luật, Y lâm sàng, Chiến thuật Quân sự, Kinh tế/Quản trị.
4. **`parametric-plot` (~16 KB, gồm parser toán học đệ quy an toàn ~3.5 KB không `eval`)** + bổ sung **`type: "cloze"`** & **`verify.kind: "formula"`** cho `quiz`: thanh trượt tham số vẽ tối đa 2–3 đường cong SVG \(y = f(x; \text{params})\) và bảng KPI — dùng cho Toán, Vật lý, Hóa học, Kinh tế, Tài chính. *(Khóa cứng phạm vi: không 3D, không phương trình ẩn, không biến tướng thành GeoGebra).*
5. **Kèm theo:** bổ sung bộ kiểm chứng phổ quát trong `scripts/verifiers/` (kiểm tra đồ thị `branching-scenario` không node cụt, tọa độ `diagram-hotspot` trong `[0,100]`, cú pháp & biên không `NaN` của `parametric-plot`, `quiz` `verify.kind="formula"` & `cloze`), bộ test XSS/fuzzing, và hướng dẫn ánh xạ môn học gọn.

### Hoãn sang `v6.1` Đợt 2B (chưa làm sớm)
- `chart-compare`, `timeline`, `flashcards`, `step-walkthrough` — chỉ triển khai khi giáo án thực tế chứng minh Đợt 2A + `.fragment`/SVG tĩnh chưa đủ.
- Mọi Domain Pack chuyên ngành mới (Vật lý/Hóa/Luật/Y...) — chỉ thêm khi gặp mô phỏng trạng thái phức tạp thực sự không diễn đạt nổi bằng primitive phổ quát.

---

## 6. Prompt mẫu để tiếp tục nhanh ở phiên hội thoại mới

Sao chép và dán khối dưới đây vào đầu phiên hội thoại mới:

```text
Hãy đọc file docs/HANDOFF.md và README.md trong repo /home/antigravity/interactive-slides (hiện đang ở v5.3.1).
Tóm tắt ngắn trạng thái trong 3 dòng rồi giúp tôi thực hiện tiếp:
- [Chọn 1: (A) Vá lỗi/phản hồi từ test thực địa Gemini Web / ChatGPT Web / Windows giảng đường: <mô tả lỗi>, HOẶC (B) Triển khai v6.0 Đợt 2A gồm 4 widget phổ quát (diagram-hotspot, match-order, branching-scenario, parametric-plot + quiz cloze) cho các môn mục tiêu: <ghi 1-2 môn>, giữ nguyên mọi bất biến trong docs/HANDOFF.md mục 4.]
```
