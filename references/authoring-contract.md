# Hợp đồng soạn thảo nội dung (Authoring Contract)

Tài liệu này quy định cấu trúc tệp nội dung đầu vào cho `scripts/build.mjs`, cú pháp widget hợp nhất, hợp đồng tự kiểm chứng toán học, công thức toán, hình ảnh, CSS token và yêu cầu trợ năng.

## 1. Cấu trúc marker cho `scripts/build.mjs --content`

Bộ build đọc một tệp nội dung gồm tối đa 4 marker và ghép vào khung `templates/deck.html`:

- `@@META@@` (tùy chọn): đối tượng JSON cấu hình ngôn ngữ, hồ sơ sư phạm, gói widget và logo đơn vị:
  - `lang`: `"vi"` (mặc định) hoặc `"en"` — gắn vào `<html lang="...">` để `EduWidgets.i18n` tự động Việt hóa/Anh hóa giao diện thanh công cụ, nhãn `quiz`, đáp án mặc định `tf` (`Đúng`/`Sai` vs `True`/`False`) và `random-picker`.
  - `profile`: `"general"` (đa môn phổ quát) hoặc `"hvhq"` (chuẩn 8 chặng Học viện Hải quân).
  - `packs`: `["auto"]` (mặc định tự động cắt gọn KaTeX và pack chuyên ngành theo nội dung) hoặc danh sách tường minh như `["core"]`, `["core", "katex"]`, `["core", "katex", "dtso"]`.
  - `logo`: `"none"` (không hiện logo góc trái, tiêu đề `<h2>` trải rộng toàn khung), `"hvhq"` (logo HVHQ mặc định), hoặc đường dẫn tệp ảnh logo cục bộ.
- `@@TITLE@@` (bắt buộc): tiêu đề bài giảng đưa vào thẻ `<title>`.
- `@@THEME_OVERRIDE@@` (tùy chọn): đoạn CSS chỉ ghi đè biến màu thực sự tồn tại trong `runtime/css/theme.css` (ví dụ `--accent`, `--bg-primary`), giữ nguyên độ tương phản WCAG giữa nền và chữ.
- `@@SLIDES@@` (bắt buộc): danh sách các thẻ `<section>...</section>` của bài giảng.

Không khai báo `@@QUIZ_ENGINE@@` và không chèn `<script>`, `<iframe>`, thuộc tính sự kiện `on*=` hoặc URL `http://`/`https://` (kể cả trong CSS `url(...)`) vì `templates/deck.html` đã nhúng sẵn runtime offline (Reveal.js 5.2, Chalkboard, CustomControls, Menu, Notes, biểu tượng SVG nội tuyến, Toolbar, `EduWidgets.i18n`, QuizEngine, RandomPicker cùng các gói KaTeX và widget chuyên ngành được tự động cắt gọn khi không sử dụng); các thẻ/URL cấm sẽ bị chặn bởi `validate.mjs`, `build_web.py` và `merge.html`.

