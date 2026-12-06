# Hợp đồng soạn thảo nội dung (Authoring Contract)

Tài liệu này quy định cấu trúc tệp nội dung đầu vào cho `scripts/build.mjs`, cú pháp widget hợp nhất, hợp đồng tự kiểm chứng toán học, bộ 4 widget phổ quát v6.0.0, công thức toán, hình ảnh, CSS token và yêu cầu trợ năng.

## 1. Cấu trúc marker cho `scripts/build.mjs --content`

Bộ build đọc một tệp nội dung gồm tối đa 4 marker và ghép vào khung `templates/deck.html`:

- `@@META@@` (tùy chọn): đối tượng JSON cấu hình ngôn ngữ, hồ sơ sư phạm, gói widget và logo đơn vị:
  - `lang`: `"vi"` (mặc định) hoặc `"en"` — gắn vào `<html lang="...">` để `EduWidgets.i18n` tự động Việt hóa/Anh hóa giao diện thanh công cụ, nhãn `quiz`, đáp án mặc định `tf` (`Đúng`/`Sai` vs `True`/`False`), `random-picker` và các widget phổ quát.
  - `profile`: `"general"` (đa môn phổ quát) hoặc `"hvhq"` (chuẩn 8 chặng Học viện Hải quân).
  - `packs`: `["auto"]` (mặc định tự động cắt gọn KaTeX, gói phổ quát `universal` và pack chuyên ngành `dtso` theo nội dung) hoặc danh sách tường minh như `["core"]`, `["core", "universal"]`, `["core", "katex", "universal"]`, `["core", "katex", "dtso"]`.
  - `logo`: `"none"` (không hiện logo góc trái, tiêu đề `<h2>` trải rộng toàn khung), `"hvhq"` (logo HVHQ mặc định), hoặc đường dẫn tệp ảnh logo cục bộ.
- `@@TITLE@@` (bắt buộc): tiêu đề bài giảng đưa vào thẻ `<title>`.
- `@@THEME_OVERRIDE@@` (tùy chọn): đoạn CSS chỉ ghi đè biến màu thực sự tồn tại trong `runtime/css/theme.css` (ví dụ `--accent`, `--bg-primary`), giữ nguyên độ tương phản WCAG giữa nền và chữ.
- `@@SLIDES@@` (bắt buộc): danh sách các thẻ `<section>...</section>` của bài giảng.

Không khai báo `@@QUIZ_ENGINE@@` và không chèn `<script>`, `<iframe>`, thuộc tính sự kiện `on*=` hoặc URL `http://`/`https://` (kể cả trong CSS `url(...)`) vì `templates/deck.html` đã nhúng sẵn runtime offline (Reveal.js 5.2, Chalkboard, CustomControls, Menu, Notes, biểu tượng SVG nội tuyến, Toolbar, `EduWidgets.i18n`, QuizEngine, RandomPicker cùng các gói KaTeX, `universal` và `dtso` được tự động cắt gọn khi không sử dụng); các thẻ/URL cấm sẽ bị chặn bởi `validate.mjs`, `build_web.py` và `merge.html`.

