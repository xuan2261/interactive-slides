# Hướng dẫn cài đặt ChatGPT Web Plugin & Codex (Interactive Slides v6.0.0)

> **Lưu ý chuyển đổi (11/12/2026):** OpenAI ngừng hỗ trợ Custom GPTs từ ngày 11/12/2026 và chuyển sang **ChatGPT Web Plugins & Agent Skills**. Hãy sử dụng gói `exports/chatgpt-plugin/` và catalog `.agents/plugins/marketplace.json` dưới đây.

## 1. ChatGPT Web Plugins (Work / Business / Enterprise / Edu / Plus Skills beta)

### Cách 1A — Tạo & cài nhanh bằng `@plugin-creator` trên ChatGPT Web (1 lượt)

1. Mở ChatGPT Web, đính kèm tệp `interactive-slides-chatgpt-plugin.zip` (hoặc thư mục `interactive-slides/skills/interactive-slides/`).
2. Dán nguyên prompt sau vào khung chat:

```text
@plugin-creator Hãy đóng gói và cài đặt plugin "interactive-slides" từ tệp interactive-slides-chatgpt-plugin.zip đính kèm, giữ nguyên manifest plugin.json, biểu tượng assets/icon.png, assets/logo.png và toàn bộ skill trong skills/interactive-slides/ (SKILL.md, agents/openai.yaml, references/*, scripts/build_web.py, assets/TEMPLATE-offline.html).
```

3. Sau khi cài xong, gõ `@interactive-slides` (hoặc `$interactive-slides`) kèm tệp `.pptx` / `.pdf` / `.md` giáo án — ChatGPT sẽ chạy `scripts/build_web.py` bằng Code Interpreter và trả trực tiếp liên kết tải về tệp `.html` offline hoàn chỉnh!

### Cách 1B — Import trực tiếp từ GitHub (Quản trị viên Workspace)

1. Vào **Admin → Plugins → Import from GitHub**.
2. Nhập địa chỉ repository `https://github.com/xuan2261/interactive-slides` (chứa tệp `.agents/plugins/marketplace.json` ở thư mục gốc) — hệ thống sẽ tự nhận diện plugin `interactive-slides` tại `./exports/chatgpt-plugin/interactive-slides`.

### Cách 1C — Tải Skill trực tiếp trên ChatGPT Web (Upload 1 skill đơn lẻ)

1. Vào **Sidebar → Plugins → Skills → Upload Skill**.
2. **Phân biệt đúng loại gói ZIP/thư mục:**
   - Chọn **thư mục gốc skill** `interactive-slides/skills/interactive-slides/` (chứa trực tiếp `SKILL.md`), hoặc tải tệp **skill-root ZIP** `../gemini-skill/interactive-slides-gemini-skill.zip` (có `SKILL.md` ngay ở gốc ZIP) khi upload 1 skill đơn lẻ.
   - **Không** tải nhầm tệp workspace plugin ZIP `interactive-slides-chatgpt-plugin.zip` vào mục Upload Skill đơn lẻ (tệp đó chứa `plugin.json` + thư mục con `skills/interactive-slides/`, dành cho **Admin → Plugins** hoặc `@plugin-creator` ở Cách 1A/1B).

## 2. ChatGPT Desktop & Codex CLI

Cài trực tiếp từ GitHub marketplace:

```bash
codex plugin marketplace add xuan2261/interactive-slides
```

Hoặc chạy tại thư mục gốc repository (tự đọc `.agents/plugins/marketplace.json`):

```bash
codex plugin marketplace add .
```

Sau đó kích hoạt `interactive-slides` trong danh sách plugin đã cài.

## 3. Tài khoản ChatGPT Free / Plus chưa bật Plugins

- **Dùng ChatGPT Projects:** Tạo Project mới → dán nội dung `interactive-slides/skills/interactive-slides/SKILL.md` vào **Project Instructions** → tải các tệp tham chiếu lên **Project Files** (`references/authoring-contract.md`, `references/slide-patterns.md`, `references/pedagogy-general.md`, `references/pedagogy-hvhq.md`, `references/widget-catalog.md`, `assets/TEMPLATE-offline.html`, kèm `scripts/build_web.py` nếu có Code Interpreter).
- **Ghép offline không cần Code Interpreter:** Sao chép đầu ra marker → mở `merge.html` trên trình duyệt → chọn Logo/Hồ sơ & kéo thả `.pptx`/ảnh nếu có → bấm **Ghép & Tải HTML**.

## Danh sách tệp đóng gói

| Tệp | Kích thước | Vai trò |
|---|---:|---|
| `interactive-slides-chatgpt-plugin.zip` | 751.6 KB | Gói ZIP chuẩn Agent Plugins v1.0.0 dùng với @plugin-creator / phân phối nội bộ |
| `interactive-slides/plugin.json` | 1.8 KB | Manifest chính thức Agent Plugins v1.0.0 + extensions.com.openai.interface |
| `interactive-slides/.codex-plugin/plugin.json` | 1.7 KB | Manifest tương thích Codex CLI & ChatGPT Desktop |
| `interactive-slides/skills/interactive-slides/SKILL.md` | 4.5 KB | Skill chính chuẩn portable Agent Skills (Code Interpreter build trực tiếp .html) |
| `interactive-slides/skills/interactive-slides/agents/openai.yaml` | 0.4 KB | Cấu hình giao diện & chính sách tự kích hoạt OpenAI Skill |
| `interactive-slides/skills/interactive-slides/scripts/build_web.py` | 87.6 KB | Trình build Python 3 stdlib chạy trực tiếp trong Code Interpreter |
| `merge.html` | 827.0 KB | Công cụ ghép offline dự phòng trên trình duyệt (không cần Code Interpreter) |
