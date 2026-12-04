# Hợp đồng soạn thảo nội dung (Authoring Contract v5)

Tài liệu này quy định cấu trúc tệp nội dung đầu vào cho `scripts/build.mjs`, cú pháp widget hợp nhất, công thức toán, hình ảnh, CSS token và yêu cầu trợ năng.

## 1. Cấu trúc marker cho `scripts/build.mjs --content`

Bộ build đọc một tệp nội dung gồm tối đa 3 marker và ghép vào khung `templates/deck.html`:

- `@@TITLE@@` (bắt buộc): tiêu đề bài giảng đưa vào thẻ `<title>`.
- `@@THEME_OVERRIDE@@` (tùy chọn): đoạn CSS chỉ ghi đè biến màu thương hiệu (ví dụ `--accent`, `--institutional-bg`), giữ nguyên các cặp màu nền/chữ đã kiểm WCAG.
- `@@SLIDES@@` (bắt buộc): danh sách các thẻ `<section>...</section>` của bài giảng.

Không khai báo `@@QUIZ_ENGINE@@` và không chèn `<script src>`/`<link href>` trỏ ra ngoài vì `templates/deck.html` đã nhúng sẵn toàn bộ runtime offline (Reveal.js 5.2, Chalkboard, CustomControls, Menu, Notes, KaTeX, Font Awesome nội tuyến, Toolbar, QuizEngine, RandomPicker và 17 widget Điện tử số).

```html
@@TITLE@@
Bài 2.1 — Đại số Logic & Các phần tử cơ bản
@@THEME_OVERRIDE@@
:root { --accent: #00b8d4; }
@@SLIDES@@
<section class="slide-center">
  <h1>BÀI 2.1: ĐẠI SỐ LOGIC</h1>
  <aside class="notes">Giới thiệu mục tiêu và cấu trúc bài học.</aside>
</section>
```

## 2. Cú pháp widget hợp nhất (`data-widget` & `data-config`)

Mọi widget tương tác và câu hỏi quiz đều dùng duy nhất một mẫu DOM:

```html
<div data-widget="<name>" data-config='{...}'></div>
```

- Dùng dấu nháy đơn `'...'` bọc thuộc tính `data-config` và viết JSON chuẩn dùng nháy kép `"..."` bên trong để tránh lỗi phân tích cú pháp.
- Nếu chuỗi có HTML (ví dụ thẻ dấu đảo), thoát nháy kép bằng `\"`, chẳng hạn `"<span class=\"over\">A</span>"`.
- Nếu `data-config` sai JSON hoặc tên widget chưa đăng ký, `EduWidgets` sẽ cô lập lỗi và hiển thị hộp `.widget-error` tại chỗ thay vì làm treo toàn bộ bài giảng.

### Danh sách 19 widget đã đăng ký

- **Nhóm Core (2):** `quiz`, `random-picker`.
- **Nhóm Điện tử số — DTSo (17):** `gate-simulator`, `truth-table`, `timing-diagram`, `circuit-builder`, `combined-circuit`, `kmap`, `number-converter`, `code-converter`, `boolean-demo`, `boolean-steps`, `ic-pinout`, `gate-conversion`, `conversion-exercise`, `tt-exercise`, `td-exercise`, `ff-simulator`, `counter-simulator`.

Xem đầy đủ schema JSON và ví dụ cấu hình của 17 widget Điện tử số tại `references/widget-catalog.md` (tự sinh trực tiếp từ registry bằng `node scripts/build.mjs --generate-catalog`).

## 3. Hợp đồng JSON của `quiz` và `random-picker`

### Widget `quiz` (3 dạng: `mcq`, `tf`, `fill`)

| Trường | Kiểu | Áp dụng | Ý nghĩa |
|---|---|---|---|
| `type` | `"mcq" \| "tf" \| "fill"` | Tất cả | Loại câu hỏi (mặc định `"mcq"`) |
| `question` | `string` | Tất cả | Nội dung câu hỏi (hỗ trợ `.over` và KaTeX) |
| `options` | `string[]` | `mcq`, `tf` | Danh sách lựa chọn (`tf` mặc định `["Đúng", "Sai"]`) |
| `correct` | `number \| boolean \| string` | Tất cả | Chỉ số `0`-based cho `mcq`/`tf` (hoặc `true`/`false`), chuỗi đáp án chuẩn cho `fill` |
| `answers` | `string[]` | `fill` | Danh sách các biến thể đáp án đúng (không phân biệt hoa/thường và khoảng trắng thừa) |
| `placeholder` | `string` | `fill` | Gợi ý trong ô nhập (mặc định `"Nhập đáp án..."`) |
| `explanation` | `string` | Tất cả | Giải thích ngắn hiển thị sau khi trả lời |

