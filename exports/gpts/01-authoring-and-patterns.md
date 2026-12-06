# Authoring Contract & Slide Patterns (v6.0.0)

> Tự động đóng gói từ nguồn chuẩn Interactive Slides v6.0.0. Không chỉnh sửa tay.
---

# Hợp đồng soạn thảo nội dung (Authoring Contract)

Tài liệu này quy định cấu trúc tệp nội dung đầu vào cho trình ghép slide (`merge.html` / `TEMPLATE-offline.html`), cú pháp widget hợp nhất, hợp đồng tự kiểm chứng toán học, bộ 4 widget phổ quát v6.0.0, công thức toán, hình ảnh, CSS token và yêu cầu trợ năng.

## 1. Cấu trúc marker chuẩn (3–4 phần)

Bộ build đọc một tệp nội dung gồm tối đa 4 marker và ghép vào khung `TEMPLATE-offline.html`:

- `@@META@@` (tùy chọn): đối tượng JSON cấu hình ngôn ngữ, hồ sơ sư phạm, gói widget và logo đơn vị:
  - `lang`: `"vi"` (mặc định) hoặc `"en"` — gắn vào `<html lang="...">` để `EduWidgets.i18n` tự động Việt hóa/Anh hóa giao diện thanh công cụ, nhãn `quiz`, đáp án mặc định `tf` (`Đúng`/`Sai` vs `True`/`False`), `random-picker` và các widget phổ quát.
  - `profile`: `"general"` (đa môn phổ quát) hoặc `"hvhq"` (chuẩn 8 chặng Học viện Hải quân).
  - `packs`: `["auto"]` (mặc định tự động cắt gọn KaTeX, gói phổ quát `universal` và pack chuyên ngành `dtso` theo nội dung) hoặc danh sách tường minh như `["core"]`, `["core", "universal"]`, `["core", "katex", "universal"]`, `["core", "katex", "dtso"]`.
  - `logo`: `"none"` (không hiện logo góc trái, tiêu đề `<h2>` trải rộng toàn khung), `"hvhq"` (logo HVHQ mặc định), hoặc đường dẫn tệp ảnh logo cục bộ.
- `@@TITLE@@` (bắt buộc): tiêu đề bài giảng đưa vào thẻ `<title>`.
- `@@THEME_OVERRIDE@@` (tùy chọn): đoạn CSS chỉ ghi đè biến màu thực sự tồn tại trong bộ CSS giao diện chuẩn của template (ví dụ `--accent`, `--bg-primary`), giữ nguyên độ tương phản WCAG giữa nền và chữ.
- `@@SLIDES@@` (bắt buộc): danh sách các thẻ `<section>...</section>` của bài giảng.

Không khai báo `@@QUIZ_ENGINE@@` và không chèn `<script>`, `<iframe>`, thuộc tính sự kiện `on*=` hoặc URL `http://`/`https://` (kể cả trong CSS `url(...)`) vì `TEMPLATE-offline.html` đã nhúng sẵn runtime offline (Reveal.js 5.2, Chalkboard, CustomControls, Menu, Notes, biểu tượng SVG nội tuyến, Toolbar, `EduWidgets.i18n`, QuizEngine, RandomPicker cùng các gói KaTeX, `universal` và `dtso` được tự động cắt gọn khi không sử dụng); các thẻ/URL cấm sẽ bị chặn bởi kiểm định chất lượng slide, `build_web.py` và `merge.html`.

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

Xem đầy đủ schema JSON và ví dụ cấu hình của 23 widget tại `03-widget-catalog.md` (đính kèm trong Knowledge).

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
| `verify` | `object` (tùy chọn) | Tất cả | Metadata tùy chọn hỗ trợ kiểm chứng toán học đáp án (`kind`: `formula`, `gate`, `radix`, `expr`, `kmap`, `ff`) |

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

