# Interactive Slides v5 — Hệ thống Bài giảng Tương tác HTML5 Offline

Bộ kỹ năng và chuỗi công cụ chuyển đổi giáo án (PPTX, PDF, Markdown) thành **1 tệp HTML5 Reveal.js chạy ngoại tuyến hoàn toàn** cho môn **Điện tử số** và các học phần học viện — tích hợp sẵn 19 widget tương tác (2 core + 17 mô phỏng mạch số), KaTeX offline, bảng đen Chalkboard, Menu mục lục và bộ kiểm chứng chất lượng 3 cổng.

## Yêu cầu môi trường

- **Hệ điều hành:** Linux, macOS, Windows.
- **Node.js:** phiên bản ≥ 18.
- **Python:** phiên bản ≥ 3.10 cùng các gói `python-pptx`, `Pillow`, `playwright` (cài trình duyệt Chromium qua `playwright install chromium` cho bước QA ảnh).

## Khởi chạy nhanh (Quick Start)

```bash
# 1. Trích xuất văn bản và hình ảnh từ giáo án nguồn (PPTX / PDF / Markdown)
python3 scripts/extract_source.py --input Bai_2_1.pptx --out-dir work/bai-2-1

# 2. Sinh tệp nội dung slides/bai-2-1.content.html theo @@TITLE@@ / @@SLIDES@@
#    rồi đóng gói thành 1 tệp HTML5 offline tự chứa:
node scripts/build.mjs --content slides/bai-2-1.content.html --out dist/bai-2-1.html

# 3. Kiểm chứng cấu trúc, hợp đồng offline và độ bao phủ dàn ý
node scripts/validate.mjs dist/bai-2-1.html --outline work/bai-2-1/outline.json --strict

# 4. Kiểm chứng toán học (bảng chân lý, Boolean, K-map, hệ đếm, đáp án quiz)
node scripts/check_logic.mjs dist/bai-2-1.html

# 5. Kiểm thử trình duyệt Playwright ở chế độ chặn mạng ngoài (28px & 56px)
python3 scripts/qa.py dist/bai-2-1.html --screenshots-dir work/bai-2-1/screenshots
```

Mở trực tiếp `dist/bai-2-1.html` bằng bất kỳ trình duyệt hiện đại nào — không cần web server hay Internet.

## Sơ đồ thư mục

```text
interactive-slides/
├── SKILL.md                    # Điểm vào kỹ năng (≤ 5 KB, nạp tài liệu theo tình huống)
├── README.md                   # Hướng dẫn cài đặt, lệnh CLI và quy trình xuất gói
├── references/                 # Tài liệu quy chuẩn (nạp 1 cấp từ SKILL.md)
│   ├── authoring-contract.md   # Marker @@TITLE@@/@@SLIDES@@, data-widget, KaTeX, CSS token
│   ├── widget-catalog.md       # Danh mục 19 widget (tự sinh qua build.mjs --generate-catalog)
│   ├── slide-patterns.md       # 12 mẫu <section> chuẩn sẵn dùng
│   ├── pedagogy-hvhq.md        # Chuẩn sư phạm giảng đường Học viện Hải quân
│   ├── terminology-vi.md       # Thuật ngữ Điện tử số, CĐR1–4 và lỗi kiến thức cần tránh
│   └── subject-adapter.md      # Hướng dẫn mở rộng widget cho môn học khác
├── runtime/                    # CSS chủ đề, 6 mô-đun lõi, 17 widget DTSo và vendor offline
├── templates/                  # Khung deck.html tích hợp sẵn toàn bộ runtime
├── scripts/                    # 6 công cụ tự động hóa và thư mục scripts/tests/
├── slides/ & examples/         # Tệp nội dung bài giảng nguồn và ví dụ mẫu
├── evals/                      # Thang chấm rubric.md, CHANGELOG.md, test cases & kết quả
└── exports/                    # Gói xuất sẵn cho Custom GPTs (gpts/) và Gemini Gems (gems/)
```

## Bảng lệnh CLI

| Script | Mục đích | Cách gọi tiêu biểu |
|---|---|---|
| `scripts/extract_source.py` | Tách chữ, dàn ý và ảnh từ PPTX/PDF/MD | `python3 scripts/extract_source.py --input file.pptx --out-dir work` |
| `scripts/build.mjs` | Build HTML offline hoặc tái sinh catalog | `node scripts/build.mjs --content c.html --out deck.html` / `--generate-catalog` |
| `scripts/validate.mjs` | Kiểm tra hợp đồng, 0 URL ngoài, JSON | `node scripts/validate.mjs deck.html --outline outline.json --strict` |
| `scripts/check_logic.mjs` | Tự kiểm chứng logic mạch số và đáp án | `node scripts/check_logic.mjs deck.html` |
| `scripts/qa.py` | QA trình duyệt ngoại tuyến & chụp ảnh | `python3 scripts/qa.py deck.html --screenshots-dir shots` |
| `scripts/export_bundles.mjs` | Đóng gói tri thức cho GPTs và Gems | `node scripts/export_bundles.mjs` |

Chạy bộ kiểm thử tự động trong `scripts/tests/`:

```bash
node --test scripts/tests/*.test.mjs
python3 -m pytest scripts/tests
```

## Xuất gói cho các nền tảng AI (Claude Code / GPTs / Gems)

1. **Claude Code / AgentKit:** dùng trực tiếp thư mục `interactive-slides/` làm thư mục skill chuẩn (`SKILL.md` + `references/` + `scripts/`).
2. **ChatGPT Custom GPTs & Google Gemini Gems:** chạy `node scripts/export_bundles.mjs` để tạo các tệp tri thức hợp nhất đặt tại `exports/gpts/` và `exports/gems/` (đồng bộ trực tiếp từ `SKILL.md` và `references/`, tránh lệch phiên bản).

## Mở rộng & Đánh giá

- Thêm widget cho môn học mới (Vật lý, Giải tích, Tin học): xem [references/subject-adapter.md](references/subject-adapter.md).
- Thang chấm 7 tiêu chí (R1–R7), phiếu kiểm nghiệm giảng viên và ngưỡng QA: xem [evals/rubric.md](evals/rubric.md) và [evals/CHANGELOG.md](evals/CHANGELOG.md).
