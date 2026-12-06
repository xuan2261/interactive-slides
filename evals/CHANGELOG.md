# Nhật ký phiên bản (CHANGELOG)

## [6.0.0] — Bộ Widget Phổ Quát Đa Môn (Wave 2A Universal Cross-Discipline Widgets, 2026)

### Kiến trúc & tính năng mới

- **Bộ 4 Widget Phổ quát (`universal` pack — 100% IIFE, CSS vars, song ngữ `vi`/`en`):**
  - **`diagram-hotspot`:** kiến trúc slot-content đặt `<svg>` nội tuyến hoặc `<img class="diagram-img">` trực tiếp bên trong thẻ widget (không nhúng vào JSON), hỗ trợ chế độ *Khám phá* (`explore`) và *Tự kiểm tra vị trí* (`quiz`) theo tọa độ phần trăm `[0, 100]`.
  - **`match-order`:** bài tập ghép cặp (`mode: "match"`, `pairs[]`) và sắp xếp trình tự (`mode: "order"`, `items[]`), hỗ trợ click, bàn phím và kéo-thả; tự áp dụng giới hạn mật độ `≤ 1` bài tập/slide.
  - **`branching-scenario`:** cây tình huống rẽ nhánh ra quyết định (`start`, `nodes`, `choices[].feedback`, nhãn kết cục `"optimal" | "acceptable" | "risk" | "end"`), hỗ trợ quay lại bước trước và chơi lại từ đầu; tự áp dụng giới hạn mật độ `≤ 1` bài tập/slide.
  - **`parametric-plot`:** đồ thị SVG 2D tương tác theo thanh trượt tham số với **bộ phân tích biểu thức đệ quy an toàn `EduMathExpr`** (**0 `eval()`**, **0 `new Function()`**, whitelist hằng/hàm `pi`, `e`, `+ - * / ^`, `sin`, `cos`, `tan`, `exp`, `ln`, `log10`, `sqrt`, `abs`, `min`, `max`, `floor`, `ceil`, `round`, `pow`), kèm điểm đánh dấu `markers[]` và bảng chỉ số `readout[]`.
- **Nâng cấp `quiz-engine` (`core`):**
  - Thêm dạng điền khuyết nhiều chỗ trống **`type: "cloze"`** với đánh dấu `{{blank}}`, mảng `blanks[]` và hỗ trợ `tolerance` số học trên từng ô hoặc toàn câu.
  - Thêm kiểm chứng công thức **`verify.kind = "formula"`** (`expr`, `vars`, `tolerance`) chạy trực tiếp qua `EduMathExpr` trong `check_logic.mjs`.
- **Đóng gói, Tree-shaking & Kiểm chứng tự động (`--pack universal` / `--pack auto`):**
  - Khai báo pack `universal` trong `runtime/packs.json` kèm `runtime/css/components-universal.css` và `<!-- PACK:universal:START/END -->` đồng bộ trên `templates/deck.html`, `scripts/build.mjs`, `scripts/build_web.py` và `merge.html` — tự cắt gọn khi bài giảng không dùng widget phổ quát.
  - Bổ sung `scripts/verifiers/universal.mjs` (kiểm tra đồ thị `branching-scenario` không nút cụt/nút cô lập, tọa độ `diagram-hotspot` trong `[0,100]`, biên hữu hạn của `parametric-plot`) cùng kiểm tra `cloze` và `verify.kind="formula"` trong `scripts/check_logic.mjs`.
  - Mở rộng `scripts/validate.mjs` (schema `cloze`, slot-content `diagram-hotspot`, `≤ 1` bài tập/slide cho cả `match-order`/`branching-scenario`) và `scripts/qa.py` (test tương tác widget `universal` + tràn dọc `28px` `≤ 720px`).