- **`quiz.verify` (6 loại `kind` hỗ trợ kiểm chứng toán học):**
  - `formula` (mọi môn định lượng): `{"kind": "formula", "expr": "2*pi*sqrt(m/k)", "vars": {"m": 1, "k": 16}, "tolerance": 0.02}` (tính bằng bộ phân tích an toàn không dùng `eval` và đối chiếu với `correct`/`answers`/`expected`).
  - `gate`, `radix`, `expr`, `kmap`, `ff` (gói `dtso`): kiểm chứng cổng logic, chuyển hệ đếm, biểu thức Boolean, K-map (SOP/POS) và 5 loại Flip-Flop (`RS-NOR`/`RS`, `RS-NAND`, `D`, `JK`, `T`).
- **`data-verify-expr` trên bảng chân lý tĩnh:** gắn vào `<table class="truth-table" data-verify-expr="!(A * B)">` để đối chiếu kiểm chứng từng hàng nhị phân.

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

- KaTeX đã nhúng offline trong `TEMPLATE-offline.html`, tự render delimiter nội tuyến `\( ... \)` và khối `$$ ... $$` (và được tự động cắt bỏ hoàn toàn với các bài giảng không dùng công thức toán để giữ tệp nhỏ gọn).
- Bên trong chuỗi JSON `data-config`, nhân đôi dấu gạch chéo ngược (`\\(`, `\\bar{A}`) để JSON hợp lệ sau khi parse.
- Với biểu thức Boolean ngắn trong HTML thuần, dùng `<span class="over">A</span>` (lớp `.over` có `line-height: 1.35` giúp gạch phủ định không đè lên dòng trên).

## 6. Nhúng hình ảnh, `.diagram-img`, `replaced-image` & Logo đơn vị (`.deck-logo`)

- Khi bài gốc `.pptx` có hình ảnh, giữ nguyên tên tệp ảnh (ví dụ `image1.png` hoặc `slide-01-img-01.png`) trong `<img class="diagram-img" src="image1.png" alt="...">` để `build_web.py` (Python sandbox) hoặc `merge.html` tự nhúng base64 khi xuất.
- Không tự gõ tay chuỗi base64 trong tệp nội dung vì dễ cắt cụt hoặc sai mã hóa; không dùng URL `http://`/`https://` vì máy chiếu không có Internet.
- Với ảnh sơ đồ nét đen nền trong suốt, dùng lớp có sẵn **`.diagram-img`** trong bộ CSS giao diện chuẩn của template (không viết mã màu hex trong inline `style="..."`):

```html
<img class="diagram-img" src="cau1.png" alt="Sơ đồ mạch hạn biên trên dùng diode và nguồn E">
```

- **Thay thế ảnh nguồn bằng widget (`<!-- replaced-image: ... -->`):** khi một hình tĩnh trong PPTX được thay bằng widget tương tác, ghi chú thích HTML ngay trong `<section>` tương ứng để ghi nhận đủ 100% ảnh nguồn khi đối soát:

```html
<!-- replaced-image: slide-08-img-01.png (thay bảng chân lý tĩnh bằng widget truth-table + gate-simulator NAND) -->
```

- **Logo đơn vị (`.deck-logo`, tương thích ngược `.hvhq-logo`):** cố định góc trên trái (cao `52px`), chỉ hiển thị và dành vùng đệm tiêu đề `<h2>` khi kích hoạt `body.has-deck-logo` (qua `"logo": "hvhq"` hoặc đường dẫn ảnh trong `@@META@@`); khi `"logo": "none"`, tiêu đề `<h2>` tự mở rộng sát lề trái. Không lặp lại thẻ logo trong từng `<section>`.

## 7. Bảng CSS Token (không hardcode mã màu hex)

Dùng bộ biến CSS chuẩn của template để giao diện tự thích ứng khi chuyển Sáng/Tối:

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

---

# Mẫu Slide Chuẩn (16 Slide Patterns)