```html
<!-- Trắc nghiệm 4 lựa chọn (mcq) -->
<div data-widget="quiz" data-config='{
  "type": "mcq",
  "question": "Cổng NAND cho ngõ ra Y = 0 khi nào?",
  "options": ["A=0, B=0", "A=0, B=1", "A=1, B=0", "A=1, B=1"],
  "correct": 3,
  "explanation": "NAND là đảo của AND nên chỉ bằng 0 khi mọi đầu vào bằng 1."
}'></div>

<!-- Đúng / Sai (tf) -->
<div data-widget="quiz" data-config='{
  "type": "tf",
  "question": "Chốt RS dùng cổng NAND có hai đầu vào tích cực mức thấp.",
  "correct": true,
  "explanation": "Ở chốt RS-NAND, trạng thái giữ nguyên là (1,1) và trạng thái cấm là (0,0)."
}'></div>

<!-- Điền đáp án (fill) -->
<div data-widget="quiz" data-config='{
  "type": "fill",
  "question": "Chuyển số nhị phân 10110 sang mã Gray:",
  "answers": ["11101", "11101(Gray)"],
  "placeholder": "Nhập chuỗi 5 bit...",
  "explanation": "Giữ MSB = 1, sau đó XOR từng cặp bit kề: 1, 1⊕0=1, 0⊕1=1, 1⊕1=0, 1⊕0=1."
}'></div>
```

### Widget `random-picker`

```html
<div data-widget="random-picker" data-config='{"max": 23}'></div>
```

Sĩ số mặc định là `23` (giảng viên sửa trực tiếp trên ô nhập). Danh sách số đã chọn được lưu trong tập không giới hạn nên không lặp lại cho tới khi bấm **Đặt lại**.

## 4. Công thức toán (KaTeX offline) & dấu đảo Boolean

- KaTeX đã nhúng offline trong `templates/deck.html`, tự render delimiter nội tuyến `\( ... \)` và khối `$$ ... $$`.
- Bên trong chuỗi JSON `data-config`, nhân đôi dấu gạch chéo ngược (`\\(`, `\\bar{A}`) để JSON hợp lệ sau khi parse.
- Với biểu thức Boolean ngắn trong HTML thuần, dùng `<span class="over">A</span>` (lớp `.over` có `line-height: 1.35` giúp gạch phủ định không đè lên dòng trên).

## 5. Nhúng hình ảnh & Logo học viện

- Đặt ảnh trích xuất từ `scripts/extract_source.py` bằng đường dẫn cục bộ tương đối (ví dụ `work/images/cau1.png`); `scripts/build.mjs` tự đọc và chuyển sang `data:image/...;base64,...` khi đóng gói.
- Không tự gõ tay chuỗi base64 trong tệp nội dung vì dễ cắt cụt hoặc sai mã hóa; không dùng URL `http://`/`https://` vì máy chiếu không có Internet.
- Với ảnh sơ đồ nét đen nền trong suốt, thêm `background:#fff;padding:8px;border-radius:var(--radius);` để đọc rõ ở cả chế độ Tối và Sáng.
- Logo HVHQ (`.hvhq-logo`, cố định góc trên trái, cao 52px) đã có sẵn trong `templates/deck.html`; không lặp lại logo trong từng `<section>`.

## 6. Bảng CSS Token (không hardcode mã màu hex)

Dùng biến CSS từ `runtime/css/theme.css` để giao diện tự thích ứng khi chuyển Sáng/Tối:

| Biến CSS | Vai trò |
|---|---|
| `--bg-primary`, `--bg-secondary`, `--bg-card` | Nền slide, nền ô nhập/bảng, nền thẻ nội dung |
| `--text-primary`, `--text-secondary` | Chữ chính (đạt WCAG AAA), chữ chú thích phụ |
| `--accent`, `--accent-dim`, `--accent2` | Nhấn tiêu đề/viền chính, tiêu đề cấp 3, cảnh báo/nút xung nhịp |
| `--signal-0`, `--signal-1` | Trạng thái logic mức `0` (đỏ) và mức `1` (xanh lá) |
| `--quiz-correct`, `--quiz-wrong` | Phản hồi đúng/sai trong quiz và bài tập |
| `--border-color`, `--radius` | Viền thẻ/bảng và bo góc đồng nhất (`6px`) |

Lớp bố cục sẵn có: `.slide-center`, `.justify-list`, `.columns`, `.column`, `.column-30`/`.column-40`/`.column-50`/`.column-60`/`.column-70`, `.subtitle`, `.hint`, `.alert`, `.fg-accent`, `.fg-accent2`, `.fg-red`, `.fg-green`, `.fg-muted`.

## 7. Ghi chú giảng viên & Trợ năng (Accessibility)

- Đặt `<aside class="notes">...</aside>` ở cuối mỗi `<section>` với gợi ý lời giảng, câu hỏi tương tác và lưu ý chuyển slide (phím `S` mở Speaker View).
- Gán `alt` mô tả rõ ý nghĩa kỹ thuật cho mọi thẻ `<img>` (ví dụ `alt="Sơ đồ mạch hạn biên trên dùng diode và nguồn E"`).
- Không truyền đạt trạng thái chỉ bằng màu sắc: luôn đi kèm ký hiệu `0`/`1`, `✓`/`✗` hoặc nhãn chữ.
- Đảm bảo điều hướng bàn phím đầy đủ: `Tab` + `Enter`/`Space` chọn đáp án quiz, `M` mở Menu, `B` bảng đen, `C` bút ghi chú, `R` mở nhanh đáp án quiz.