- **Bộ bài giảng chuẩn mực mới & Tài liệu `v6.0.0`:**
  - Tạo **`evals/cases/kinh-te-vi-mo.content.md`** (**26 slide**, Tiếng Việt): Cung–Cầu, Co giãn, Phúc lợi & DWL, dùng đủ `random-picker` (`items[]`), 2× `parametric-plot`, 2× `diagram-hotspot` (`explore` + `quiz`), 2× `match-order`, `branching-scenario` và đủ 4 dạng `quiz` (`mcq`, `tf`, `fill` + `verify.kind="formula"`, `cloze`).
  - Tạo **`evals/cases/luat-hop-dong.content.md`** (**25 slide**, Tiếng Việt, **0 KaTeX**, `~575 KB` / `≤ 600 KB`): Giao kết, hiệu lực, hợp đồng vô hiệu & chế tài theo BLDS 2015 / LTM 2005, dùng `random-picker` (`items[]`), 2× `branching-scenario`, 2× `diagram-hotspot`, 2× `match-order` và 2× `quiz` `cloze` + `mcq`/`tf`.
  - Nâng cấp **`evals/cases/demo-physics-en.content.md`** (**9 slide**, Tiếng Anh): bổ sung slide `parametric-plot` dao động điều hòa \(x(t) = A\cos(\omega t)\) và `verify.kind="formula"` (`2*pi*sqrt(m/k)`) cho bài toán tính chu kỳ `T`.
  - Cập nhật đồng bộ `package.json` (`6.0.0`), `SKILL.md` (`≤ 5,120 B`), `references/` (`authoring-contract.md`, `slide-patterns.md` 16 mẫu, `pedagogy-general.md`, `subject-adapter.md`), `evals/rubric.md`, `README.md` và `docs/HANDOFF.md`.

### Kết quả kiểm chứng v6.0.0

- **Bộ kiểm thử tự động (`npm test`):** **72/72 Node tests PASS** (`0` fail, `0` skip) + **24 Python tests OK** (**23 PASS**, **1 skipped** — env-gated `INTERACTIVE_SLIDES_SAMPLE_DIR` / LibreOffice).
- **Kiểm chứng 7 bộ bài giảng qua đủ 3 cổng (`validate.mjs --strict`, `check_logic.mjs`, `qa.py` `28px`/`56px`, tổng `120` checks):**
  - `bai-2-1-v5.html`: `1644.2 KB`, `60` slide, `26` logic checks (`DTSo:on`, `Universal:off`, `KaTeX:on`), `qa_ok: true` (`quiz`, `random-picker`).
  - `bai-2-2-v5.html`: `1388.6 KB`, `34` slide, `35` logic checks, `qa_ok: true`.
  - `bai-2-5-v5.html`: `1990.8 KB`, `39` slide, `19` logic checks, `qa_ok: true`.
  - `kinh-te-vi-mo-v6.html`: `1210.5 KB`, `26` slide, `18` logic checks (`Universal:on`, `KaTeX:on`, `DTSo:off`; đủ `6/6` widget PASS; `26/26` slide `scrollHeight ≤ 720px` tại `28px`, `.dh-stage svg` `294×138`), `qa_ok: true`.
  - `luat-hop-dong-v6.html`: `574.7 KB` (`≤ 600 KB`), `25` slide, `14` logic checks (`Universal:on`, `KaTeX:off`, `DTSo:off`; đủ `5/5` widget PASS; `25/25` slide `scrollHeight ≤ 720px` tại `28px`, `.dh-stage svg` `294×129` / `294×133`), `qa_ok: true`.
  - `demo-physics-en`: `1183.0 KB`, `9` slide, `5` logic checks (`Universal:on`, `KaTeX:on`), `qa_ok: true`.
  - `demo-history-vi`: `443.8 KB` (`≤ 450 KB`), `9` slide, `3` logic checks (core-only), `qa_ok: true`.
- **Kiểm thử sống `exports/gemini-skill/merge.html` trên Chromium (`file://`):** `0` console/page error; với `luat-hop-dong.content.md` hiển thị đúng `KaTeX: cắt gọn | Universal: bật | DTSo: cắt gọn`, xuất tải HTML `580,883 B` chứa `EduMathExpr` và cắt sạch `QuineMcCluskey`/`window.katex`; với đề core-only báo đúng `Universal: cắt gọn`.

---

## [5.3.1] — Tinh chỉnh Giao diện, Bảo mật/Đồng nhất & Ghép nối Theo phần (2026)

