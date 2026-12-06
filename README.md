# Interactive Slides v5.3.1 — Hệ thống Bài giảng Tương tác HTML5 Offline Đa môn học

[![CI](https://github.com/xuan2261/interactive-slides/actions/workflows/ci.yml/badge.svg)](https://github.com/xuan2261/interactive-slides)
**Phiên bản:** `v5.3.1` · **Mã nguồn:** [github.com/xuan2261/interactive-slides](https://github.com/xuan2261/interactive-slides)

Bộ kỹ năng và chuỗi công cụ chuyển đổi giáo án (PowerPoint/PPTX, PDF, Markdown) cho **mọi môn học** (STEM: Vật lý, Toán, Hóa học, Tin học, Điện tử số; Khoa học Xã hội & Ứng dụng: Kinh tế, Luật, Lịch sử, Y học, Ngoại ngữ, Quân sự) thành **1 tệp HTML5 Reveal.js chạy ngoại tuyến hoàn toàn** — tích hợp giao diện song ngữ `vi`/`en`, bảng đen Chalkboard, Menu mục lục, Toolbar 20–56px, widget `quiz` (`mcq`/`tf`/`fill` + sai số số học `tolerance`), `random-picker` (sĩ số `max` hoặc danh sách nhóm `items[]`), và cơ chế **tự động cắt gọn (auto tree-shaking)** qua `--pack auto` giúp bài giảng phi-STEM gọn nhẹ **≤ 450 KB**, đồng thời tương thích 100% với **Điện tử số** (17 widget `dtso` + kiểm chứng logic) và chuẩn **Học viện Hải quân (`--profile hvhq`)**.

## Điểm mới nổi bật (`v5.3.1` trên nền `v5.3.0`)

- **Kiến trúc 3 lớp tách rời (`runtime/packs.json` & `scripts/packs.mjs`):** tách riêng lõi `core` (`components-core.css` + `quiz`/`random-picker`/`EduWidgets.i18n`), toán học `katex` và các gói chuyên ngành (`dtso` + `components-dtso.css` + `scripts/verifiers/dtso.mjs`), tự cắt gọn `--pack auto`.
- **Nâng cấp giao diện & Bài 2.1 vượt chuẩn tham chiếu (`v5.3.1`):** đưa `.card-box`, `.card-accent`, `.table-wrap`, `.mono`, `.svg-diagram` vào `runtime/css/theme.css`; mở rộng `bai-2-1.content.md` lên **60 slide** (bảng tra cứu `0–15`, ma trận `4×4`, Gray `0–15`, đủ **11** `conversion-exercise` + **2** `tt-exercise` + **2** `td-exercise`, `1` bài tập/slide, `60/60` notes); siết gọn S06 của `demo-history-vi.content.md` vừa khung `28px`.
- **Bảo mật, đồng nhất CLI/Web (`H1–H3`, `M1–M6`) & ghép theo phần (`--parts` / `merge.html`):** hỗ trợ `--parts` cho bài giảng dài (> 25 slide) và chế độ nối thêm slide trong `merge.html`; tăng cường an toàn/đồng nhất giữa `build.mjs`, `build_web.py`, `merge.html` và kiểm tra tràn dọc `28px` trong `qa.py`.
- **Cấu hình linh hoạt & chuẩn đánh giá đa môn:** hỗ trợ `@@META@@`, `--profile general|hvhq`, `--pack auto`, `--logo none|hvhq|<path>`, `--lang vi|en`, mẫu slide đa môn (`references/slide-patterns.md`) và thang chấm `evals/rubric.md` (`U1–U5` + `P1–P10`).

## Cài đặt theo nền tảng (2026)

| Nền tảng | Gói sử dụng & Cách cài đặt |
|---|---|
| **Claude Code / Gemini CLI / Codex CLI** | Clone kho nguồn `git clone https://github.com/xuan2261/interactive-slides.git` (dùng trực tiếp thư mục gốc chuẩn Agent Skills `SKILL.md` + `references/` + `scripts/`).<br>• **Gemini CLI:** `gemini skills install https://github.com/xuan2261/interactive-slides` (hoặc trỏ tới `exports/gemini-skill/interactive-slides`).<br>• **Codex CLI:** `codex plugin marketplace add xuan2261/interactive-slides` (tự đọc `.agents/plugins/marketplace.json`). |
| **Gemini Web** (`gemini.google.com` — Skills thay Gems từ 17/11/2026) | Tải lên `exports/gemini-skill/interactive-slides-gemini-skill.zip` (hoặc thư mục `exports/gemini-skill/interactive-slides/`) trong mục **Skills**; mở `merge.html` (hỗ trợ kéo-thả `.pptx`, nối thêm phần slide cho deck dài, tự cắt gọn pack theo `@@META@@`) nếu không dùng Python sandbox. |
| **ChatGPT Web** (`chatgpt.com` — Plugins & Skills thay Custom GPTs từ 11/12/2026) | • **Workspace / Admin:** vào **Admin → Plugins → Import from GitHub** với URL `https://github.com/xuan2261/interactive-slides`.<br>• **Cài thủ công / `@plugin-creator`:** dùng `exports/chatgpt-plugin/interactive-slides-chatgpt-plugin.zip` (chuẩn `plugin.json` + `skills/interactive-slides/` + `agents/openai.yaml` + `scripts/build_web.py` cho Code Interpreter) theo `exports/chatgpt-plugin/CHATGPT-WEB-INSTALL.md`. |
| **Dự phòng** (Custom GPTs / Gemini Gems cũ & ChatGPT Projects) | Dùng `exports/gpts/` và `exports/gems/` (đã gắn cảnh báo chuyển đổi sang Skills/Plugins). |

## Cài đặt môi trường CLI (Windows, macOS & Linux)

- **Yêu cầu:** Node.js ≥ 18 và Python ≥ 3.10.
- **Tải mã nguồn, cài phụ thuộc Python & trình duyệt QA (chạy giống nhau trên Windows / macOS / Linux):**

```bash
git clone https://github.com/xuan2261/interactive-slides.git
cd interactive-slides
pip install -r requirements.txt
playwright install chromium
npm test
```

> **Lưu ý xuyên nền tảng:** mọi script Python trong quy trình đều được gọi qua bộ bao `node scripts/run_py.mjs ...` để tự dò trình thông dịch hợp lệ (`py -3`, `python`, hoặc `python3`), tránh lỗi stub `python3` của Microsoft Store trên Windows.

## Khởi chạy nhanh (Quick Start)

```bash
# 1. Trích xuất văn bản, dàn ý và hình ảnh (giữ nguyên ảnh động GIF)
node scripts/run_py.mjs scripts/extract_source.py --input lecture.pptx --out-dir work/lecture

# 2a. Build bài giảng đa môn (VD: Vật lý tiếng Anh / Lịch sử — tự cắt gọn pack & KaTeX):
node scripts/build.mjs --content evals/cases/demo-history-vi.content.md --profile general --pack auto --logo none --lang vi --out dist/lich-su-dbp.html
node scripts/validate.mjs dist/lich-su-dbp.html --profile general --strict

# 2b. Build bài giảng Điện tử số chuẩn HVHQ (hỗ trợ ghép --parts nếu chia nhiều phần):
node scripts/build.mjs --content work/bai-2-1/content.md --assets-dir work/bai-2-1/assets --profile hvhq --pack auto --out dist/bai-2-1.html
node scripts/validate.mjs dist/bai-2-1.html --profile hvhq --outline work/bai-2-1/outline.json --strict

# 3. Kiểm chứng logic chuyên môn (tự nạp verifier theo pack, ví dụ dtso)
node scripts/check_logic.mjs dist/bai-2-1.html

# 4. Kiểm thử trình duyệt Playwright ở chế độ chặn mạng ngoài (28px & 56px)
node scripts/run_py.mjs scripts/qa.py dist/bai-2-1.html --screenshots-dir work/bai-2-1/screenshots
```

Mở trực tiếp tệp `.html` đầu ra bằng bất kỳ trình duyệt hiện đại nào — không cần web server hay Internet.

## Sơ đồ thư mục

```text
interactive-slides/
├── SKILL.md                             # Điểm vào kỹ năng đa môn (≤ 5 KB, nạp tài liệu 1 cấp)
├── README.md                            # Giới thiệu v5.3.1, cài đặt 4 nền tảng, lệnh CLI và xuất gói
├── package.json                         # Tập lệnh npm (build, validate, check-logic, catalog, export, test)
├── requirements.txt                     # Danh sách gói Python cố định (python-pptx, Pillow, playwright)
├── .github/
│   └── workflows/ci.yml                 # GitHub Actions CI (npm test, validate --strict, check_logic, exports)
├── .agents/
│   └── plugins/marketplace.json         # Manifest đăng ký ChatGPT Web Plugin / Codex marketplace
├── references/                          # 7 tài liệu quy chuẩn (nạp có điều kiện từ SKILL.md)
│   ├── authoring-contract.md            # Marker (@@META@@), quiz/tolerance, random-picker items[], i18n, .deck-logo
│   ├── widget-catalog.md                # Danh mục widget core + chuyên ngành (tự sinh qua --generate-catalog)
│   ├── slide-patterns.md                # 12 mẫu <section> chuẩn (1–8 & 12 đa môn; 9–11 Điện tử số)
│   ├── pedagogy-general.md              # Chuẩn sư phạm giảng đường đa môn 5 chặng (mặc định)
│   ├── pedagogy-hvhq.md                 # Chuẩn sư phạm 8 chặng Học viện Hải quân (nạp khi --profile hvhq)
│   ├── terminology-vi.md                # Thuật ngữ Điện tử số & CĐR1–4 (chỉ nạp cho Điện tử số)
│   └── subject-adapter.md               # Hướng dẫn tạo Subject Pack mới (packs.json, CSS pack, verifiers/)
├── runtime/                             # Manifest packs.json, theme.css, components-core.css, pack CSS/JS & vendor
│   ├── packs.json                       # Khai báo 3 lớp: core, katex, dtso (và các pack môn học mở rộng)
│   └── vendor/THIRD_PARTY_LICENSES.txt  # Thông tin giấy phép mã nguồn mở các thư viện nhúng offline
├── templates/                           # Khung deck.html có khối sentinel cho auto tree-shaking
├── scripts/                             # Công cụ tự động hóa, packs.mjs, verifiers/ và bộ test scripts/tests/
│   ├── packs.mjs                        # Đọc runtime/packs.json, tự dò pack & cắt gọn sentinel blocks
│   ├── verifiers/dtso.mjs               # Verifier chuyên ngành Điện tử số dạng plugin cho check_logic.mjs
│   ├── run_py.mjs                       # Trình gọi Python xuyên nền tảng (Windows/macOS/Linux)
│   └── build_web.py                     # Trình build Python thuần (zero-dep) cho Code Interpreter / Web sandbox
├── examples/                            # Bài giảng mẫu golden-2-1.html
├── evals/                               # rubric.md, CHANGELOG.md, routing-cases.json, cases/ (DTSo + Physics + History)
└── exports/                             # Gói xuất đồng bộ cho 4 nền tảng AI
    ├── gemini-skill/                    # Gói Gemini Web Skill chính thức + interactive-slides-gemini-skill.zip
    ├── chatgpt-plugin/                  # Gói ChatGPT Web Plugin chính thức + ZIP + CHATGPT-WEB-INSTALL.md
    ├── gpts/                            # Gói dự phòng cho Custom GPTs cũ & ChatGPT Projects
    └── gems/                            # Gói dự phòng cho Gemini Gems cũ
```

## Bảng lệnh CLI

| Script | Mục đích | Cách gọi tiêu biểu |
|---|---|---|
| `scripts/run_py.mjs` | Gọi Python xuyên nền tảng (tránh stub Win) | `node scripts/run_py.mjs <script.py> [args...]` |
| `scripts/extract_source.py` | Tách chữ, dàn ý, ảnh & GIF động | `node scripts/run_py.mjs scripts/extract_source.py --input file.pptx --out-dir work` |
| `scripts/build.mjs` | Build HTML offline, ghép `--parts`, tree-shake hoặc sinh catalog | `node scripts/build.mjs --content c.md [--parts p2.md] --profile general --pack auto --out deck.html` |
| `scripts/build_web.py` | Build HTML offline không cần Node.js (hỗ trợ `--parts`) | `python3 scripts/build_web.py --content c.md [--parts p2.md] --pptx lecture.pptx --out deck.html --strict` |
| `scripts/validate.mjs` | Kiểm tra hợp đồng, 0 URL ngoài, notes, profile, dàn ý | `node scripts/validate.mjs deck.html --profile general\|hvhq [--outline outline.json] --strict` |
| `scripts/check_logic.mjs` | Tự kiểm chứng logic theo pack (verifier `scripts/verifiers/`) | `node scripts/check_logic.mjs deck.html` |
| `scripts/qa.py` | QA trình duyệt ngoại tuyến (28px & 56px) | `node scripts/run_py.mjs scripts/qa.py deck.html --screenshots-dir shots` |
| `scripts/export_bundles.mjs` | Đóng gói Gemini Skill, ChatGPT Plugin & GPTs/Gems | `node scripts/export_bundles.mjs` |

## Kiểm thử & CI

Hệ thống tách 2 lớp kiểm thử để vừa chạy nhanh trên CI vừa đảm bảo chất lượng trình chiếu thực tế:

- **Lớp nhanh (unit & contract — giống `.github/workflows/ci.yml`, không cần trình duyệt Playwright):**
  ```bash
  npm test
  # Chạy thêm test trích xuất .pptx thực (nếu có thư mục giáo án mẫu cục bộ):
  INTERACTIVE_SLIDES_SAMPLE_DIR=/path/to/CDSo_Slides npm test
  # Hoặc chạy riêng từng phần:
  node --test scripts/tests/test_*.mjs
  node scripts/run_py.mjs -m unittest discover -s scripts/tests
  ```
- **Lớp E2E trình duyệt (có mục tiêu trên từng deck vừa build):** chạy `node scripts/run_py.mjs scripts/qa.py <deck.html>` sau khi thay đổi CSS/widget hoặc trước khi bàn giao bài giảng mới.

## Tái đóng gói đồng bộ đa nền tảng

Sau khi sửa runtime, `runtime/packs.json`, widget hoặc tài liệu trong `references/`, chạy `npm run catalog && npm run export` (tức `build.mjs --generate-catalog` và `export_bundles.mjs`) để sinh đồng bộ toàn bộ gói phân phối từ một nguồn duy nhất (`SKILL.md`, `references/`, `templates/deck.html`, `scripts/build_web.py`):

- **Gemini Web Skill:** `exports/gemini-skill/interactive-slides/` và `exports/gemini-skill/interactive-slides-gemini-skill.zip`.
- **ChatGPT Web Plugin:** `exports/chatgpt-plugin/` (gồm `plugin.json`, `.codex-plugin/plugin.json`, `skills/interactive-slides/`, `agents/openai.yaml`, `CHATGPT-WEB-INSTALL.md`), tệp nén `exports/chatgpt-plugin/interactive-slides-chatgpt-plugin.zip` và `.agents/plugins/marketplace.json`.
- **Gói dự phòng:** `exports/gpts/` và `exports/gems/` (kèm `merge.html` và cảnh báo chuyển đổi).

## Mở rộng & Đánh giá

- Thêm Subject Pack mới (Vật lý, Kinh tế, Luật, Giải tích, Tin học): xem [references/subject-adapter.md](references/subject-adapter.md).
- Chuẩn sư phạm đa môn & chuẩn HVHQ: xem [references/pedagogy-general.md](references/pedagogy-general.md) và [references/pedagogy-hvhq.md](references/pedagogy-hvhq.md).
- Thang chấm 7 tiêu chí (R1–R7), bộ ca đánh giá định tuyến đa môn và lịch sử phiên bản: xem [evals/rubric.md](evals/rubric.md), [evals/routing-cases.json](evals/routing-cases.json) và [evals/CHANGELOG.md](evals/CHANGELOG.md).