```html
@@META@@
{"lang": "vi", "profile": "general", "packs": ["auto"], "logo": "none"}
@@TITLE@@
Kinh tế Vi mô — Cung, Cầu & Cân bằng Thị trường
@@THEME_OVERRIDE@@
:root { --accent: #00b8d4; }
@@SLIDES@@
<section class="slide-center">
  <h1>CUNG, CẦU &amp; CÂN BẰNG THỊ TRƯỜNG</h1>
  <aside class="notes">Giới thiệu mục tiêu và cấu trúc buổi học.</aside>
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

### Danh sách 23 widget đã đăng ký & tùy chọn trọng yếu

- **Nhóm Core (2):** `quiz`, `random-picker`.
- **Nhóm Phổ quát — Universal (4, nạp tự động khi xuất hiện):** `diagram-hotspot`, `match-order`, `branching-scenario`, `parametric-plot`.
- **Nhóm Điện tử số — DTSo (17):** `gate-simulator`, `truth-table`, `timing-diagram`, `circuit-builder`, `combined-circuit`, `kmap`, `number-converter`, `code-converter`, `boolean-demo`, `boolean-steps`, `ic-pinout`, `gate-conversion`, `conversion-exercise`, `tt-exercise`, `td-exercise`, `ff-simulator`, `counter-simulator`.
- **Giới hạn mật độ bài tập (`≤ 1` bài tập/slide):** mỗi `<section>` đặt **tối đa 1 bài tập tương tác** (`match-order`, `branching-scenario`, `conversion-exercise`, `tt-exercise`, `td-exercise`).
- **`truth-table.hidden`** (`boolean`, mặc định `true`) và **`kmap.indexing`** (`"gray"` | `"binary"`, mặc định `"gray"`): giữ nguyên chuẩn giảng dạy Điện tử số.

Xem đầy đủ schema JSON và ví dụ cấu hình của 23 widget tại `references/widget-catalog.md` (tự sinh từ registry bằng `node scripts/build.mjs --generate-catalog`).

## 3. Hợp đồng JSON của `quiz` và `random-picker`

### Widget `quiz` (4 dạng: `mcq`, `tf`, `fill`, `cloze`)

| Trường | Kiểu | Áp dụng | Ý nghĩa |
|---|---|---|---|
| `type` | `"mcq" \| "tf" \| "fill" \| "cloze"` | Tất cả | Loại câu hỏi — mặc định `"mcq"` nếu bỏ qua |
| `question` | `string` | Tất cả | Nội dung câu hỏi (với `cloze`, dùng `{{blank}}` đánh dấu từng ô điền khuyết theo đúng thứ tự `blanks[]`) |
| `options` | `string[]` | `mcq`, `tf` | Danh sách lựa chọn (`tf` mặc định `["Đúng", "Sai"]` / `["True", "False"]`) |
| `correct` | `number \| boolean \| string` | `mcq`, `tf`, `fill` | Chỉ số `0`-based (`mcq`/`tf`), `true`/`false` (`tf`), hoặc đáp án chuẩn (`fill`) |
| `answers` | `string[]` | `fill` | Danh sách các biến thể đáp án đúng (không phân biệt hoa/thường và khoảng trắng thừa) |
| `blanks` | `object[]` | `cloze` | Mảng cấu hình từng ô `{{blank}}`: `{"answers": ["..."], "tolerance": 0.05}` (mỗi phần tử khớp một `{{blank}}`) |
| `tolerance` | `number` (tùy chọn) | `fill`, `cloze` | Sai số số học cho phép (`\|x - expected\| <= tolerance`), áp dụng ở cấp câu hỏi hoặc trên từng phần tử `blanks[i]` |
| `placeholder` | `string` | `fill`, `cloze` | Gợi ý trong ô nhập (tự mặc định theo `<html lang>`) |
| `explanation` | `string` | Tất cả | Giải thích ngắn hiển thị sau khi trả lời hoặc nhấn phím `R` |
| `verify` | `object` (tùy chọn) | Tất cả | Metadata để `scripts/check_logic.mjs` tự kiểm chứng đáp án (`kind`: `formula`, `gate`, `radix`, `expr`, `kmap`, `ff`) |

```html
<!-- Điền khuyết nhiều chỗ trống (cloze) -->
<div data-widget="quiz" data-config='{
  "type": "cloze",
  "question": "Khi giá hàng hóa {{blank}}, lượng cầu thường {{blank}} theo quy luật cầu.",
  "blanks": [{"answers": ["tăng", "tang"]}, {"answers": ["giảm", "giam"]}],
  "explanation": "Quy luật cầu phản ánh quan hệ nghịch biến giữa giá và lượng cầu."
}'></div>