### Cải tiến giao diện, nội dung & công cụ

- **Thống nhất tiện ích CSS & nâng cấp Bài 2.1 vượt chuẩn tham chiếu (`N6th4`):**
  - Chuyển các lớp dùng chung (`.card-box`, `.card-accent`, `.table-wrap`, `.mono`, `.svg-diagram`) vào `runtime/css/theme.css` và xóa khai báo trùng lặp khỏi `@@THEME_OVERRIDE@@` của `evals/cases/bai-2-1.content.md` và `evals/cases/demo-history-vi.content.md`.
  - Mở rộng `evals/cases/bai-2-1.content.md` từ `51` lên **60 slide**: tinh gọn Slide 7 (`CĐR1–CĐR4`, ~445 ký tự), tách slide kết thành `TỔNG KẾT BÀI 2.1` + `ÔN TẬP & HƯỚNG DẪN TỰ HỌC`, bổ sung **Bảng tra cứu hệ đếm `0–15`** (`0–7 | 8–15`), **Ma trận quan hệ `4×4`**, nâng cấp **Mã Gray `0–15`** (`n ^ (n >> 1)`), khôi phục đủ **11** `conversion-exercise` + **2** `tt-exercise` + **2** `td-exercise` (**15** bài tập, **tối đa 1 bài/slide**), giữ trọn `60/60` `<aside class="notes">`, `0` hex nội tuyến và `17` chú thích `<!-- replaced-image: ... -->`.
  - Siết gọn câu hỏi & 4 phương án tại Slide 6 (`Kiểm tra nhanh — Câu 1`) của `evals/cases/demo-history-vi.content.md` để vừa khít khung `≤ 720px` ở `28px` (hết tràn dọc 33px) mà vẫn giữ nguyên mốc `26/1/1954` và `"Đánh nhanh, thắng nhanh"` → `"Đánh chắc, tiến chắc"`.
- **Khắc phục Bảo mật & Đồng nhất CLI/Web (`H1–H3`, `M1–M6`):** tăng cường kiểm soát đường dẫn/lọc nội dung, đồng nhất hành vi giữa `scripts/build.mjs`, `scripts/build_web.py` và `merge.html`, đồng thời bổ sung kiểm tra tràn dọc `28px` trong `scripts/qa.py`.
- **Ghép bài giảng dài theo phần (`--parts` & `merge.html` append):** hỗ trợ cờ `--parts` trong pipeline build để nối tuần tự các phần `@@SLIDES@@` cho giáo án dài (`> 25` slide) và chế độ nối thêm slide trực tiếp trong `merge.html`.
- **Chuẩn hóa tài liệu & thang chấm đa môn:** tái cấu trúc `references/slide-patterns.md` (mẫu 1–8 & 12 là mặc định đa môn; mẫu 9–11 nhóm vào mục chuyên ngành DTSo), cập nhật `evals/rubric.md` (`R2–R5`, `U1–U5` + `P1–P10`, Section 3), bổ sung `.env`/`.env.*` vào `.gitignore` và nâng phiên bản lên `5.3.1` (`package.json`, `SKILL.md` ≤ 5 KB).

---

## [5.3.0] — Nền tảng Tách rời Đa môn học (Phase 1 Multi-Subject Decoupling Foundation, 2026)

### Kiến trúc & tính năng mới

