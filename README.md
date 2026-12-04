# Interactive Slides v5.1 — Hệ thống Bài giảng Tương tác HTML5 Offline

Bộ kỹ năng và chuỗi công cụ chuyển đổi giáo án (PowerPoint/PPTX, PDF, Markdown) thành **1 tệp HTML5 Reveal.js chạy ngoại tuyến hoàn toàn** cho môn **Điện tử số** và các học phần học viện — tích hợp sẵn 19 widget tương tác (2 core + 17 mô phỏng mạch số), KaTeX offline, bảng đen Chalkboard, Menu mục lục và bộ kiểm chứng chất lượng 3 cổng.

## Cài đặt môi trường (Windows, macOS & Linux)

- **Yêu cầu:** Node.js ≥ 18 và Python ≥ 3.10.
- **Cài đặt phụ thuộc Python & trình duyệt QA (chạy giống nhau trên Windows / macOS / Linux):**

```bash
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
node scripts/build.mjs --content work/bai-2-1/content.html --out dist/bai-2-1.html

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
├── README.md                            # Hướng dẫn cài đặt xuyên nền tảng, lệnh CLI và xuất gói
├── package.json                         # Tập lệnh npm (build, validate, check-logic, catalog, export, test)
├── requirements.txt                     # Danh sách gói Python cố định (python-pptx, Pillow, playwright...)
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
├── scripts/                             # 7 công cụ tự động hóa và bộ test scripts/tests/
│   └── run_py.mjs                       # Trình gọi Python xuyên nền tảng (Windows/macOS/Linux)
├── examples/                            # Bài giảng mẫu golden-2-1.html
├── evals/                               # rubric.md, CHANGELOG.md, routing-cases.json, cases/, decks/, results/
└── exports/                             # Gói xuất sẵn cho Custom GPTs (gpts/) và Gemini Gems (gems/)
```

## Bảng lệnh CLI

| Script | Mục đích | Cách gọi tiêu biểu |
|---|---|---|
| `scripts/run_py.mjs` | Gọi Python xuyên nền tảng (tránh stub Win) | `node scripts/run_py.mjs <script.py> [args...]` |
| `scripts/extract_source.py` | Tách chữ, dàn ý, ảnh & GIF động Proteus | `node scripts/run_py.mjs scripts/extract_source.py --input file.pptx --out-dir work` |
| `scripts/build.mjs` | Build HTML offline hoặc tái sinh catalog | `node scripts/build.mjs --content c.html --out deck.html` / `--generate-catalog` |
| `scripts/validate.mjs` | Kiểm tra hợp đồng, 0 URL ngoài, notes, dàn ý | `node scripts/validate.mjs deck.html --outline outline.json --strict` |
| `scripts/check_logic.mjs` | Tự kiểm chứng logic mạch số, 5 FF và quiz | `node scripts/check_logic.mjs deck.html` |
| `scripts/qa.py` | QA trình duyệt ngoại tuyến (28px & 56px) | `node scripts/run_py.mjs scripts/qa.py deck.html --screenshots-dir shots` |
| `scripts/export_bundles.mjs` | Đóng gói tri thức cho GPTs và Gems | `node scripts/export_bundles.mjs` |

Chạy toàn bộ kiểm thử tự động (Node + Python):

```bash
npm test
# Hoặc chạy riêng từng phần:
node --test scripts/tests/test_*.mjs
node scripts/run_py.mjs -m unittest discover -s scripts/tests
```

## Xuất gói cho các nền tảng AI (Claude Code / GPTs / Gems)

1. **Claude Code / AgentKit:** dùng trực tiếp thư mục `interactive-slides/` làm thư mục skill chuẩn (`SKILL.md` + `references/` + `scripts/`).
2. **ChatGPT Custom GPTs & Google Gemini Gems:** chạy `node scripts/export_bundles.mjs` để tạo các tệp tri thức hợp nhất đặt tại `exports/gpts/` và `exports/gems/` (đồng bộ trực tiếp từ `SKILL.md` và `references/`, tránh lệch phiên bản).

## Mở rộng & Đánh giá

- Thêm widget cho môn học mới (Vật lý, Giải tích, Tin học): xem [references/subject-adapter.md](references/subject-adapter.md).
- Thang chấm 7 tiêu chí (R1–R7), bộ ca đánh giá định tuyến và lịch sử kiểm chứng: xem [evals/rubric.md](evals/rubric.md), [evals/routing-cases.json](evals/routing-cases.json) và [evals/CHANGELOG.md](evals/CHANGELOG.md).