```html
@@META@@
{"lang": "vi", "profile": "general", "packs": ["auto"], "logo": "none"}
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

### Danh sách 19 widget đã đăng ký & tùy chọn trọng yếu

- **Nhóm Core (2):** `quiz`, `random-picker`.
- **Nhóm Điện tử số — DTSo (17):** `gate-simulator`, `truth-table`, `timing-diagram`, `circuit-builder`, `combined-circuit`, `kmap`, `number-converter`, `code-converter`, `boolean-demo`, `boolean-steps`, `ic-pinout`, `gate-conversion`, `conversion-exercise`, `tt-exercise`, `td-exercise`, `ff-simulator`, `counter-simulator`.
- **`truth-table.hidden`** (`boolean`, mặc định `true`): ẩn bảng trạng thái ban đầu sau nút **Hiện/Ẩn bảng trạng thái** theo chuẩn sư phạm giảng đường; đặt `"hidden": false` khi cần mở sẵn ngay khi chiếu.
- **`kmap.indexing`** (`"gray"` | `"binary"`, mặc định `"gray"`): chọn thứ tự nhãn hàng/cột bìa Karnaugh — `"gray"` (`00, 01, 11, 10`) là chuẩn rút gọn liền kề; `"binary"` (`00, 01, 10, 11`) dùng để giảng viên đối chiếu lý do lập bảng nhị phân thuần không tạo được tính liền kề.

Xem đầy đủ schema JSON và ví dụ cấu hình của 19 widget tại `references/widget-catalog.md` (tự sinh từ registry bằng `node scripts/build.mjs --generate-catalog`).

## 3. Hợp đồng JSON của `quiz` và `random-picker`

### Widget `quiz` (3 dạng: `mcq`, `tf`, `fill`)

| Trường | Kiểu | Áp dụng | Ý nghĩa |
|---|---|---|---|
| `type` | `"mcq" \| "tf" \| "fill"` | Tất cả | Loại câu hỏi — mặc định `"mcq"` nếu bỏ qua, nhưng khuyến nghị ghi tường minh `"type": "mcq"\|"tf"\|"fill"` |
| `question` | `string` | Tất cả | Nội dung câu hỏi (hỗ trợ `.over` và KaTeX) |
| `options` | `string[]` | `mcq`, `tf` | Danh sách lựa chọn (`tf` tự mặc định `["Đúng", "Sai"]` khi `lang="vi"` hoặc `["True", "False"]` khi `lang="en"`) |
| `correct` | `number \| boolean \| string` | Tất cả | Chỉ số `0`-based cho `mcq`/`tf` (hoặc `true`/`false`), chuỗi/số đáp án chuẩn cho `fill` |
| `answers` | `string[]` | `fill` | Danh sách các biến thể đáp án đúng (không phân biệt hoa/thường và khoảng trắng thừa) |
| `tolerance` | `number` (tùy chọn) | `fill` | Sai số số học cho phép (`\|x - correct\| <= tolerance`), ví dụ `0.05` cho bài toán Vật lý, Kinh tế, Kỹ thuật |
| `placeholder` | `string` | `fill` | Gợi ý trong ô nhập (tự mặc định theo `<html lang>`: `"Nhập đáp án..."` / `"Enter answer..."`) |
| `explanation` | `string` | Tất cả | Giải thích ngắn hiển thị sau khi trả lời |
| `verify` | `object` (tùy chọn) | Tất cả | Metadata để `scripts/check_logic.mjs` tự kiểm chứng đáp án (`kind`: `gate`, `radix`, `expr`, `kmap`, `ff`) |

```html
<!-- Trắc nghiệm 4 lựa chọn (mcq) kèm verify:gate -->
<div data-widget="quiz" data-config='{
  "type": "mcq",
  "question": "Cổng NAND cho ngõ ra Y bằng bao nhiêu khi A = 1, B = 1?",
  "options": ["Y = 0", "Y = 1", "Không xác định", "Trở kháng cao"],
  "correct": 0,
  "explanation": "NAND là đảo của AND nên khi A=1, B=1 thì Y = 0.",
  "verify": {"kind": "gate", "gate": "NAND", "inputs": [1, 1]}
}'></div>

<!-- Đúng / Sai (tf) -->
<div data-widget="quiz" data-config='{
  "type": "tf",
  "question": "Chốt RS dùng cổng NAND có hai đầu vào tích cực mức thấp.",
  "correct": true,
  "explanation": "Ở chốt RS-NAND, trạng thái giữ nguyên là (1,1) và trạng thái cấm là (0,0)."
}'></div>

