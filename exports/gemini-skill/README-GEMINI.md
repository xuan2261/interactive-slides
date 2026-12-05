# Hướng dẫn cài đặt Google Gemini Web Skill & Gemini CLI (Interactive Slides v5.3.0)

> **Lưu ý chuyển đổi (17/11/2026):** Google đã chính thức chuyển đổi từ **Gemini Gems** sang **Gemini Skills** kể từ ngày 17/11/2026. Hãy sử dụng gói trong thư mục `exports/gemini-skill/` này thay cho gói `exports/gems/` cũ.

## 1. Cài đặt trên Gemini Web (`gemini.google.com`)

1. Mở [gemini.google.com](https://gemini.google.com) → chọn **Customize → Skills → Create → Upload** (hoặc **Skills → Upload Skill** ở thanh bên).
2. Chọn 1 trong 2 cách tải lên:
   - **Upload ZIP (khuyên dùng):** tải thẳng tệp `interactive-slides-gemini-skill.zip` (`SKILL.md` đã đặt đúng ở thư mục gốc của ZIP theo chuẩn Google Help).
   - **Upload Folder:** chọn nguyên thư mục `interactive-slides/` (tên thư mục khớp chính xác `name: interactive-slides`).
3. Khi soạn bài giảng cho bất kỳ môn học nào, gọi skill bằng `/` hoặc `@interactive-slides` và đính kèm tệp `.pptx` / `.pdf` / `.md` giáo án:
   - Nếu phiên Gemini có **Python sandbox**, Gemini sẽ tự chạy `scripts/build_web.py` để xuất thẳng 1 tệp `.html` offline gọn nhẹ (tự cắt gọn KaTeX/widget chưa dùng, trích ảnh PPTX & giữ GIF động).
   - Nếu phiên Gemini không bật sandbox, Gemini sẽ xuất khối văn bản marker để giảng viên ghép bằng `merge.html` (xem mục 3).

## 2. Cài đặt trên Gemini CLI

Cài trực tiếp từ GitHub:

```bash
gemini skills install https://github.com/xuan2261/interactive-slides
```

Hoặc sao chép thủ công nguyên thư mục `interactive-slides/` vào thư mục skills của Gemini CLI:

```bash
mkdir -p ~/.gemini/skills
cp -r exports/gemini-skill/interactive-slides ~/.gemini/skills/interactive-slides
```

(Trên Windows PowerShell: `Copy-Item -Recurse exports\gemini-skill\interactive-slides "$HOME\.gemini\skills\interactive-slides"`.)

## 3. Dùng kèm `merge.html` khi không có Python sandbox

1. Mở trực tiếp tệp `merge.html` trên máy tính bằng Chrome/Edge/Firefox (chạy offline 100%, không cần Node.js hay Python).
2. Dán nội dung marker (`@@META@@` tùy chọn, `@@TITLE@@`, `@@SLIDES@@`) mà Gemini vừa xuất ra; chọn chế độ **Logo / Hồ sơ** nếu cần.
3. Nếu bài giảng gốc có hình ảnh, kéo thả tệp `.pptx` hoặc các tệp ảnh vào ô **Đính kèm ảnh / .pptx** (hỗ trợ cả tên `imageN.ext` lẫn bí danh `slide-NN-img-MM.ext`).
4. Bấm **Ghép & Tải HTML** để nhận 1 tệp `.html` trình chiếu ngay trên máy chiếu giảng đường.

## Danh sách tệp đóng gói

| Tệp | Kích thước | Vai trò |
|---|---:|---|
| `interactive-slides-gemini-skill.zip` | 567.4 KB | Tệp ZIP chuẩn upload trực tiếp lên gemini.google.com → Skills (SKILL.md ở ZIP root) |
| `interactive-slides/SKILL.md` | 4.4 KB | Định nghĩa Skill chuẩn portable Agent Skills (dùng cho Upload Folder & Gemini CLI) |
| `interactive-slides/scripts/build_web.py` | 59.2 KB | Trình build Python 3 stdlib (tự cắt gọn KaTeX/widget, trích ảnh PPTX, tự kiểm chứng) |
| `interactive-slides/assets/TEMPLATE-offline.html` | 1327.1 KB | Khung runtime Reveal.js + KaTeX + 19 widget offline nhúng sẵn kèm sentinel cắt gọn |
| `merge.html` | 765.0 KB | Công cụ ghép 1 tệp nén Gzip chạy offline trên trình duyệt khi không có Python sandbox |