16 mẫu `<section>` sao chép trực tiếp vào khối `@@SLIDES@@`. Mọi widget dùng cú pháp thống nhất `data-widget` + `data-config` (`references/authoring-contract.md`), dùng lớp có sẵn (`.card-box`, `.card-accent`, `.table-wrap`, `.diagram-img`, `.svg-diagram`) cùng biến CSS (không hardcode mã màu hex trong inline `style="..."`), giữ chiều cao `≤ 720px` ở `28px`, tuân thủ `references/pedagogy-general.md` và `references/widget-catalog.md`.

## 1. Bìa bài giảng (Title Slide — Đa môn & Ghi chú HVHQ)

```html
<section class="slide-center">
  <p class="fg-accent" style="font-weight:600;letter-spacing:0.06em;">MÔN HỌC &bull; CHƯƠNG / HỌC PHẦN</p>
  <h1 style="margin-top:0.35em;">TÊN BÀI GIẢNG TRỌNG TÂM</h1>
  <p class="subtitle">Chủ đề chính &bull; Tuần / Tiết giảng dạy</p>
  <p class="hint">Phím mũi tên chuyển slide &bull; M mục lục &bull; B bảng đen &bull; C bút vẽ &bull; S ghi chú &bull; R hiện đáp án</p>
  <aside class="notes">Chào lớp, nêu câu hỏi dẫn nhập gắn thực tế và giới thiệu cấu trúc buổi học.</aside>
</section>
```

> **Ghi chú hồ sơ HVHQ:** Khi giảng dạy theo chuẩn Học viện Hải quân (`"profile": "hvhq"` trong `@@META@@`), thêm hai dòng đơn vị `<h3 class="fg-muted" style="font-weight:400;">Học viện Hải quân — Khoa ...</h3>` và `<h4 class="fg-muted" style="font-weight:400;">Bộ môn ...</h4>` ngay trên `<h1>` (xem `references/pedagogy-hvhq.md`).

## 2. Chọn người / Nhóm trình bày (`random-picker` — `items[]` & `max`)

```html
<section class="slide-center">
  <h2>THẢO LUẬN NHÓM — CHỌN ĐẠI DIỆN TRÌNH BÀY</h2>
  <div class="card-accent" style="max-width:860px;text-align:left;">
    <p><strong class="fg-accent">Câu hỏi thảo luận:</strong> Nêu yếu tố quyết định và một ví dụ thực tiễn minh họa cho nội dung vừa học.</p>
  </div>
  <!-- Chế độ 1 (đa môn): chọn theo danh sách nhóm / chủ đề không lặp -->
  <div data-widget="random-picker" data-config='{"items": ["Nhóm 1", "Nhóm 2", "Nhóm 3", "Nhóm 4"], "label": "Chọn nhóm trình bày"}'></div>
  <aside class="notes">Cho các nhóm trao đổi 2 phút rồi quay chọn ngẫu nhiên không lặp.</aside>
</section>
```

> **Chế độ quay số sĩ số (KTBC):** Thay bằng `<div data-widget="random-picker" data-config='{"max": 23}'></div>` để gọi ngẫu nhiên theo số thứ tự học viên từ `1` tới `max`.

## 3. Kiểm tra nhanh / Quiz tương tác (`mcq`, `tf`, `fill`, `cloze` + `verify.kind="formula"`)

Mỗi `<section>` đặt **tối đa 1 quiz** với câu hỏi và phương án súc tích để vừa khung `≤ 720px` ở `28px`:

```html
<section>
  <h2>KIỂM TRA NHANH — TRẮC NGHIỆM</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Khẳng định nào mô tả đúng nhất cơ chế cốt lõi của hiện tượng đang xét?",
    "options": [
      "Phương án đúng cần học viên giải thích",
      "Phương án gây nhiễu hợp lý 1",
      "Phương án gây nhiễu hợp lý 2",
      "Phương án gây nhiễu hợp lý 3"
    ],
    "correct": 0,
    "explanation": "Giải thích ngắn gọn lý do phương án A đúng và chỉ ra điểm sai của các phương án nhiễu."
  }'></div>
  <aside class="notes">Gọi học viên trả lời trước; nhấn R để hiện nhanh đáp án và giải thích.</aside>
</section>
```

