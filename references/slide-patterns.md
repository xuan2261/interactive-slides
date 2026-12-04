# Mẫu Slide Chuẩn (12 Slide Patterns v5.1)

12 mẫu `<section>` sao chép trực tiếp vào khối `@@SLIDES@@`. Mọi widget tuân thủ cú pháp `data-widget` + `data-config` (`references/authoring-contract.md`), dùng biến CSS/`class="diagram-img"` (không hardcode mã màu hex trong inline `style="..."`) và tra cứu đầy đủ tại `references/widget-catalog.md`.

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
    <img class="diagram-img" src="work/images/cau1.png" alt="Sơ đồ mạch hạn biên trên R-D"
         style="max-height:190px;">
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
      <img class="diagram-img" src="work/images/mux41.png" alt="Sơ đồ khối bộ dồn kênh 4 sang 1"
           style="max-height:360px;">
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

## 11. Slide bài tập đơn (tối đa 1 bài tập/slide)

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