<!-- Điền đáp án số kèm sai số tolerance (Vật lý / Kinh tế / Kỹ thuật) -->
<div data-widget="quiz" data-config='{
  "type": "fill",
  "question": "Calculate the period \\(T = 2\\pi\\sqrt{m/k}\\) for \\(m = 1\\text{ kg}, k = 16\\text{ N/m}\\) (in s):",
  "correct": "1.57",
  "answers": ["1.57", "1.571", "1.57 s"],
  "tolerance": 0.05,
  "placeholder": "e.g. 1.57",
  "explanation": "Angular frequency \\(\\omega = 4\\text{ rad/s}\\), so \\(T = 2\\pi / 4 \\approx 1.57\\text{ s}\\)."
}'></div>
```

### Quy ước kiểm chứng tự động (`quiz.verify` & `data-verify-expr`)

- **`quiz.verify` (5 loại `kind` cho `scripts/check_logic.mjs`):**
  - `gate`: `{"kind": "gate", "gate": "NAND", "inputs": [1, 1]}`
  - `radix`: `{"kind": "radix", "from": "bin", "to": "hex", "value": "101101"}` (`bin|oct|dec|hex|gray|bcd|xs3`)
  - `expr`: `{"kind": "expr", "expr": "A * !B + C", "inputs": {"A": 1, "B": 0, "C": 0}}`
  - `kmap`: `{"kind": "kmap", "vars": 3, "minterms": [1, 3, 5, 7], "dontCares": [], "varNames": ["A", "B", "C"]}` (hỗ trợ cả `maxterms`)
  - `ff`: `{"kind": "ff", "ff": "RS-NAND", "inputs": {"S": 0, "R": 1}, "q": 0}` (hỗ trợ đủ 5 loại: `RS-NOR`/`RS`, `RS-NAND`, `D`, `JK`, `T`)
- **`data-verify-expr` trên bảng chân lý tĩnh:** gắn trực tiếp vào `<table class="truth-table" data-verify-expr="!(A * B)">` (hoặc trên `<section>`) để `scripts/check_logic.mjs` đối chiếu từng hàng nhị phân của bảng với biểu thức chuẩn:

```html
<table class="truth-table" data-verify-expr="!(A * B)">
  <tr><th>A</th><th>B</th><th>Y</th></tr>
  <tr><td>0</td><td>0</td><td>1</td></tr>
  <tr><td>0</td><td>1</td><td>1</td></tr>
  <tr><td>1</td><td>0</td><td>1</td></tr>
  <tr><td>1</td><td>1</td><td>0</td></tr>
</table>
```

### Widget `random-picker` & Giao diện song ngữ (`vi` / `en`)

Hỗ trợ hai chế độ chọn ngẫu nhiên **không lặp lại** cho tới khi bấm **Đặt lại / Reset**:

```html
<!-- Chế độ 1: Quay số theo sĩ số (mặc định max = 23, chỉnh trực tiếp trên slide) -->
<div data-widget="random-picker" data-config='{"max": 23}'></div>

