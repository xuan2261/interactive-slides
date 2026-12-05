> **CẢNH BÁO NGỪNG HỖ TRỢ (17/11/2026):** Google đã thay thế Gemini Gems bằng **Gemini Skills** từ ngày 17/11/2026 — thư mục này chỉ giữ lại để tương thích ngược.
> Vui lòng chuyển sang gói chính thức **Gemini Web Skill** tại `exports/gemini-skill/` (xem `exports/gemini-skill/README-GEMINI.md`).

# Hướng dẫn triển khai Google Gemini Gem (Legacy — Interactive Slides v5.2.1)

- **Độ dài `00-INSTRUCTIONS.txt`:** **3941 ký tự**.
- **Không cần Node.js cho giảng viên:** Chỉ cần mở `merge.html` bằng trình duyệt bất kỳ (nén Gzip gọn nhẹ, chạy offline 100%, hỗ trợ đính kèm `.pptx`/ảnh trực tiếp, không lỗi CORS `file://`).

## Danh sách tệp đóng gói

| Tệp | Kích thước | Vai trò |
|---|---:|---|
| `00-INSTRUCTIONS.txt` | 4.4 KB | Instructions dán vào Google Gemini Gem |
| `01-authoring-and-patterns.md` | 23.3 KB | Knowledge #1: Hợp đồng soạn thảo & 12 mẫu slide |
| `02-pedagogy-and-terminology.md` | 15.9 KB | Knowledge #2: Sư phạm HVHQ & chuẩn thuật ngữ |
| `03-widget-catalog.md` | 12.3 KB | Knowledge #3: Danh mục JSON 19 widget |
| `TEMPLATE-offline.html` | 1315.5 KB | Bản template offline dự phòng |
| `merge.html` | 743.6 KB | Công cụ ghép 1 tệp nén Gzip chạy offline trên trình duyệt (hỗ trợ đính kèm .pptx/ảnh) |

## Các bước tạo Gemini Gem (3 phút)

1. Mở **Gemini → Gem manager → New Gem**.
2. Đặt tên Gem (ví dụ: *Trợ lý Soạn Slide Điện tử số v5.2.1*).
3. Dán toàn bộ nội dung `00-INSTRUCTIONS.txt` vào ô **Instructions**.
4. Tải 3 tệp tri thức vào **Knowledge**:
   - `01-authoring-and-patterns.md`
   - `02-pedagogy-and-terminology.md`
   - `03-widget-catalog.md`
5. Lưu Gem. Khi soạn bài giảng:
   - Giảng viên yêu cầu Gem tạo bài giảng → sao chép kết quả 3 marker (`@@TITLE@@`, `@@SLIDES@@`).
   - Mở tệp `merge.html` trên máy tính → dán nội dung (kéo thả thêm `.pptx` hoặc ảnh nếu bài có hình) → bấm **Ghép & Tải HTML** → mở bài giảng offline ngay trên máy chiếu!
