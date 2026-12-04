# Nhật ký phiên bản (CHANGELOG)

## [5.0.0] — Tái kiến trúc toàn diện Interactive Slides

### So sánh với nền tảng v4.1 / bản cũ (điểm đánh giá nền: 2.4–2.5 / 5.0)

Phiên bản v4.1 và các deck thế hệ trước gặp các điểm nghẽn chính: đường dẫn plugin rời rạc dễ báo `WARN: JS not found`, còn phụ thuộc KaTeX CDN và ảnh nền bảng đen ngoài khi mất mạng, nhiều cú pháp widget không đồng nhất, `RandomPicker` lặp lại số sau 10 lượt quay, tăng cỡ chữ `A+` dễ làm tràn hoặc che mất bài tập thứ hai, dấu đảo `.over` chạm dòng trên, thiếu cổng kiểm chứng logic tự động (từng lọt sai sót ở phương trình FF-RS, chuyển đổi JK→T, chốt RS-NAND và chân Clear của 74LS191), và tệp hướng dẫn phình to khó nạp ngữ cảnh.

### Kiến trúc & tính năng mới trong v5.0.0

- **Runtime 100% offline hợp nhất (`templates/deck.html`):** nhúng nội tuyến toàn bộ Reveal.js 5.2, Chalkboard (nền bảng đen và cục tẩy bằng SVG data URI), CustomControls, Menu, Notes, KaTeX offline, Font Awesome nội tuyến, logo HVHQ (`.hvhq-logo`), Toolbar và 19 widget đã đăng ký (2 core + 17 Điện tử số).
- **Hợp đồng soạn thảo tối giản:** giảm xuống 3 marker (`@@TITLE@@`, `@@THEME_OVERRIDE@@`, `@@SLIDES@@`) và 1 cú pháp widget duy nhất `<div data-widget="<name>" data-config='{...}'></div>` (giữ lớp tương thích ngược qua `EduWidgets` registry).
- **Hệ sinh thái 6 script tự động & bộ test (`scripts/tests/`):**
  - `scripts/extract_source.py`: trích xuất văn bản, cấu trúc và hình ảnh từ PPTX/PDF/Markdown.
  - `scripts/build.mjs`: đóng gói 1 tệp HTML tự chứa, tự chuyển ảnh cục bộ sang base64 và hỗ trợ `--generate-catalog` tự sinh `references/widget-catalog.md`.
  - `scripts/validate.mjs --strict`: kiểm tra hợp đồng, 0 URL ngoài, JSON widget và độ bao phủ dàn ý.
  - `scripts/check_logic.mjs`: kiểm chứng toán học cho bảng chân lý, biểu thức Boolean, bìa Karnaugh, chuyển hệ đếm, Flip-Flop và đáp án quiz.
  - `scripts/qa.py`: kiểm thử trình duyệt Playwright ở chế độ ngắt mạng (0 lỗi console, 0 ảnh vỡ, không tràn ngang ở 28px và 56px).
  - `scripts/export_bundles.mjs`: xuất gói tài liệu gọn cho Claude Code, Custom GPTs và Gemini Gems.
- **Mở rộng widget hệ tuần tự:** bổ sung `ff-simulator` (`RS-NOR`, `RS-NAND`, `D`, `JK`, `T`) và `counter-simulator` (`bits`, `modulus`, `direction`, `start`, `end`) cùng kiến trúc mở rộng theo môn (`references/subject-adapter.md`).

### Các lỗi thực tế giảng đường đã khắc phục và xác minh

- **Quay số chọn học viên (`random-picker`):** tách `pickedSet` không giới hạn khỏi mảng 10 số hiển thị gần nhất → tránh lặp lại số đã gọi cho đến khi bấm Đặt lại; mặc định sĩ số `23` chỉnh trực tiếp được.
- **Cỡ chữ & chống tràn (`toolbar.js`, `theme.css`):** dải `A±` từ `20px` đến `56px`, bỏ `setTimeout(500)` gây trễ, bám sự kiện `slidechanged`/`fragmentshown`/`ready`, cuộn dọc mượt có vệt mờ đáy (bỏ dòng chữ `"▼ cuộn xuống"`), tăng khoảng cách dòng `.over` để tránh dính dấu đảo.
- **Quiz Engine (`quiz-engine.js`):** thống nhất 3 dạng `mcq`, `tf`, `fill`, tự render lại KaTeX, thêm phím `R` mở nhanh đáp án cho giảng viên, loại bỏ mã màu hex cứng.
- **Mô phỏng cổng logic & bài tập:** cổng vẽ lớn kín dây nối và không ghi chữ trong thân; bảng trạng thái ẩn mặc định có nút hiện; giản đồ xung bắt đầu ở trạng thái Đặt lại và chạy chậm từng mốc; quy chuẩn tối đa 1 bài tập/slide (ưu tiên kéo-thả có chip đáp án + giữ dạng điền).
- **Chuẩn hóa tài liệu skill:** `SKILL.md` gọn dưới 5 KB, tách 7 tệp `references/` (gồm `widget-catalog.md` sinh tự động) theo nguyên tắc nạp theo tình huống (≤ 300 dòng/tệp), đạt `quick_validate.py` và `lint_cruft.py` (0 cảnh báo).

### Kết quả đánh giá thực nghiệm trên 3 bài thật (Phase 5)

| Bài giảng | Slides | Quizzes | `validate --strict` | `check_logic` | `qa.py` offline (Playwright) | 56px overflow |
|---|---:|---:|---|---|---|---|
| Bài 2.1 — Đại số Logic (`bai-2-1-v5.html`) | 44 (44/44 notes) | 7 | PASS (0 lỗi, 0 cảnh báo) | PASS (9/9) | PASS (0 console/page/404/external) | PASS |
| Bài 2.2 — Biểu diễn & Rút gọn (`bai-2-2-v5.html`) | 33 (33/33 notes) | 8 | PASS (0 lỗi, 0 cảnh báo) | PASS (25/25) | PASS (0 console/page/404/external) | PASS |
| Bài 2.5 — Hệ tuần tự (`bai-2-5-v5.html`) | 39 (39/39 notes) | 10 | PASS (0 lỗi, 0 cảnh báo) | PASS (9/9) | PASS (0 console/page/404/external) | PASS |

**Bộ kiểm thử tự động:** 33/33 Node tests + 4/4 Python extraction tests PASS; gói xuất `exports/gpts/00-INSTRUCTIONS.txt` đạt 5.388 / 7.800 ký tự; `merge.html` hoạt động độc lập qua `file://` không cần Node.js.