- **Tách 3 lớp qua `runtime/packs.json` & `scripts/packs.mjs`:** phân tách rành mạch lõi `core` (`runtime/css/components-core.css`, `quiz`, `random-picker`, `toolbar`, `EduWidgets.i18n`), toán học tùy chọn `katex` và các gói chuyên ngành (`dtso` với `runtime/css/components-dtso.css` + 17 widget Điện tử số).
- **Cắt gọn tự động đồng bộ qua HTML sentinel blocks:** `scripts/build.mjs`, `scripts/build_web.py` và `merge.html` cùng áp dụng tree-shaking (`--pack auto`), cắt bỏ toàn bộ mã KaTeX và pack chuyên ngành không dùng — thu gọn bài giảng phi-STEM xuống **≤ 450 KB** mà vẫn tương thích 100% với các bài Điện tử số & HVHQ.
- **Siêu dữ liệu `@@META@@` & cờ CLI đa môn:** bổ sung marker JSON tùy chọn `@@META@@` (`lang`, `profile`, `packs`, `logo`) cùng các cờ `--profile general|hvhq`, `--pack auto`, `--logo none|hvhq|<path>`, `--lang vi|en`.
- **Chuẩn hóa logo `body.has-deck-logo` & `.deck-logo`:** khái quát hóa `.hvhq-logo` thành `.deck-logo` (giữ tương thích ngược), chỉ dành vùng đệm lề trái `<h2>` khi thực sự có logo góc trái (`body.has-deck-logo`).
- **Bản địa hóa song ngữ & nâng cấp core widgets:** bổ sung `EduWidgets.i18n` tự động nhận `vi`/`en` từ `<html lang>`, thêm `tolerance` cho câu hỏi điền số (`quiz` `type: "fill"`), và thêm chế độ danh sách tùy biến `items[]` + `label` cho `random-picker`.
- **Verifier dạng plugin & kiểm định theo hồ sơ:** tách bộ kiểm chứng mạch số sang `scripts/verifiers/dtso.mjs` để `scripts/check_logic.mjs` nạp động theo pack; mở rộng `scripts/validate.mjs` hỗ trợ `--profile general|hvhq`.
- **Tài liệu đa môn & 2 bài giảng chứng minh phi-DTSo:** làm mới `SKILL.md` (`domain: multi-subject-education`, ≤ 4,9 KB), tạo `references/pedagogy-general.md`, cập nhật `references/authoring-contract.md`, `references/subject-adapter.md`, `README.md`, mở rộng `evals/routing-cases.json` lên 15 ca (thêm 5 ca đa môn Vật lý/Kinh tế/Lịch sử/Luật/Y học) và tạo 2 deck đối chứng mới (`evals/cases/demo-physics-en.content.md`, `evals/cases/demo-history-vi.content.md`).

---

## [5.2.1] — Tăng cường bảo mật, Đồng nhất đóng gói & GitHub Actions CI (2026)

### Các bản vá bảo mật & tăng cường ổn định

- **Bảo mật Runtime (`runtime/vendor/reveal/reveal.js`):** đóng lỗ hổng XSS qua `postMessage` (`setState` → `previewIframe` / `previewImage` / `previewVideo`) theo hướng phòng vệ nhiều lớp (`sanitizePreviewUrl()` + gán thuộc tính DOM thay vì nội suy `innerHTML`), bảo toàn nguyên vẹn Speaker View (`notes.js`); đã build lại cả 3 deck `evals/decks/bai-2-{1,2,5}-v5.html` với bản vá.
- **Tăng cường `scripts/build_web.py`:** áp dụng giới hạn dung lượng đọc XML (bounded XML reads, 5 MB/XML + 200 MB tổng) và phòng vệ XXE kể cả UTF-16/UTF-32; siết chặt `self_check_html` (`<script>`, `<iframe>`, `on*=`, CSS `url(https://...)`); hỗ trợ thuộc tính `src=sub/pic.png` không có dấu ngoặc kép; tự bỏ qua tệp khóa tạm `~$*.pptx`; chuẩn hóa khớp tên tệp ảnh theo UTF-8 NFC, URL-unquote và fallback đuôi ảnh không mơ hồ (`.webp`/`.jpg` ↔ `.jpeg`/`.png`).
- **Đồng nhất `merge.html` (gói ghép offline):** bổ sung sinh alias `slide-NN-img-MM.<ext>` và fallback đuôi ảnh tương đương `build_web.py`, áp dụng giới hạn an toàn chống ZIP bomb (`5000` entry / `25 MB`/entry / `200 MB` tổng trên luồng `DecompressionStream`), và siết chặt cổng kiểm tra `inspectLive()` / chặn `btnPreview` + `btnMergeDownload` khi có lỗi nghiêm trọng.
- **Tài liệu xuất, Schema & Biểu tượng:** sửa `stripCliReferences()` làm sạch tài liệu trong các gói phân phối web, bổ sung `"ff"` vào tài liệu schema `quiz.verify` của `quiz-engine` (đồng bộ `widget-catalog.md`), nâng biểu tượng PNG của ChatGPT Plugin lên chuẩn vuông `256×256` RGBA (`runtime/vendor/logo-hvhq-square.png`).
- **Xuyên nền tảng & CI/CD:** sửa lỗi truyền `options.platform` trong `scripts/run_py.mjs`; công bố kho GitHub (`https://github.com/xuan2261/interactive-slides`) kèm luồng **GitHub Actions CI** (`.github/workflows/ci.yml`: `npm test`, `validate.mjs --strict` + `check_logic.mjs` trên 3 bài eval thật, kiểm tra hợp lệ manifest và gói xuất).