Ba biến thể `tf`, `fill` (kèm `tolerance` + `verify.kind="formula"`) và `cloze` (điền khuyết nhiều chỗ trống):

```html
<!-- Đúng / Sai (tf) -->
<div data-widget="quiz" data-config='{
  "type": "tf",
  "question": "Nhận định này luôn đúng trong điều kiện tiêu chuẩn.",
  "correct": true,
  "explanation": "Giải thích ngắn gọn cơ sở khẳng định Đúng hoặc Sai."
}'></div>

<!-- Điền đáp án số kèm sai số và verify.kind="formula" -->
<div data-widget="quiz" data-config='{
  "type": "fill",
  "question": "Calculate the period \\(T = 2\\pi\\sqrt{m/k}\\) for \\(m = 1\\text{ kg}, k = 16\\text{ N/m}\\):",
  "correct": "1.57",
  "answers": ["1.57", "1.571"],
  "tolerance": 0.05,
  "verify": {"kind": "formula", "expr": "2*pi*sqrt(m/k)", "vars": {"m": 1, "k": 16}, "tolerance": 0.02},
  "placeholder": "Nhập giá trị (VD: 1.57)...",
  "explanation": "T = 2π / √(16/1) ≈ 1.57 s."
}'></div>

<!-- Điền khuyết nhiều chỗ trống (cloze) -->
<div data-widget="quiz" data-config='{
  "type": "cloze",
  "question": "Khi giá hàng hóa {{blank}}, lượng cầu thường {{blank}} theo quy luật cầu.",
  "blanks": [{"answers": ["tăng", "tang"]}, {"answers": ["giảm", "giam"]}],
  "explanation": "Quy luật cầu phản ánh quan hệ nghịch biến giữa giá và lượng cầu."
}'></div>
```

## 4. Mục tiêu bài học (`.justify-list`)

```html
<section>
  <h2>MỤC TIÊU BÀI HỌC</h2>
  <div class="justify-list" style="max-width:980px;margin:0 auto;">
    <p class="fragment fade-up"><strong class="fg-accent">Sau buổi học, người học có khả năng:</strong></p>
    <ul>
      <li class="fragment fade-up"><strong>Trình bày</strong> khái niệm nền tảng, phạm vi áp dụng và các tham số đặc trưng.</li>
      <li class="fragment fade-up"><strong>Phân tích</strong> mối quan hệ nhân quả và điều kiện biên qua sơ đồ hoặc bảng đối chiếu.</li>
      <li class="fragment fade-up"><strong>Vận dụng</strong> phương pháp chuẩn để giải quyết tình huống định tính và bài toán thực hành.</li>
      <li class="fragment fade-up"><strong>Đánh giá</strong> kết quả, nhận diện sai số thường gặp và chủ động thảo luận nhóm.</li>
    </ul>
  </div>
  <aside class="notes">Nêu rõ 4 chuẩn đầu ra từ Nhớ/Hiểu đến Vận dụng/Đánh giá. Với hồ sơ HVHQ dùng tiêu đề MỤC ĐÍCH — YÊU CẦU (CĐR1–CĐR4).</aside>
</section>
```

## 5. Slide chuyển mục (Section Divider)

```html
<section class="slide-center">
  <p class="fg-accent" style="font-weight:600;letter-spacing:0.08em;">PHẦN 1</p>
  <h1>KHÁI NIỆM NỀN TẢNG &amp; MÔ HÌNH</h1>
  <div style="text-align:left;max-width:760px;margin-top:0.5em;">
    <p class="fragment fade-up">1. Bối cảnh và khái niệm cốt lõi</p>
    <p class="fragment fade-up">2. Cấu trúc, nguyên lý hoặc cơ chế hoạt động</p>
    <p class="fragment fade-up">3. Phân tích ví dụ minh họa</p>
    <p class="fragment fade-up">4. Kiểm tra nhanh và tổng kết</p>
  </div>
  <aside class="notes">Giới thiệu 4 tiểu mục chính; tách mỗi ý trên một dòng để giữ nhịp giảng thoáng.</aside>
</section>
```

