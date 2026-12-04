# Authoring Contract & Slide Patterns (v5)

> Tự động đóng gói từ nguồn chuẩn Interactive Slides v5 (`scripts/export_bundles.mjs`). Không chỉnh sửa tay.
---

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

---

# Mẫu Slide Chuẩn (12 Slide Patterns v5)

12 mẫu `<section>` sao chép trực tiếp vào khối `@@SLIDES@@`. Mọi widget tuân thủ cú pháp `data-widget` + `data-config` (`references/authoring-contract.md`) và bảng thuộc tính chi tiết tại `references/widget-catalog.md`.

## 1. Bìa bài giảng (HVHQ Title Slide)

```html
<section class="slide-center">
  <h3 class="fg-muted" style="font-weight:400;">Học viện Hải quân — Khoa Kỹ thuật Cơ sở</h3>
  <h4 class="fg-muted" style="font-weight:400;">Bộ môn Kỹ thuật Xung số - Vi xử lý</h4>
  <h1 style="margin-top:0.5em;">BÀI 2.1: ĐẠI SỐ LOGIC</h1>
  <p class="subtitle">Học phần: Kỹ thuật Xung số - Vi xử lý</p>
  <p class="hint">Phím mũi tên điều hướng &bull; M mở mục lục &bull; B bảng đen &bull; C bút vẽ</p>
  <aside class="notes">Chào lớp, giới thiệu tên bài giảng và vị trí trong chương 2.</aside>
</section>
```

## 2. Quay số chọn học viên (Random Picker)

```html
<section class="slide-center">
  <h2>CHỌN HỌC VIÊN KIỂM TRA BÀI CŨ</h2>
  <div data-widget="random-picker" data-config='{"max": 23}'></div>
  <aside class="notes">Chỉnh sĩ số nếu lớp thay đổi quân số; các số đã quay không lặp lại.</aside>
</section>
```

## 3. Kiểm tra bài cũ — 1 câu/slide (có hoặc không có ảnh)

```html
<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 1</h2>
  <div style="text-align:center;margin-bottom:0.4em;">
    <img src="work/images/cau1.png" alt="Sơ đồ mạch hạn biên trên R-D"
         style="max-height:190px;background:#fff;padding:8px;border-radius:var(--radius);">
  </div>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Mạch hạn biên trên hình thuộc loại nào?",
    "options": ["Hạn biên trên", "Hạn biên dưới", "Hạn biên hai phía", "Khuếch đại"],
    "correct": 0,
    "explanation": "Cấu trúc R-D nối tiếp với nguồn tham chiếu E đặt ngưỡng trên."
  }'></div>
  <aside class="notes">Gọi học viên vừa quay số trả lời; bấm R nếu cần hiện đáp án nhanh.</aside>
</section>
```

## 4. Mục đích – Yêu cầu theo CĐR1–4 (`.justify-list`)

```html
<section>
  <h2>MỤC ĐÍCH — YÊU CẦU (CĐR1–CĐR4)</h2>
  <div class="justify-list" style="max-width:980px;margin:0 auto;">
    <p class="fragment fade-up"><strong class="fg-accent">A. Mục đích:</strong> Trang bị kiến thức về hệ đếm, mã số, đại số logic và kỹ năng phân tích, thiết kế mạch số cơ bản.</p>
    <p class="fragment fade-up"><strong class="fg-accent">B. Yêu cầu đầu ra:</strong></p>
    <ul>
      <li class="fragment fade-up"><strong>CĐR1:</strong> Trình bày hệ đếm, mã số, định luật đại số logic và các phần tử cơ bản.</li>
      <li class="fragment fade-up"><strong>CĐR2:</strong> Rút gọn hàm logic bằng đại số và bìa Karnaugh; phân tích mạch số.</li>
      <li class="fragment fade-up"><strong>CĐR3:</strong> Mô phỏng và khảo sát vi mạch họ 74xx trên Proteus và phòng thực hành.</li>
      <li class="fragment fade-up"><strong>CĐR4:</strong> Chủ động làm bài tập, thảo luận nhóm và liên hệ thiết bị số thực tế.</li>
    </ul>
  </div>
  <aside class="notes">Nhấn mạnh mối liên hệ giữa mục tiêu bài học với phần thực hành IC.</aside>
</section>
```

## 5. Slide chuyển mục (Section Divider)