### Kết quả kiểm chứng v5.2.1

- **Bộ kiểm thử (`npm test`):** **56/56 Node tests PASS** + **18/18 Python tests PASS** khi đặt `INTERACTIVE_SLIDES_SAMPLE_DIR` (**17 PASS + 1 skip theo biến môi trường** khi không đặt; tổng **74/74 PASS**).
- **GitHub Actions CI:** chạy xanh trên `ubuntu-latest` (`.github/workflows/ci.yml`, `npm test` + `validate.mjs --strict` + `check_logic.mjs` + kiểm tra manifest/ZIP/SKILL.md).
- **Kiểm chứng 3 bài giảng build lại (`bai-2-1`, `bai-2-2`, `bai-2-5`):** `validate.mjs --outline ... --strict` **0 lỗi / 0 cảnh báo**; `check_logic.mjs` **45/45 PASS**; `qa.py` Chromium offline **124/124 slide PASS** (28px & 56px cuộn dọc thật, `evals/results/bai-2-*-qa.json`).
- **Kiểm chứng Chromium thực tế cho XSS & `merge.html`:** `postMessage` `setState` XSS bị chặn hoàn toàn (`window.__xss === undefined`, Speaker View vẫn đồng bộ); `merge.html` + `Bai_2_5.pptx` khớp **21/21 ảnh** (gồm **4 GIF động Proteus** và fallback `.webp`→`.jpeg`) trong `blob:null` Preview với 0 lỗi.
- **Kiểm chuẩn Skill & Lint:** `quick_validate.py` và `lint_cruft.py --routing` đạt **0 lỗi, 0 cruft** (`high=0 medium=0 low=0`) trên `SKILL.md` gốc (`4.9 KB`), Gemini Web Skill (`4.6 KB`) và ChatGPT Web Plugin Skill (`4.8 KB`).

---

## [5.2.0] — Gói chính thức Gemini Web Skill & ChatGPT Web Plugin (2026)

### Đóng gói đa nền tảng từ một nguồn duy nhất (`export_bundles.mjs`)

- **Gemini Web Skill chính thức (`exports/gemini-skill/`):** xuất thư mục skill chuẩn (`SKILL.md`, `references/`, `scripts/`, `assets/`) và tệp nén `interactive-slides-gemini-skill.zip` cho Gemini Web (`gemini.google.com`, thay Gems từ 17/11/2026), kèm `merge.html` (722 KB, kéo-thả `.pptx`) khi không dùng Python sandbox.
- **ChatGPT Web Plugin chính thức (`exports/chatgpt-plugin/` & `.agents/plugins/marketplace.json`):** xuất gói chuẩn gồm `plugin.json`, `.codex-plugin/plugin.json`, `skills/interactive-slides/`, `agents/openai.yaml`, hướng dẫn `CHATGPT-WEB-INSTALL.md`, tệp nén `interactive-slides-chatgpt-plugin.zip` và manifest marketplace cho ChatGPT Web (`chatgpt.com`, thay Custom GPTs từ 11/12/2026) & Codex CLI.
- **Trình build thuần Python không phụ thuộc (`scripts/build_web.py`):** chạy trực tiếp trên Python stdlib trong Code Interpreter / Web sandbox để ghép `content.html` vào `templates/deck.html` thành 1 tệp HTML5 offline hoàn chỉnh mà không cần Node.js.
- **Gói dự phòng & Tài liệu gốc (`exports/gpts/`, `exports/gems/`, `package.json`, `SKILL.md`, `README.md`):** giữ gói dự phòng GPTs/Gems kèm cảnh báo chuyển đổi; nâng phiên bản lên `5.2.0`, giữ `SKILL.md` ≤ 5 KB và bổ sung bảng **"Cài đặt theo nền tảng (2026)"** trong `README.md`.