## 6. Slide lý thuyết + `.card-accent` / `.card-box` + Fragment

```html
<section>
  <h2>Khái niệm cốt lõi &amp; Nguyên lý chung</h2>
  <div class="card-accent fragment fade-up">
    <p><strong class="fg-accent">Định nghĩa trọng tâm:</strong> Tóm tắt 1–2 câu ngắn gọn về bản chất đối tượng hoặc quy luật chính.</p>
  </div>
  <div class="card-box fragment fade-up">
    <p><strong class="fg-accent">Phạm vi &amp; điều kiện:</strong> Ghi rõ giả thiết áp dụng, giới hạn mô hình và ngoại lệ cần chú ý.</p>
  </div>
  <ul>
    <li class="fragment fade-up"><strong>Luận điểm 1:</strong> Tác động trực tiếp đến trạng thái hoặc kết quả đầu ra.</li>
    <li class="fragment fade-up"><strong>Luận điểm 2:</strong> Cách nhận biết dấu hiệu đúng và lỗi ngộ nhận phổ biến.</li>
    <li class="fragment fade-up"><strong>Ứng dụng thực tiễn:</strong> Ví dụ điển hình trong chuyên ngành giảng dạy.</li>
  </ul>
  <aside class="notes">Dừng sau mỗi ý fragment để đặt câu hỏi gợi mở trước khi chuyển sang minh họa trực quan.</aside>
</section>
```

## 7. Slide công thức & Định lượng (KaTeX — tùy chọn)

Với bài giảng không cần công thức toán học (như Lịch sử, Luật, Ngoại ngữ), bỏ qua hoàn toàn delimiter `\( ... \)` / `$$ ... $$` để hệ thống tự cắt bỏ gói KaTeX giữ tệp gọn nhẹ (`≤ 450 KB` core-only, `≤ 600 KB` kèm `universal`).

```html
<section>
  <h2>Phương trình đặc trưng &amp; Tham số</h2>
  <div class="card-box fragment fade-up" style="text-align:center;">
    $$y(t) = A \cdot f(\omega t + \varphi) \qquad ; \qquad T = \frac{2\pi}{\omega}$$
  </div>
  <div class="card-accent fragment fade-up">
    <p><strong class="fg-accent">Ý nghĩa tham số:</strong> \(A\) là biên độ cực đại, \(\omega\) là tần số góc và \(\varphi\) là pha ban đầu.</p>
    <p><strong class="fg-accent">Lưu ý thực hành:</strong> Kiểm tra đơn vị chuẩn trước khi thay số (với biểu thức Boolean có thể dùng thêm <code>&lt;span class="over"&gt;A&lt;/span&gt;</code>).</p>
  </div>
  <aside class="notes">Giải thích từng đại lượng và mối liên hệ định lượng trước khi cho lớp làm câu hỏi điền số.</aside>
</section>
```

## 8. Slide 2 cột Ảnh / SVG tương thích Sáng–Tối