<!-- Chế độ 2: Chọn ngẫu nhiên theo danh sách nhóm / chủ đề / học viên (items[] + label) -->
<div data-widget="random-picker" data-config='{
  "items": ["Nhóm 1", "Nhóm 2", "Nhóm 3", "Nhóm 4"],
  "label": "Chọn nhóm trình bày thảo luận"
}'></div>
```

Toàn bộ nhãn giao diện (nút quay số/đặt lại, nút kiểm tra/làm lại quiz, huy hiệu đúng/sai, thanh công cụ `A+`/`A−`/Sáng-Tối) tự động đồng bộ Tiếng Việt (`lang="vi"`) hoặc Tiếng Anh (`lang="en"`) qua `EduWidgets.i18n` dựa trên `<html lang>` (khai báo ở `@@META@@`).

## 4. Công thức toán (KaTeX offline) & dấu đảo Boolean

- KaTeX đã nhúng offline trong `templates/deck.html`, tự render delimiter nội tuyến `\( ... \)` và khối `$$ ... $$` (và được tự động cắt bỏ hoàn toàn với các bài giảng không dùng công thức toán để giữ tệp nhỏ gọn).
- Bên trong chuỗi JSON `data-config`, nhân đôi dấu gạch chéo ngược (`\\(`, `\\bar{A}`) để JSON hợp lệ sau khi parse.
- Với biểu thức Boolean ngắn trong HTML thuần, dùng `<span class="over">A</span>` (lớp `.over` có `line-height: 1.35` giúp gạch phủ định không đè lên dòng trên).

## 5. Nhúng hình ảnh, `.diagram-img`, `replaced-image` & Logo đơn vị (`.deck-logo`)

- Đặt ảnh trích xuất từ `scripts/extract_source.py` theo quy ước `slide-NN-img-MM.<ext>` (hoặc đường dẫn tương đối cục bộ như `work/images/cau1.png`, giữ nguyên ảnh động `.gif` mô phỏng Proteus); `scripts/build.mjs` tự đọc và chuyển sang `data:image/...;base64,...` khi đóng gói (riêng `build_web.py` và `merge.html` tự khớp cả tên gốc `imageN.<ext>`, bí danh `slide-NN-img-MM.<ext>` và fallback đuôi ảnh không mơ hồ).
- Không tự gõ tay chuỗi base64 trong tệp nội dung vì dễ cắt cụt hoặc sai mã hóa; không dùng URL `http://`/`https://` vì máy chiếu không có Internet.
- Với ảnh sơ đồ nét đen nền trong suốt, dùng lớp có sẵn **`.diagram-img`** trong `runtime/css/theme.css` (không viết mã màu hex trong inline `style="..."` để đạt Quy tắc #9 của `validate.mjs`):

```html
<img class="diagram-img" src="work/images/cau1.png" alt="Sơ đồ mạch hạn biên trên dùng diode và nguồn E">
```

- **Thay thế ảnh nguồn bằng widget (`<!-- replaced-image: ... -->`):** khi một hình tĩnh trong PPTX (đã liệt kê trong `outline.json`) được thay bằng widget tương tác (ví dụ `gate-simulator`, `truth-table`, `kmap`, `ff-simulator`), ghi chú thích HTML ngay trong `<section>` tương ứng để `validate.mjs --outline outline.json --strict` ghi nhận đủ 100% ảnh nguồn:

```html
<!-- replaced-image: slide-08-img-01.png (thay bảng chân lý tĩnh bằng widget truth-table + gate-simulator NAND) -->
```

- **Logo đơn vị (`.deck-logo`, tương thích ngược `.hvhq-logo`):** cố định góc trên trái (cao `52px`), chỉ hiển thị và dành vùng đệm tiêu đề `<h2>` khi kích hoạt `body.has-deck-logo` (qua `"logo": "hvhq"` hoặc đường dẫn ảnh trong `@@META@@`); khi `"logo": "none"`, tiêu đề `<h2>` tự mở rộng sát lề trái. Không lặp lại thẻ logo trong từng `<section>`.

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

Lớp bố cục & hình ảnh sẵn có: `.slide-center`, `.justify-list`, `.diagram-img`, `.columns`, `.column`, `.column-30`/`.column-40`/`.column-50`/`.column-60`/`.column-70`, `.subtitle`, `.hint`, `.alert`, `.fg-accent`, `.fg-accent2`, `.fg-red`, `.fg-green`, `.fg-muted`.

## 7. Ghi chú giảng viên & Trợ năng (Accessibility)

- Đặt `<aside class="notes">...</aside>` ở cuối mỗi `<section>` với gợi ý lời giảng, câu hỏi tương tác và lưu ý chuyển slide (phím `S` mở Speaker View).
- Gán `alt` mô tả rõ ý nghĩa kỹ thuật cho mọi thẻ `<img>` (ví dụ `alt="Sơ đồ mạch hạn biên trên dùng diode và nguồn E"`).
- Không truyền đạt trạng thái chỉ bằng màu sắc: luôn đi kèm ký hiệu `0`/`1`, `✓`/`✗` hoặc nhãn chữ.
- Đảm bảo điều hướng bàn phím đầy đủ: `Tab` + `Enter`/`Space` chọn đáp án quiz, `M` mở Menu, `B` bảng đen, `C` bút ghi chú, `R` mở nhanh đáp án quiz.