### Kết quả kiểm chứng v5.2.0

- **Bộ kiểm thử (`npm test`):** **53/53 Node tests PASS** + **12/12 Python tests PASS** khi đặt biến môi trường `INTERACTIVE_SLIDES_SAMPLE_DIR` (**11 PASS + 1 skip theo biến môi trường** cho `test_optional_real_pptx_env_gated` khi không đặt biến; tổng 65/65 khi chạy đủ, gồm 7 test `build_web.py` và 4 test gói Gemini Skill / ChatGPT Plugin).
- **Kiểm chuẩn Skill & Lint:** `lint_cruft.py --routing` đạt **0 lỗi / 0 cảnh báo** trên cả 3 gói (`SKILL.md` gốc, Gemini Web Skill, ChatGPT Plugin Skill); `quick_validate.py` đạt **0 lỗi / 0 cảnh báo** trên `SKILL.md` gốc và **0 lỗi** kèm 1 thông báo `[script-tests]` dự kiến trên 2 gói ZIP phân phối web gọn nhẹ (không đóng kèm `scripts/tests/`, đã giải trình trong `SKILL.md`).
- **Kiểm chứng thực nghiệm E2E từ tệp `.zip`:** giải nén `interactive-slides-chatgpt-plugin.zip` (~625 KB) và `interactive-slides-gemini-skill.zip` (~552 KB), chạy `scripts/build_web.py` (stdlib thuần) trực tiếp với `Bai_2_5.pptx` (trích 33 media, 41 alias slide, **4 GIF động Proteus**), đầu ra đạt `validate.mjs --strict` (0/0), `check_logic.mjs` PASS và `qa.py` Playwright offline (`ok: true`, 0 lỗi, 0 ảnh vỡ, cuộn 56px thật `scrollTopAfter=100`).

---

## [5.1.0] — Khắc phục P0/P1 sau Swarm Audit (Runtime, QA, Xuyên nền tảng & Định tuyến)

### Các lỗi P0/P1 đã khắc phục

- **Runtime & Widget (`runtime/`):**
  - `boolean-algebra.js`: sửa nhãn định luật bước 6 Ví dụ 1, phân biệt chính xác **Luật cưỡng bức / Null (`1 + X = 1`)** với **Luật đồng nhất (`X · 1 = X`)**.
  - `gate-simulator.js`: thực thi đầy đủ tùy chọn `truth-table.hidden` (`true` mặc định ẩn sau nút bấm / `false` mở sẵn).
  - `karnaugh-map.js`: bổ sung `kmap.indexing` (`"gray"` mặc định | `"binary"`) hỗ trợ tiến trình giảng dạy tính liền kề mã Gray.
  - `theme.css`: bổ sung lớp `.diagram-img` cho ảnh sơ đồ nét đen nền sáng tương thích Sáng/Tối mà không dùng mã màu hex nội tuyến.
  - `runtime/vendor/THIRD_PARTY_LICENSES.txt`: bổ sung đầy đủ giấy phép mã nguồn mở các thư viện nhúng offline.
- **Công cụ, Kiểm chứng & Xuyên nền tảng (`scripts/`, `requirements.txt`):**
  - `scripts/run_py.mjs` & `requirements.txt`: thay thế lời gọi `python3` cứng để chạy xuyên nền tảng Windows/macOS/Linux (tránh stub MS Store `python3` trên Windows).
  - `scripts/extract_source.py`: bảo toàn ảnh động `.gif` (mô phỏng mạch Proteus) thay vì ép thành ảnh tĩnh.
  - `scripts/validate.mjs`: công nhận `<!-- replaced-image: filename (lý do) -->` khi kiểm tra `--outline --strict`, mặc định `quiz.type = "mcq"`, kiểm tra `<aside class="notes">`.
  - `scripts/check_logic.mjs`: mở rộng kiểm chứng `ff` đủ 5 loại Flip-Flop bao gồm `RS-NAND`.
  - `scripts/qa.py`: bổ sung kiểm chứng thực sự `<img>` (`naturalWidth > 0`), hiển thị icon plugin (Menu/Chalkboard/CustomControls), và kiểm tra cuộn dọc + tràn ngang ở cả `28px` và `56px`.