<!-- Điền đáp án số kèm sai số và verify.kind="formula" -->
<div data-widget="quiz" data-config='{
  "type": "fill",
  "question": "Calculate the period \\(T = 2\\pi\\sqrt{m/k}\\) for \\(m = 1\\text{ kg}, k = 16\\text{ N/m}\\) (in s):",
  "correct": "1.57",
  "answers": ["1.57", "1.571"],
  "tolerance": 0.05,
  "verify": {"kind": "formula", "expr": "2*pi*sqrt(m/k)", "vars": {"m": 1, "k": 16}, "tolerance": 0.02},
  "explanation": "Angular frequency \\(\\omega = 4\\text{ rad/s}\\), so \\(T = 2\\pi/4 \\approx 1.57\\text{ s}\\)."
}'></div>
```

### Quy ước kiểm chứng tự động (`quiz.verify` & `data-verify-expr`)

- **`quiz.verify` (6 loại `kind` cho `scripts/check_logic.mjs`):**
  - `formula` (mọi môn định lượng): `{"kind": "formula", "expr": "2*pi*sqrt(m/k)", "vars": {"m": 1, "k": 16}, "tolerance": 0.02}` (tính bằng bộ phân tích an toàn không dùng `eval` và đối chiếu với `correct`/`answers`/`expected`).
  - `gate`, `radix`, `expr`, `kmap`, `ff` (gói `dtso`): kiểm chứng cổng logic, chuyển hệ đếm, biểu thức Boolean, K-map (SOP/POS) và 5 loại Flip-Flop (`RS-NOR`/`RS`, `RS-NAND`, `D`, `JK`, `T`).
- **`data-verify-expr` trên bảng chân lý tĩnh:** gắn vào `<table class="truth-table" data-verify-expr="!(A * B)">` để `scripts/check_logic.mjs` đối chiếu từng hàng nhị phân.

### Widget `random-picker` & Giao diện song ngữ (`vi` / `en`)

Hỗ trợ hai chế độ chọn ngẫu nhiên **không lặp lại** cho tới khi bấm **Đặt lại / Reset**:

```html
<!-- Chế độ 1: Quay số theo sĩ số (mặc định max = 23) -->
<div data-widget="random-picker" data-config='{"max": 23}'></div>

<!-- Chế độ 2: Chọn ngẫu nhiên theo danh sách nhóm / chủ đề (items[] + label) -->
<div data-widget="random-picker" data-config='{
  "items": ["Nhóm 1", "Nhóm 2", "Nhóm 3", "Nhóm 4"],
  "label": "Chọn nhóm trình bày thảo luận"
}'></div>
```

Toàn bộ nhãn giao diện tự động đồng bộ Tiếng Việt (`lang="vi"`) hoặc Tiếng Anh (`lang="en"`) qua `EduWidgets.i18n` dựa trên `<html lang>` (khai báo ở `@@META@@`).

## 4. Hợp đồng 4 Widget Phổ quát (Universal Pack v6.0.0)

### 4.1. `diagram-hotspot` (Kiến trúc Slot-Content)

Đặt trực tiếp `<svg>` nội tuyến (dùng biến CSS) hoặc `<img class="diagram-img" ...>` **bên trong** thẻ `<div data-widget="diagram-hotspot" ...> ... </div>`, **không** nhúng SVG/URL ảnh vào trong JSON `data-config`:

```html
<div data-widget="diagram-hotspot" data-config='{
  "mode": "explore",
  "title": "Khám phá điểm cân bằng và tổn thất vô ích",
  "hotspots": [
    {"id": "eq", "x": 47, "y": 50, "label": "Điểm cân bằng E*", "detail": "Giao điểm cung và cầu tự do."}
  ]
}'>
  <svg viewBox="0 0 640 300" role="img" aria-label="Đồ thị cung cầu" style="width:100%;max-height:290px;display:block">
    <!-- Nội dung SVG dùng biến CSS: var(--accent), var(--bg-card), var(--text-primary) -->
  </svg>
</div>
```

- `mode`: `"explore"` (bấm điểm nóng đọc giải thích) hoặc `"quiz"` (tự kiểm tra xác định vị trí đúng).
- `hotspots`: mỗi mục gồm `id` duy nhất, tọa độ phần trăm `x`, `y` nằm trong `[0, 100]`, `label` và `detail`.

### 4.2. `match-order` (Ghép cặp & Sắp xếp trình tự)

```html
<!-- Chế độ ghép cặp (mode: "match") -->
<div data-widget="match-order" data-config='{
  "mode": "match",
  "title": "Ghép cặp chế tài với điều kiện áp dụng",
  "pairs": [
    {"left": "Phạt vi phạm", "right": "Cần có thỏa thuận trước trong hợp đồng"},
    {"left": "Bồi thường thiệt hại", "right": "Cần chứng minh tổn thất thực tế"}
  ],
  "explanation": "Phạt vi phạm dựa trên thỏa thuận; bồi thường dựa trên thiệt hại thực tế."
}'></div>