```html
<section>
  <h2>Phân tích cấu trúc &amp; Cơ chế truyền dẫn</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-50" style="text-align:center;">
      <div class="card-box">
        <svg class="svg-diagram" viewBox="0 0 440 200" role="img" aria-label="Sơ đồ khối ba giai đoạn đầu vào xử lý và đầu ra">
          <rect x="16" y="64" width="110" height="72" rx="8" fill="var(--bg-primary)" stroke="var(--accent)" stroke-width="2.5" />
          <text x="71" y="105" text-anchor="middle" fill="var(--text-primary)" font-size="16" font-weight="700">Đầu vào</text>
          <line x1="126" y1="100" x2="162" y2="100" stroke="var(--accent)" stroke-width="3" />
          <rect x="166" y="64" width="110" height="72" rx="8" fill="var(--bg-primary)" stroke="var(--accent2)" stroke-width="2.5" />
          <text x="221" y="105" text-anchor="middle" fill="var(--text-primary)" font-size="16" font-weight="700">Xử lý</text>
          <line x1="276" y1="100" x2="312" y2="100" stroke="var(--accent)" stroke-width="3" />
          <rect x="316" y="64" width="108" height="72" rx="8" fill="var(--bg-primary)" stroke="var(--accent)" stroke-width="2.5" />
          <text x="370" y="105" text-anchor="middle" fill="var(--text-primary)" font-size="16" font-weight="700">Đầu ra</text>
        </svg>
        <p class="hint">Sơ đồ khối minh họa tương thích cả giao diện Sáng và Tối</p>
      </div>
    </div>
    <div class="column-50">
      <ul>
        <li class="fragment fade-up"><strong>Khối đầu vào:</strong> tiếp nhận tín hiệu, dữ liệu hoặc điều kiện biên ban đầu.</li>
        <li class="fragment fade-up"><strong>Khối xử lý:</strong> áp dụng quy luật, hàm biến đổi hoặc quy trình ra quyết định.</li>
        <li class="fragment fade-up"><strong>Khối đầu ra:</strong> trả kết quả đo kiểm và phản hồi điều chỉnh.</li>
      </ul>
    </div>
  </div>
  <aside class="notes">Chỉ từng khối trên sơ đồ bên trái khi giải thích các bước bên phải.</aside>
</section>
```

---

## Bộ 4 Mẫu Phổ quát (Universal Pack v6.0.0 — Đa môn)

### 9. Slide Khám phá / Kiểm tra Sơ đồ Điểm nóng (`diagram-hotspot`)

Đặt `<svg>` hoặc `<img class="diagram-img">` vào bên trong thẻ `<div data-widget="diagram-hotspot">`:

```html
<section>
  <h2>Khám phá cấu trúc — Sơ đồ Điểm nóng</h2>
  <div data-widget="diagram-hotspot" data-config='{
    "mode": "explore",
    "title": "Chọn từng điểm nóng trên sơ đồ để xem chú giải chi tiết",
    "hotspots": [
      {"id": "eq", "x": 50, "y": 50, "label": "Điểm cân bằng E*", "detail": "Giao điểm của đường cung và đường cầu."}
    ]
  }'>
    <svg viewBox="0 0 640 280" role="img" aria-label="Sơ đồ minh họa điểm cân bằng" style="width:100%;max-height:280px;display:block">
      <line x1="60" y1="240" x2="580" y2="240" stroke="var(--text-secondary)" stroke-width="2" />
      <line x1="60" y1="30" x2="60" y2="240" stroke="var(--text-secondary)" stroke-width="2" />
      <line x1="80" y1="50" x2="560" y2="230" stroke="var(--accent)" stroke-width="3" />
      <line x1="80" y1="230" x2="560" y2="50" stroke="var(--signal-1)" stroke-width="3" />
      <circle cx="320" cy="140" r="6" fill="var(--text-primary)" />
    </svg>
  </div>
  <aside class="notes">Chuyển sang "mode": "quiz" khi cần kiểm tra người học xác định đúng vị trí trên sơ đồ.</aside>
</section>
```

### 10. Slide Ghép cặp & Sắp xếp Trình tự (`match-order` — tối đa 1 bài tập/slide)