- **Tài liệu, Hợp đồng & Định tuyến (`SKILL.md`, `references/`, `README.md`, `evals/`):**
  - Cập nhật `SKILL.md` v5.1.0 (bổ sung `PowerPoint`, làm rõ ranh giới loại trừ `.pptx` mới / `ak-preview` / `gslides` / Word / marketing, dùng `run_py.mjs`).
  - Xóa toàn bộ inline `background:#fff` vi phạm Rule #9 trong `authoring-contract.md` và `slide-patterns.md` (thay bằng `.diagram-img`), xóa token ma `--institutional-bg`, ghi rõ `data-verify-expr`, `quiz.verify`, `kmap.indexing`, `truth-table.hidden`, `td-exercise` và `replaced-image`.
  - Chuẩn hóa `README.md` (sửa glob test `test_*.mjs`/`npm test`, bỏ thư mục `slides/` không tồn tại, bổ sung hướng dẫn cài đặt Windows/macOS/Linux) và tạo `evals/routing-cases.json` (10 ca đánh giá định tuyến).

### Kết quả kiểm chứng v5.1.0 (Wave 2 QA)

| Bài giảng (v5.1.0) | Slides (Notes) | Quizzes | `validate --outline --strict` | `check_logic` | `qa.py` thật (28px + 56px + B/C/M) | Kích thước |
|---|---:|---:|---|---|---|---|
| Bài 2.1 (`bai-2-1-v5.html`) | 51 (51/51) | 12 | PASS (0/0; ảnh 22/22) | PASS (9/9) | PASS (0 lỗi, 0 tràn, 0 đè logo, cuộn 56px thật) | 1,605 KB |
| Bài 2.2 (`bai-2-2-v5.html`) | 34 (34/34) | 8 | PASS (0/0; ảnh 6/6) | PASS (27/27) | PASS (0 lỗi, 0 tràn, 0 đè logo, cuộn 56px thật) | 1,358 KB |
| Bài 2.5 (`bai-2-5-v5.html`) | 39 (39/39) | 10 | PASS (0/0; ảnh 39/39, **4 GIF động**) | PASS (9/9) | PASS (0 lỗi, 0 tràn, 0 đè logo, cuộn 56px thật) | 1,960 KB |

- **Bộ kiểm thử v5.1.0 (`npm test`):** **49/49 Node tests + 5/5 Python tests PASS** (54/54); `quick_validate.py`, `skill_standard_report.py --details` và `lint_cruft.py --routing` đạt **0 lỗi, 0 cảnh báo**.
- **Gói xuất GPTs / Gems:** `exports/gpts/00-INSTRUCTIONS.txt` = **6.167 / 7.800 ký tự**; `merge.html` giảm từ 2,02 MB xuống **722,5 KB** (-64%, Gzip + kéo-thả `.pptx`/ảnh tự base64 + nút Xem thử `blob:null` hoạt động không lỗi).

---

## [5.0.0] — Tái kiến trúc toàn diện Interactive Slides

> **Ghi chú kiểm toán hậu phát hành:** Đợt kiểm toán Swarm Audit trên v5.0.0 đã phát hiện các lỗi P0/P1 về nhãn luật Null trong `boolean-algebra.js`, inline `background:#fff` trong tài liệu mẫu, tùy chọn `truth-table.hidden` chưa nối dây, hỗ trợ `RS-NAND` trong `check_logic.mjs`, kiểm tra thực tế `qa.py` ở 28px/56px, giữ GIF động Proteus và gọi cứng `python3` trên Windows — toàn bộ đã được khắc phục ở bản **5.1.0**.

