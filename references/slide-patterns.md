# Mẫu Slide Chuẩn (12 Slide Patterns)

12 mẫu `<section>` sao chép trực tiếp vào khối `@@SLIDES@@`. Mọi widget dùng cú pháp thống nhất `data-widget` + `data-config` (`references/authoring-contract.md`), dùng lớp có sẵn (`.card-box`, `.card-accent`, `.table-wrap`, `.diagram-img`, `.svg-diagram`) cùng biến CSS (không hardcode mã màu hex trong inline `style="..."`), tuân thủ `references/pedagogy-general.md` và `references/widget-catalog.md`.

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
  <!-- Chế độ 1 (mặc định đa môn): chọn theo danh sách nhóm / chủ đề không lặp -->
  <div data-widget="random-picker" data-config='{"items": ["Nhóm 1", "Nhóm 2", "Nhóm 3", "Nhóm 4"], "label": "Chọn nhóm trình bày"}'></div>
  <aside class="notes">Cho các nhóm trao đổi 2 phút rồi quay chọn ngẫu nhiên không lặp.</aside>
</section>
```

> **Chế độ quay số sĩ số (KTBC):** Thay bằng `<div data-widget="random-picker" data-config='{"max": 23}'></div>` để gọi ngẫu nhiên theo số thứ tự học viên từ `1` tới `max`.

## 3. Kiểm tra nhanh / Quiz tương tác (`mcq`, `tf`, `fill` + `tolerance`)

Mỗi `<section>` đặt **tối đa 1 quiz** (có thể chèn thêm `<img class="diagram-img" src="diagram.png" alt="...">` phía trên hoặc ở cột bên khi cần hỏi theo hình):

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

Hai biến thể `tf` (Đúng/Sai tự bản địa hóa `vi`/`en`) và `fill` kèm sai số số học `tolerance`:

```html
<!-- Đúng / Sai (tf) -->
<div data-widget="quiz" data-config='{
  "type": "tf",
  "question": "Nhận định này luôn đúng trong điều kiện tiêu chuẩn.",
  "correct": true,
  "explanation": "Giải thích ngắn gọn cơ sở khẳng định Đúng hoặc Sai."
}'></div>

<!-- Điền đáp án số kèm sai số cho phép (tolerance) cho STEM / Kinh tế -->
<div data-widget="quiz" data-config='{
  "type": "fill",
  "question": "Tính giá trị kết quả bài toán (làm tròn 2 chữ số thập phân):",
  "correct": "1.57",
  "answers": ["1.57", "1.571"],
  "tolerance": 0.05,
  "placeholder": "Nhập giá trị (VD: 1.57)...",
  "explanation": "Áp dụng công thức chuẩn để suy ra kết quả ≈ 1.57."
}'></div>
```

## 4. Mục tiêu bài học (`.justify-list`)

```html
<section>
  <h2>MỤC TIÊU BÀI HỌC</h2>
  <div class="justify-list" style="max-width:980px;margin:0 auto;">
    <p class="fragment fade-up"><strong class="fg-accent">Sau buổi học, người học có khả năng:</strong></p>
    <ul>
      <li class="fragment fade-up"><strong>Trình bày</strong> khái niệm nền tảng, phạm vi áp dụng và các tham số đặc trưng của bài học.</li>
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

Với bài giảng không cần công thức toán học (như Lịch sử, Luật, Ngoại ngữ), bỏ qua delimiter `\( ... \)` / `$$ ... $$` để hệ thống tự cắt bỏ gói KaTeX giữ tệp gọn nhẹ.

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

Ưu tiên vẽ sơ đồ SVG nội tuyến dùng biến CSS (`var(--bg-card)`, `var(--accent)`, `var(--text-primary)`) hoặc dùng `<img class="diagram-img" src="diagram.png" alt="...">` cho ảnh trích xuất từ giáo án gốc:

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
      <!-- Hoặc thay bằng ảnh nguồn: <img class="diagram-img" src="diagram.png" alt="Mô tả ảnh sơ đồ"> -->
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

## Mẫu chuyên ngành: Điện tử số (DTSo Pack — chỉ nạp khi giảng Điện tử số)

Các mẫu 9, 10, 11 dưới đây sử dụng gói widget `dtso` (chỉ tự động nạp khi có widget Điện tử số; các môn khác không nạp phần này để giữ tệp HTML gọn nhẹ).

### 9. Slide mô phỏng phần tử logic cơ bản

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

### 10. Slide Bìa Karnaugh / Mạch tổ hợp / Hệ tuần tự

```html
<!-- Mẫu A: Bìa Karnaugh tương tác (indexing mặc định "gray", có thể đặt "binary" khi giảng dẫn nhập) -->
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

### 11. Slide bài tập đơn Điện tử số (tối đa 1 bài tập/slide)

Đặt duy nhất **1 widget bài tập** (`conversion-exercise`, `tt-exercise` hoặc `td-exercise`) trên mỗi `<section>` để tránh tụt màn hình khi tăng cỡ chữ lên 56px:

```html
<!-- Dạng kéo-thả có sẵn chip đáp án (chuyển đổi hệ đếm / mã Gray) -->
<section>
  <h2>Bài tập: Chuyển Binary → Gray (Kéo – thả)</h2>
  <p class="hint">Kéo các bit 0/1 vào đúng vị trí mã Gray rồi bấm Kiểm tra</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2gray", "value": "110100", "mode": "drag"}'></div>
  <aside class="notes">Mỗi slide chỉ đặt 1 bài tập để không bị tụt màn hình khi tăng cỡ chữ.</aside>
</section>

<!-- Dạng điền trực tiếp khi cần luyện tính toán -->
<section>
  <h2>Bài tập: Chuyển Nhị phân → Hex (Điền đáp án)</h2>
  <p class="hint">Nhóm 4 bit từ phải sang trái và điền chữ số thập lục phân</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2hex", "value": "101111001010", "mode": "input"}'></div>
  <aside class="notes">Yêu cầu học viên đọc nhóm 4 bit trước khi điền kết quả.</aside>
</section>

<!-- Dạng hoàn thiện giản đồ xung (td-exercise) — tương tự dùng tt-exercise cho bảng trạng thái -->
<section>
  <h2>Bài tập: Hoàn thiện giản đồ xung cổng NAND</h2>
  <p class="hint">Kéo thả (hoặc bấm chọn) mức 0/1 vào 4 mốc thời gian ngõ ra Y rồi bấm Kiểm tra</p>
  <div data-widget="td-exercise" data-config='{"gate": "NAND"}'></div>
  <aside class="notes">Cho học viên đối chiếu từng cặp xung A, B theo từng chu kỳ trước khi bấm Kiểm tra.</aside>
</section>
```

---

## 12. Slide Tổng kết & Hướng dẫn tự học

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