```html
<section class="slide-center">
  <p class="fg-accent" style="font-weight:600;letter-spacing:0.08em;">PHẦN 2.1</p>
  <h1>ĐẠI SỐ LOGIC &amp; PHẦN TỬ CƠ BẢN</h1>
  <div style="text-align:left;max-width:760px;margin-top:0.5em;">
    <p class="fragment fade-up">Các khái niệm, tính chất Đại số Logic</p>
    <p class="fragment fade-up">Phần tử logic cơ bản</p>
    <p class="fragment fade-up">Biểu diễn và rút gọn hàm logic</p>
    <p class="fragment fade-up">Bài tập vận dụng</p>
  </div>
  <aside class="notes">Tóm tắt 4 tiểu mục chính; mỗi ý sau dấu chấm phẩy đã tách dòng riêng.</aside>
</section>
```

## 6. Slide lý thuyết + Fragment

```html
<section>
  <h2>Khái niệm biến và hàm logic</h2>
  <div class="fragment fade-up" style="background:var(--bg-card);padding:0.7em 1em;border-radius:var(--radius);border-left:4px solid var(--accent);margin-bottom:0.5em;">
    <p><strong class="fg-accent">Biến logic:</strong> chỉ nhận hai giá trị rời rạc <strong class="fg-red">0</strong> (thấp) hoặc <strong class="fg-green">1</strong> (cao).</p>
  </div>
  <ul>
    <li class="fragment fade-up"><strong>Hàm logic:</strong> biểu diễn quan hệ ngõ ra \(Y = f(A, B, \dots)\) theo các biến vào.</li>
    <li class="fragment fade-up"><strong>Phép đảo (NOT):</strong> \(Y = \bar{A}\) — viết nhanh trong HTML: Y = <span class="over">A</span>.</li>
    <li class="fragment fade-up"><strong>Ứng dụng:</strong> mô tả trạng thái mạch tổ hợp và mạch tuần tự.</li>
  </ul>
  <aside class="notes">Dừng sau mỗi gạch đầu dòng để hỏi nhanh học viên về mức điện áp TTL.</aside>
</section>
```

## 7. Slide công thức (KaTeX + `.over`)

```html
<section>
  <h2>Định luật De Morgan &amp; Phương trình đặc trưng</h2>
  <div class="fragment fade-up" style="background:var(--bg-card);padding:0.8em 1em;border-radius:var(--radius);text-align:center;margin-bottom:0.5em;">
    $$\overline{A \cdot B} = \bar{A} + \bar{B} \qquad ; \qquad \overline{A + B} = \bar{A} \cdot \bar{B}$$
  </div>
  <div class="fragment fade-up" style="background:var(--bg-card);padding:0.7em 1em;border-radius:var(--radius);">
    <p><strong class="fg-accent">Chuyển đổi nhanh:</strong> đảo phép AND thành OR các biến đảo, ví dụ <span class="over">A · B</span> = <span class="over">A</span> + <span class="over">B</span>.</p>
    <p><strong class="fg-accent">Phương trình FF-RS:</strong> \(Q_{n+1} = S + \bar{R}Q_n\) với ràng buộc \(S \cdot R = 0\).</p>
  </div>
  <aside class="notes">Giải thích quy tắc "đứt gạch, đổi dấu" khi áp dụng định luật De Morgan.</aside>
</section>
```

## 8. Slide Ảnh + Văn bản 2 cột

```html
<section>
  <h2>Cấu trúc mạch dồn kênh (MUX 4→1)</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-50" style="text-align:center;">
      <img src="work/images/mux41.png" alt="Sơ đồ khối bộ dồn kênh 4 sang 1"
           style="max-height:360px;background:#fff;padding:8px;border-radius:var(--radius);">
      <p class="hint">Hình: Ký hiệu và đường chọn S1, S0 của MUX 4→1</p>
    </div>
    <div class="column-50">
      <ul>
        <li class="fragment fade-up">4 đường dữ liệu vào \(D_0 \dots D_3\), 2 đường chọn \(S_1, S_0\).</li>
        <li class="fragment fade-up">Tại mỗi tổ hợp \((S_1, S_0)\), chỉ một đường \(D_i\) nối ra ngõ ra \(Y\).</li>
        <li class="fragment fade-up">Dùng để thực hiện hàm logic 3 biến không cần rút gọn phức tạp.</li>
      </ul>
    </div>
  </div>
  <aside class="notes">Chỉ vào hai chân chọn S1, S0 trên sơ đồ và đối chiếu với bảng trạng thái.</aside>
</section>
```

## 9. Slide mô phỏng phần tử logic cơ bản