### So sánh với nền tảng v4.1 / bản cũ (điểm đánh giá nền: 2.4–2.5 / 5.0)

Phiên bản v4.1 và các deck thế hệ trước gặp các điểm nghẽn chính: đường dẫn plugin rời rạc dễ báo `WARN: JS not found`, còn phụ thuộc KaTeX CDN và ảnh nền bảng đen ngoài khi mất mạng, nhiều cú pháp widget không đồng nhất, `RandomPicker` lặp lại số sau 10 lượt quay, tăng cỡ chữ `A+` dễ làm tràn hoặc che mất bài tập thứ hai, dấu đảo `.over` chạm dòng trên, thiếu cổng kiểm chứng logic tự động (từng lọt sai sót ở phương trình FF-RS, chuyển đổi JK→T, chốt RS-NAND và chân Clear của 74LS191), và tệp hướng dẫn phình to khó nạp ngữ cảnh.

### Kiến trúc & tính năng mới trong v5.0.0

- **Runtime 100% offline hợp nhất (`templates/deck.html`):** nhúng nội tuyến toàn bộ Reveal.js 5.2, Chalkboard (nền bảng đen và cục tẩy bằng SVG data URI), CustomControls, Menu, Notes, KaTeX offline, Font Awesome nội tuyến, logo HVHQ (`.hvhq-logo`), Toolbar và 19 widget đã đăng ký (2 core + 17 Điện tử số).
- **Hợp đồng soạn thảo tối giản:** giảm xuống 3 marker (`@@TITLE@@`, `@@THEME_OVERRIDE@@`, `@@SLIDES@@`) và 1 cú pháp widget duy nhất `<div data-widget="<name>" data-config='{...}'></div>` (giữ lớp tương thích ngược qua `EduWidgets` registry).
- **Hệ sinh thái 6 script tự động & bộ test (`scripts/tests/`):** `extract_source.py`, `build.mjs` (`--generate-catalog`), `validate.mjs --strict`, `check_logic.mjs`, `qa.py` và `export_bundles.mjs`.
- **Mở rộng widget hệ tuần tự:** bổ sung `ff-simulator` (`RS-NOR`, `RS-NAND`, `D`, `JK`, `T`) và `counter-simulator` (`bits`, `modulus`, `direction`, `start`, `end`) cùng kiến trúc mở rộng theo môn (`references/subject-adapter.md`).
- **Cải tiến sư phạm & tài liệu:** `random-picker` không lặp với sĩ số mặc định `23`; `A±` 20–56px mượt không nhãn `"▼ cuộn xuống"`; `quiz-engine` 3 dạng + phím `R`; tách gọn `SKILL.md` (< 5 KB) và **6 tệp** trong `references/` (gồm `widget-catalog.md` tự sinh), đạt `quick_validate.py` và `lint_cruft.py`.

### Kết quả đánh giá thực nghiệm ban đầu trên 3 bài thật (Phase 5 — v5.0.0)

| Bài giảng | Slides | Quizzes | `validate --strict` | `check_logic` | `qa.py` offline (Playwright) | 56px overflow |
|---|---:|---:|---|---|---|---|
| Bài 2.1 — Đại số Logic (`bai-2-1-v5.html`) | 44 (44/44 notes) | 7 | PASS (0 lỗi, 0 cảnh báo) | PASS (9/9) | PASS (0 console/page/404/external) | PASS |
| Bài 2.2 — Biểu diễn & Rút gọn (`bai-2-2-v5.html`) | 33 (33/33 notes) | 8 | PASS (0 lỗi, 0 cảnh báo) | PASS (25/25) | PASS (0 console/page/404/external) | PASS |
| Bài 2.5 — Hệ tuần tự (`bai-2-5-v5.html`) | 39 (39/39 notes) | 10 | PASS (0 lỗi, 0 cảnh báo) | PASS (9/9) | PASS (0 console/page/404/external) | PASS |

**Bộ kiểm thử v5.0.0:** 33/33 Node tests + 4/4 Python extraction tests PASS; `exports/gpts/00-INSTRUCTIONS.txt` đạt 5.388 / 7.800 ký tự; `merge.html` chạy độc lập qua `file://`.

