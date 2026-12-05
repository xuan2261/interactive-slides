# Interactive Slides v5.2.1 — Hệ thống Bài giảng Tương tác HTML5 Offline

[![CI](https://github.com/xuan2261/interactive-slides/actions/workflows/ci.yml/badge.svg)](https://github.com/xuan2261/interactive-slides/actions/workflows/ci.yml)
**Phiên bản:** `v5.2.1` · **Mã nguồn:** [github.com/xuan2261/interactive-slides](https://github.com/xuan2261/interactive-slides)

Bộ kỹ năng và chuỗi công cụ chuyển đổi giáo án (PowerPoint/PPTX, PDF, Markdown) thành **1 tệp HTML5 Reveal.js chạy ngoại tuyến hoàn toàn** cho môn **Điện tử số** và các học phần học viện — tích hợp sẵn 19 widget tương tác (2 core + 17 mô phỏng mạch số), KaTeX offline, bảng đen Chalkboard, Menu mục lục và bộ kiểm chứng chất lượng 3 cổng.

## Cài đặt theo nền tảng (2026)

| Nền tảng | Gói sử dụng & Cách cài đặt |
|---|---|
| **Claude Code / Gemini CLI / Codex CLI** | Clone kho nguồn `git clone https://github.com/xuan2261/interactive-slides.git` (dùng trực tiếp thư mục gốc chuẩn Agent Skills `SKILL.md` + `references/` + `scripts/`).<br>• **Gemini CLI:** `gemini skills install https://github.com/xuan2261/interactive-slides` (hoặc trỏ tới `exports/gemini-skill/interactive-slides`).<br>• **Codex CLI:** `codex plugin marketplace add xuan2261/interactive-slides` (tự đọc `.agents/plugins/marketplace.json`). |
| **Gemini Web** (`gemini.google.com` — Skills thay Gems từ 17/11/2026) | Tải lên `exports/gemini-skill/interactive-slides-gemini-skill.zip` (hoặc thư mục `exports/gemini-skill/interactive-slides/`) trong mục **Skills**; mở `merge.html` (hỗ trợ kéo-thả `.pptx`, khớp cả tên tệp gốc & alias `slide-NN-img-MM`) nếu không dùng Python sandbox. |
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
# 1. Trích xuất văn bản, dàn ý và hình ảnh (giữ nguyên GIF động Proteus)
node scripts/run_py.mjs scripts/extract_source.py --input Bai_2_1.pptx --out-dir work/bai-2-1

# 2. Soạn tệp nội dung work/bai-2-1/content.html theo @@TITLE@@ / @@SLIDES@@
#    rồi đóng gói thành 1 tệp HTML5 offline tự chứa:
node scripts/build.mjs --content work/bai-2-1/content.html --assets-dir work/bai-2-1/assets --out dist/bai-2-1.html

# 3. Kiểm chứng cấu trúc, hợp đồng offline, notes và độ bao phủ dàn ý/ảnh
node scripts/validate.mjs dist/bai-2-1.html --outline work/bai-2-1/outline.json --strict

# 4. Kiểm chứng toán học (bảng chân lý, Boolean, K-map, hệ đếm, 5 loại FF, quiz)
node scripts/check_logic.mjs dist/bai-2-1.html

# 5. Kiểm thử trình duyệt Playwright ở chế độ chặn mạng ngoài (28px & 56px)
node scripts/run_py.mjs scripts/qa.py dist/bai-2-1.html --screenshots-dir work/bai-2-1/screenshots
```

Mở trực tiếp `dist/bai-2-1.html` bằng bất kỳ trình duyệt hiện đại nào — không cần web server hay Internet.

## Sơ đồ thư mục

```text
interactive-slides/
├── SKILL.md                             # Điểm vào kỹ năng (≤ 5 KB, nạp tài liệu theo tình huống)
├── README.md                            # Bảng cài đặt 4 nền tảng (2026), lệnh CLI và xuất gói
├── package.json                         # Tập lệnh npm (build, validate, check-logic, catalog, export, test)
├── requirements.txt                     # Danh sách gói Python cố định (python-pptx, Pillow, playwright)
├── .github/
│   └── workflows/ci.yml                 # GitHub Actions CI (npm test, validate --strict, check_logic, exports)
├── .agents/
│   └── plugins/marketplace.json         # Manifest đăng ký ChatGPT Web Plugin / Codex marketplace
├── references/                          # 6 tài liệu quy chuẩn (nạp 1 cấp từ SKILL.md)
│   ├── authoring-contract.md            # Marker, data-widget, quiz.verify, data-verify-expr, .diagram-img
│   ├── widget-catalog.md                # Danh mục 19 widget (tự sinh qua build.mjs --generate-catalog)
│   ├── slide-patterns.md                # 12 mẫu <section> chuẩn sẵn dùng (kèm td-exercise)
│   ├── pedagogy-hvhq.md                 # Chuẩn sư phạm giảng đường Học viện Hải quân
│   ├── terminology-vi.md                # Thuật ngữ Điện tử số, CĐR1–4 và lỗi kiến thức cần tránh
│   └── subject-adapter.md               # Hướng dẫn mở rộng widget cho môn học khác
├── runtime/                             # CSS chủ đề (.diagram-img), 6 mô-đun lõi, 17 widget DTSo & vendor
│   └── vendor/THIRD_PARTY_LICENSES.txt  # Thông tin giấy phép mã nguồn mở các thư viện nhúng offline
├── templates/                           # Khung deck.html tích hợp sẵn toàn bộ runtime
├── scripts/                             # 8 công cụ tự động hóa và bộ test scripts/tests/
│   ├── run_py.mjs                       # Trình gọi Python xuyên nền tảng (Windows/macOS/Linux)
│   └── build_web.py                     # Trình build Python thuần (zero-dep) cho Code Interpreter / Web sandbox
├── examples/                            # Bài giảng mẫu golden-2-1.html
├── evals/                               # rubric.md, CHANGELOG.md, routing-cases.json, cases/, decks/, results/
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
| `scripts/extract_source.py` | Tách chữ, dàn ý, ảnh & GIF động Proteus | `node scripts/run_py.mjs scripts/extract_source.py --input file.pptx --out-dir work` |
| `scripts/build.mjs` | Build HTML offline hoặc tái sinh catalog | `node scripts/build.mjs --content c.html --assets-dir work/assets --out deck.html` / `--generate-catalog` |
| `scripts/build_web.py` | Build HTML offline không cần Node.js (sandbox) | `python3 scripts/build_web.py --content c.html --pptx Bai_2_1.pptx --out deck.html --strict` |
| `scripts/validate.mjs` | Kiểm tra hợp đồng, 0 URL ngoài, notes, dàn ý | `node scripts/validate.mjs deck.html --outline outline.json --strict` |
| `scripts/check_logic.mjs` | Tự kiểm chứng logic mạch số, 5 FF và quiz | `node scripts/check_logic.mjs deck.html` |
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

Sau khi sửa runtime, widget hoặc tài liệu trong `references/`, chạy `npm run catalog && npm run export` (tức `build.mjs --generate-catalog` và `export_bundles.mjs`) để sinh đồng bộ toàn bộ gói phân phối từ một nguồn duy nhất (`SKILL.md`, `references/`, `templates/deck.html`, `scripts/build_web.py`):

- **Gemini Web Skill:** `exports/gemini-skill/interactive-slides/` và `exports/gemini-skill/interactive-slides-gemini-skill.zip`.
- **ChatGPT Web Plugin:** `exports/chatgpt-plugin/` (gồm `plugin.json`, `.codex-plugin/plugin.json`, `skills/interactive-slides/`, `agents/openai.yaml`, `CHATGPT-WEB-INSTALL.md`), tệp nén `exports/chatgpt-plugin/interactive-slides-chatgpt-plugin.zip` và `.agents/plugins/marketplace.json`.
- **Gói dự phòng:** `exports/gpts/` và `exports/gems/` (kèm `merge.html` và cảnh báo chuyển đổi).

## Mở rộng & Đánh giá

- Thêm widget cho môn học mới (Vật lý, Giải tích, Tin học): xem [references/subject-adapter.md](references/subject-adapter.md).
- Thang chấm 7 tiêu chí (R1–R7), bộ ca đánh giá định tuyến và lịch sử kiểm chứng: xem [evals/rubric.md](evals/rubric.md), [evals/routing-cases.json](evals/routing-cases.json) và [evals/CHANGELOG.md](evals/CHANGELOG.md).
