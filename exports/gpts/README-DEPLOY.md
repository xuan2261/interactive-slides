# Hướng dẫn triển khai OpenAI Custom GPT (Interactive Slides v5)

- **Độ dài `00-INSTRUCTIONS.txt`:** **5388 / 8,000 ký tự** (ngưỡng an toàn ≤ 7800).
- **Không xung đột hợp đồng:** 1 chuẩn marker duy nhất (`@@TITLE@@`, `@@THEME_OVERRIDE@@`, `@@SLIDES@@`) và 1 chuẩn widget duy nhất (`data-widget` + `data-config`).

## Danh sách tệp đóng gói

| Tệp | Kích thước | Vai trò |
|---|---:|---|
| `00-INSTRUCTIONS.txt` | 5.9 KB | System Instructions dán vào Custom GPT (≤ 7,800 ký tự) |
| `01-authoring-and-patterns.md` | 19.4 KB | Knowledge #1: Hợp đồng soạn thảo & 12 mẫu slide |
| `02-pedagogy-and-terminology.md` | 12.8 KB | Knowledge #2: Sư phạm HVHQ & chuẩn thuật ngữ |
| `03-widget-catalog.md` | 6.6 KB | Knowledge #3: Danh mục JSON 19 widget |
| `TEMPLATE-offline.html` | 1467.3 KB | Knowledge #4: Template offline đầy đủ cho Code Interpreter |
| `merge.html` | 1971.0 KB | Công cụ ghép 1 tệp chạy trên trình duyệt (không cần Node) |

## Các bước tạo Custom GPT (3 phút)

1. Mở **ChatGPT → Explore GPTs → Create → Configure**.
2. Dán toàn bộ nội dung `00-INSTRUCTIONS.txt` vào ô **Instructions**.
3. Trong mục **Knowledge**, tải lên 4 tệp:
   - `01-authoring-and-patterns.md`
   - `02-pedagogy-and-terminology.md`
   - `03-widget-catalog.md`
   - `TEMPLATE-offline.html`
4. Trong mục **Capabilities**, bật **Code Interpreter & Data Analysis** (để GPT xuất thẳng file `.html` hoàn chỉnh).
5. Lưu lại. Ngoài ra, gửi kèm `merge.html` cho giảng viên nếu muốn ghép bài giảng thủ công trên trình duyệt offline mà không cần Code Interpreter hay Node.js.