```html
<section>
  <h2>c. Phần tử NAND (Đảo – Và)</h2>
  <p style="font-family:monospace;">Y = <span class="over">A · B</span></p>
  <div style="display:flex;gap:1.2em;justify-content:center;align-items:flex-start;flex-wrap:wrap;">
    <div data-widget="gate-simulator" data-config='{"gate": "NAND", "inputs": 2}'></div>
    <div data-widget="truth-table" data-config='{"gate": "NAND", "hidden": true}'></div>
    <div data-widget="timing-diagram" data-config='{"gate": "NAND"}'></div>
  </div>
  <aside class="notes">Gọi học viên bấm thay đổi A, B để lập bảng trạng thái trước khi nhấn hiện bảng; sau đó chạy giản đồ xung từng mốc.</aside>
</section>
```

## 10. Slide Bìa Karnaugh / Mạch tổ hợp / Hệ tuần tự

```html
<!-- Mẫu A: Bìa Karnaugh tương tác -->
<section>
  <h2>Rút gọn hàm 3 biến bằng bìa Karnaugh</h2>
  <div data-widget="kmap" data-config='{"vars": 3, "minterms": [1, 3, 5, 7]}'></div>
  <aside class="notes">Nhấn mạnh quy tắc khoanh nhóm 2^k ô lớn nhất có thể.</aside>
</section>

<!-- Mẫu B: Mô phỏng Flip-Flop hoặc Bộ đếm -->
<section>
  <h2>Mô phỏng bộ đếm nhị phân 3 bit (Mod-8)</h2>
  <div data-widget="counter-simulator" data-config='{"bits": 3, "modulus": 8, "direction": "up", "start": 0, "end": 7}'></div>
  <aside class="notes">Bấm từng xung CLK để quan sát chu kỳ chia tần Q0, Q1, Q2 và trạng thái quay vòng.</aside>
</section>
```

## 11. Slide bài tập đơn (tối đa 1 bài tập/slide)

```html
<!-- Ưu tiên dạng kéo-thả có sẵn chip đáp án -->
<section>
  <h2>Bài tập: Chuyển Binary → Gray (Kéo – thả)</h2>
  <p class="hint">Kéo các bit 0/1 vào đúng vị trí mã Gray rồi bấm Kiểm tra</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2gray", "value": "110100", "mode": "drag"}'></div>
  <aside class="notes">Mỗi slide chỉ đặt 1 bài tập để không bị tụt màn hình khi tăng cỡ chữ.</aside>
</section>

<!-- Giữ nguyên dạng điền trực tiếp khi cần luyện tính toán -->
<section>
  <h2>Bài tập: Chuyển Nhị phân → Hex (Điền đáp án)</h2>
  <p class="hint">Nhóm 4 bit từ phải sang trái và điền chữ số thập lục phân</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2hex", "value": "101111001010", "mode": "input"}'></div>
  <aside class="notes">Yêu cầu học viên đọc nhóm 4 bit trước khi điền kết quả.</aside>
</section>
```

## 12. Slide Tổng kết & Hướng dẫn nghiên cứu

```html
<section>
  <h2>TỔNG KẾT &amp; HƯỚNG DẪN NGHIÊN CỨU</h2>
  <div class="columns">
    <div class="column-50">
      <h3 class="fg-accent">Câu hỏi ôn tập</h3>
      <ol>
        <li class="fragment fade-up">Phân biệt hệ đếm nhị phân, bát phân, thập lục phân và cách chuyển đổi.</li>
        <li class="fragment fade-up">Trình bày ký hiệu, bảng trạng thái và giản đồ xung 7 phần tử logic.</li>
        <li class="fragment fade-up">Nêu quy tắc chuyển đổi mọi phần tử từ NAND hoặc NOR.</li>
      </ol>
    </div>
    <div class="column-50">
      <h3 class="fg-accent">Phân nhóm tự học</h3>
      <div class="fragment fade-up" style="background:var(--bg-card);padding:0.7em 1em;border-radius:var(--radius);">
        <p><strong>Nhóm 1:</strong> Biểu diễn hàm logic bằng bảng trạng thái &amp; đại số.</p>
        <p><strong>Nhóm 2:</strong> Rút gọn hàm logic bằng bìa Karnaugh.</p>
        <p class="hint" style="margin-top:0.4em;">Tài liệu: Giáo trình Kỹ thuật Xung số - Vi xử lý; Sổ tay IC 74xx; Proteus.</p>
      </div>
    </div>
  </div>
  <aside class="notes">Chốt trọng tâm buổi học và giao câu hỏi chuẩn bị cho tiết sau.</aside>
</section>
```