```html
<!-- Dạng ghép cặp (match) — hoặc dùng "mode": "order" kèm mảng "items" -->
<section>
  <h2>Thực hành — Ghép cặp Khái niệm &amp; Hệ quả</h2>
  <div data-widget="match-order" data-config='{
    "mode": "match",
    "title": "Ghép mỗi điều kiện bên trái với hệ quả tương ứng bên phải:",
    "pairs": [
      {"left": "Phạt vi phạm", "right": "Cần có thỏa thuận trước trong hợp đồng"},
      {"left": "Bồi thường thiệt hại", "right": "Phải chứng minh tổn thất thực tế"},
      {"left": "Hủy bỏ hợp đồng", "right": "Hoàn trả cho nhau những gì đã nhận"}
    ],
    "explanation": "Phạt dựa trên thỏa thuận; bồi thường dựa trên thiệt hại thực tế; hủy bỏ có hiệu lực hồi tố."
  }'></div>
  <aside class="notes">Giữ tối đa 3–4 cặp hoặc bước ngắn gọn để hiển thị thoáng ở 28px; không đặt thêm bài tập khác trên cùng slide.</aside>
</section>
```

### 11. Slide Tình huống Rẽ nhánh (`branching-scenario` — tối đa 1 bài tập/slide)

```html
<section>
  <h2>Tình huống mô phỏng — Ra quyết định Chuyên môn</h2>
  <div data-widget="branching-scenario" data-config='{
    "title": "Xử lý tình huống thực hành",
    "start": "s1",
    "nodes": {
      "s1": {
        "text": "Mô tả ngắn gọn tình huống mở đầu (2–3 câu).",
        "badge": "Bước 1",
        "choices": [
          {"label": "Phương án tối ưu", "next": "ok", "feedback": "Phân tích đúng nguyên tắc."},
          {"label": "Phương án rủi ro", "next": "risk", "feedback": "Gây hệ quả bất lợi."}
        ]
      },
      "ok": {"text": "Kết quả đạt chuẩn tối ưu.", "outcome": "optimal"},
      "risk": {"text": "Kết quả phát sinh rủi ro lớn.", "outcome": "risk"}
    }
  }'></div>
  <aside class="notes">Dẫn lớp thảo luận từng lựa chọn trước khi bấm nhánh tiếp theo.</aside>
</section>
```

### 12. Slide Đồ thị Tham số Tương tác (`parametric-plot`)

```html
<section>
  <h2>Mô phỏng tương tác — Tham số &amp; Đường cong</h2>
  <div data-widget="parametric-plot" data-config='{
    "title": "Mô hình Cung – Cầu: P_D = a - 5Q và P_S = 10 + 4Q",
    "xRange": [0, 16], "yRange": [0, 125], "xLabel": "Q", "yLabel": "P",
    "params": [{"name": "a", "label": "Sức cầu (a)", "min": 60, "max": 120, "step": 5, "value": 90, "unit": ""}],
    "curves": [
      {"expr": "max(0, a - 5*x)", "label": "Đường cầu (D)", "color": "accent"},
      {"expr": "10 + 4*x", "label": "Đường cung (S)", "color": "accent2"}
    ],
    "markers": [{"xExpr": "(a - 10)/9", "yExpr": "10 + 4*((a - 10)/9)", "label": "E*", "color": "signal1"}],
    "readout": [
      {"label": "Q*", "expr": "(a - 10)/9", "decimals": 1},
      {"label": "P*", "expr": "10 + 4*((a - 10)/9)", "decimals": 1}
    ]
  }'></div>
  <aside class="notes">Kéo thanh trượt để quan sát điểm cân bằng và các chỉ số readout cập nhật theo thời gian thực.</aside>
</section>
```

---

## Mẫu chuyên ngành: Điện tử số (DTSo Pack — chỉ nạp khi giảng Điện tử số)

Các mẫu 13, 14, 15 sử dụng gói widget `dtso` (chỉ tự động nạp khi có widget Điện tử số; các môn khác không nạp phần này để giữ tệp HTML gọn nhẹ).

### 13. Slide mô phỏng phần tử logic cơ bản

