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