<!-- Chế độ sắp xếp trình tự (mode: "order") -->
<div data-widget="match-order" data-config='{
  "mode": "order",
  "title": "Sắp xếp 3 bước phân tích cú sốc thị trường",
  "items": ["Xác định đường dịch chuyển", "Xác định hướng dịch chuyển", "Đối chiếu P* và Q* mới"],
  "explanation": "Thực hiện đúng trình tự giúp tách biến nội sinh và ngoại sinh."
}'></div>
```

### 4.3. `branching-scenario` (Tình huống rẽ nhánh ra quyết định)

```html
<div data-widget="branching-scenario" data-config='{
  "title": "Xử lý chào hàng có thời hạn",
  "start": "s1",
  "nodes": {
    "s1": {
      "text": "Đối tác trả lời chấp nhận nhưng sửa điều kiện thanh toán.",
      "badge": "Tình huống",
      "choices": [
        {"label": "Coi là đề nghị mới (Đ.392)", "next": "ok", "feedback": "Chính xác theo BLDS 2015."},
        {"label": "Coi hợp đồng đã giao kết", "next": "risk", "feedback": "Sai điều kiện gương soi."}
      ]
    },
    "ok": {"text": "Tư vấn chuẩn xác, bảo toàn quyền quyết định.", "outcome": "optimal"},
    "risk": {"text": "Rủi ro thua kiện do áp đặt hợp đồng vô căn cứ.", "outcome": "risk"}
  }
}'></div>
```

- `outcome` hợp lệ tại nút kết thúc: `"optimal"`, `"acceptable"`, `"risk"`, `"end"`. Mọi `choice.next` phải tồn tại trong `nodes`, không tạo nút cô lập và phải có ít nhất 1 nút `outcome` tới được từ `start`.

### 4.4. `parametric-plot` (Đồ thị tham số toán học an toàn)

- Tính biểu thức qua bộ phân tích đệ quy an toàn `EduMathExpr` (**tuyệt đối không dùng `eval`**, không truy cập biến toàn cục JS).
- Danh sách hàm/hằng cho phép: `pi`, `e`, `+`, `-`, `*`, `/`, `^`, `sin`, `cos`, `tan`, `exp`, `ln`, `log10`, `sqrt`, `abs`, `min`, `max`, `floor`, `ceil`, `round`, `pow`. Biến trục hoành trong `curves[].expr` luôn là `x`.

```html
<div data-widget="parametric-plot" data-config='{
  "title": "Dịch chuyển cân bằng Cung – Cầu",
  "xRange": [0, 20], "yRange": [0, 125], "xLabel": "Q", "yLabel": "P",
  "params": [{"name": "a", "label": "Sức cầu (a)", "min": 60, "max": 120, "step": 6, "value": 90, "unit": ""}],
  "curves": [
    {"expr": "max(0, a - 4*x)", "label": "Đường cầu (D)", "color": "accent"},
    {"expr": "18 + 2*x", "label": "Đường cung (S)", "color": "accent2"}
  ],
  "markers": [{"xExpr": "(a - 18)/6", "yExpr": "18 + 2*((a - 18)/6)", "label": "E*", "color": "signal1"}],
  "readout": [
    {"label": "Q*", "expr": "(a - 18)/6", "decimals": 1},
    {"label": "P*", "expr": "18 + 2*((a - 18)/6)", "decimals": 1}
  ]
}'></div>
```

## 5. Công thức toán (KaTeX offline) & dấu đảo Boolean

- KaTeX đã nhúng offline trong `templates/deck.html`, tự render delimiter nội tuyến `\( ... \)` và khối `$$ ... $$` (và được tự động cắt bỏ hoàn toàn với các bài giảng không dùng công thức toán để giữ tệp nhỏ gọn).
- Bên trong chuỗi JSON `data-config`, nhân đôi dấu gạch chéo ngược (`\\(`, `\\bar{A}`) để JSON hợp lệ sau khi parse.
- Với biểu thức Boolean ngắn trong HTML thuần, dùng `<span class="over">A</span>` (lớp `.over` có `line-height: 1.35` giúp gạch phủ định không đè lên dòng trên).

## 6. Nhúng hình ảnh, `.diagram-img`, `replaced-image` & Logo đơn vị (`.deck-logo`)

- Đặt ảnh trích xuất từ `scripts/extract_source.py` theo quy ước `slide-NN-img-MM.<ext>` (hoặc đường dẫn tương đối cục bộ như `work/images/cau1.png`, giữ nguyên ảnh động `.gif` mô phỏng Proteus); `scripts/build.mjs` tự đọc và chuyển sang `data:image/...;base64,...` khi đóng gói (riêng `build_web.py` và `merge.html` tự khớp cả tên gốc `imageN.<ext>`, bí danh `slide-NN-img-MM.<ext>` và fallback đuôi ảnh không mơ hồ).
- Không tự gõ tay chuỗi base64 trong tệp nội dung vì dễ cắt cụt hoặc sai mã hóa; không dùng URL `http://`/`https://` vì máy chiếu không có Internet.
- Với ảnh sơ đồ nét đen nền trong suốt, dùng lớp có sẵn **`.diagram-img`** trong `runtime/css/theme.css` (không viết mã màu hex trong inline `style="..."`):

```html
<img class="diagram-img" src="work/images/cau1.png" alt="Sơ đồ mạch hạn biên trên dùng diode và nguồn E">
```

- **Thay thế ảnh nguồn bằng widget (`<!-- replaced-image: ... -->`):** khi một hình tĩnh trong PPTX (đã liệt kê trong `outline.json`) được thay bằng widget tương tác, ghi chú thích HTML ngay trong `<section>` tương ứng để `validate.mjs --outline outline.json --strict` ghi nhận đủ 100% ảnh nguồn:

```html
<!-- replaced-image: slide-08-img-01.png (thay bảng chân lý tĩnh bằng widget truth-table + gate-simulator NAND) -->
```

- **Logo đơn vị (`.deck-logo`, tương thích ngược `.hvhq-logo`):** cố định góc trên trái (cao `52px`), chỉ hiển thị và dành vùng đệm tiêu đề `<h2>` khi kích hoạt `body.has-deck-logo` (qua `"logo": "hvhq"` hoặc đường dẫn ảnh trong `@@META@@`); khi `"logo": "none"`, tiêu đề `<h2>` tự mở rộng sát lề trái. Không lặp lại thẻ logo trong từng `<section>`.

## 7. Bảng CSS Token (không hardcode mã màu hex)

Dùng biến CSS từ `runtime/css/theme.css` để giao diện tự thích ứng khi chuyển Sáng/Tối:

| Biến CSS | Vai trò |
|---|---|
| `--bg-primary`, `--bg-secondary`, `--bg-card` | Nền slide, nền ô nhập/bảng, nền thẻ nội dung |
| `--text-primary`, `--text-secondary` | Chữ chính (đạt WCAG AAA), chữ chú thích phụ |
| `--accent`, `--accent-dim`, `--accent2` | Nhấn tiêu đề/viền chính, tiêu đề cấp 3, cảnh báo/nút xung nhịp |
| `--signal-0`, `--signal-1` | Trạng thái mức `0`/rủi ro (đỏ) và mức `1`/tối ưu (xanh lá) |
| `--quiz-correct`, `--quiz-wrong` | Phản hồi đúng/sai trong quiz và bài tập |
| `--border-color`, `--radius` | Viền thẻ/bảng và bo góc đồng nhất (`6px`) |

Lớp bố cục & hình ảnh sẵn có: `.slide-center`, `.justify-list`, `.diagram-img`, `.columns`, `.column`, `.column-30`/`.column-40`/`.column-50`/`.column-60`/`.column-70`, `.subtitle`, `.hint`, `.alert`, `.fg-accent`, `.fg-accent2`, `.fg-red`, `.fg-green`, `.fg-muted`.

## 8. Ghi chú giảng viên & Trợ năng (Accessibility)

- Đặt `<aside class="notes">...</aside>` ở cuối mỗi `<section>` với gợi ý lời giảng, câu hỏi tương tác và lưu ý chuyển slide (phím `S` mở Speaker View).
- Giữ chiều cao thực tế từng slide ở cỡ chữ chuẩn `28px` không vượt `720px` (tối đa 3–5 ý gọn hoặc tách 2 cột; không nhồi thêm văn bản dài lên cùng slide có widget lớn).
- Gán `alt` mô tả rõ ý nghĩa kỹ thuật cho mọi thẻ `<img>` và `role="img" aria-label="..."` cho `<svg>`.
- Không truyền đạt trạng thái chỉ bằng màu sắc: luôn đi kèm ký hiệu `0`/`1`, `✓`/`✗` hoặc nhãn chữ.
- Đảm bảo điều hướng bàn phím đầy đủ: `Tab` + `Enter`/`Space` chọn đáp án, `M` mở Menu, `B` bảng đen, `C` bút ghi chú, `R` mở nhanh đáp án quiz.