```html
<section>
  <h2>c. Phần tử NAND (Đảo – Và)</h2>
  <p class="mono">Y = <span class="over">A · B</span></p>
  <div style="display:flex;gap:1.2em;justify-content:center;align-items:flex-start;flex-wrap:wrap;">
    <div data-widget="gate-simulator" data-config='{"gate": "NAND", "inputs": 2}'></div>
    <div data-widget="truth-table" data-config='{"gate": "NAND", "hidden": true}'></div>
    <div data-widget="timing-diagram" data-config='{"gate": "NAND"}'></div>
  </div>
  <aside class="notes">Gọi học viên bấm thay đổi A, B để lập bảng trạng thái trước khi nhấn hiện bảng; sau đó chạy giản đồ xung từng mốc.</aside>
</section>
```

### 14. Slide Bìa Karnaugh / Mạch tổ hợp / Hệ tuần tự

```html
<!-- Mẫu A: Bìa Karnaugh tương tác (indexing mặc định "gray") -->
<section>
  <h2>Rút gọn hàm 3 biến bằng bìa Karnaugh</h2>
  <div data-widget="kmap" data-config='{"vars": 3, "minterms": [1, 3, 5, 7], "indexing": "gray"}'></div>
  <aside class="notes">Nhấn mạnh quy tắc khoanh nhóm 2^k ô lớn nhất có thể theo mã Gray.</aside>
</section>

<!-- Mẫu B: Mô phỏng Flip-Flop hoặc Bộ đếm -->
<section>
  <h2>Mô phỏng bộ đếm nhị phân 3 bit (Mod-8)</h2>
  <div data-widget="counter-simulator" data-config='{"bits": 3, "modulus": 8, "direction": "up", "start": 0, "end": 7}'></div>
  <aside class="notes">Bấm từng xung CLK để quan sát chu kỳ chia tần Q0, Q1, Q2 và trạng thái quay vòng.</aside>
</section>
```

### 15. Slide bài tập đơn Điện tử số (tối đa 1 bài tập/slide)

Đặt duy nhất **1 widget bài tập** (`conversion-exercise`, `tt-exercise` hoặc `td-exercise`) trên mỗi `<section>` để tránh tụt màn hình khi tăng cỡ chữ lên 56px:

```html
<section>
  <h2>Bài tập: Chuyển Binary → Gray (Kéo – thả)</h2>
  <p class="hint">Kéo các bit 0/1 vào đúng vị trí mã Gray rồi bấm Kiểm tra</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2gray", "value": "110100", "mode": "drag"}'></div>
  <aside class="notes">Mỗi slide chỉ đặt 1 bài tập để không bị tụt màn hình khi tăng cỡ chữ.</aside>
</section>
```

---

## 16. Slide Tổng kết & Hướng dẫn tự học

```html
<section>
  <h2>TỔNG KẾT &amp; HƯỚNG DẪN TỰ HỌC</h2>
  <div class="columns">
    <div class="column-50">
      <h3 class="fg-accent">Điểm cốt lõi cần nhớ</h3>
      <div class="card-accent fragment fade-up">
        <ul>
          <li>Khái niệm trọng tâm và nguyên lý nền tảng của bài học.</li>
          <li>Quy trình phân tích, tính toán hoặc xử lý tình huống chuẩn.</li>
          <li>Các lỗi thường gặp và cách tự kiểm chứng kết quả.</li>
        </ul>
      </div>
    </div>
    <div class="column-50">
      <h3 class="fg-accent">Câu hỏi ôn tập &amp; Chuẩn bị</h3>
      <div class="card-box fragment fade-up">
        <ol>
          <li>Hệ thống hóa kiến thức trọng tâm bằng sơ đồ hoặc bảng tóm tắt.</li>
          <li>Hoàn thành bài tập vận dụng và tình huống thảo luận theo nhóm.</li>
          <li>Đọc trước nội dung chương/bài tiếp theo trong giáo trình chính.</li>
        </ol>
      </div>
    </div>
  </div>
  <aside class="notes">Chốt lại 3 trọng tâm buổi học và giao câu hỏi chuẩn bị cho tiết sau.</aside>
</section>
```
