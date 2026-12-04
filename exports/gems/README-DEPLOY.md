# Hướng dẫn triển khai Google Gemini Gem (Interactive Slides v5)

- **Độ dài `00-INSTRUCTIONS.txt`:** **3702 ký tự**.
- **Không cần Node.js cho giảng viên:** Chỉ cần mở `merge.html` bằng trình duyệt bất kỳ (chạy offline 100%, không lỗi CORS `file://`).

## Danh sách tệp đóng gói

| Tệp | Kích thước | Vai trò |
|---|---:|---|
| `00-INSTRUCTIONS.txt` | 4.1 KB | Instructions dán vào Google Gemini Gem |
| `01-authoring-and-patterns.md` | 19.4 KB | Knowledge #1: Hợp đồng soạn thảo & 12 mẫu slide |
| `02-pedagogy-and-terminology.md` | 12.8 KB | Knowledge #2: Sư phạm HVHQ & chuẩn thuật ngữ |
| `03-widget-catalog.md` | 6.6 KB | Knowledge #3: Danh mục JSON 19 widget |
| `TEMPLATE-offline.html` | 1467.3 KB | Bản template offline dự phòng |
| `merge.html` | 1971.0 KB | Công cụ ghép 1 tệp chạy offline trên trình duyệt (không cần Node) |

## Các bước tạo Gemini Gem (3 phút)

1. Mở **Gemini → Gem manager → New Gem**.
2. Đặt tên Gem (ví dụ: *Trợ lý Soạn Slide Điện tử số v5*).
3. Dán toàn bộ nội dung `00-INSTRUCTIONS.txt` vào ô **Instructions**.
4. Tải 3 tệp tri thức vào **Knowledge**:
   - `01-authoring-and-patterns.md`
   - `02-pedagogy-and-terminology.md`
   - `03-widget-catalog.md`
5. Lưu Gem. Khi soạn bài giảng:
   - Giảng viên yêu cầu Gem tạo bài giảng → sao chép kết quả 3 marker (`@@TITLE@@`, `@@SLIDES@@`).
   - Mở tệp `merge.html` trên máy tính → dán nội dung → bấm **Ghép & Tải HTML** → mở bài giảng offline ngay trên máy chiếu!
