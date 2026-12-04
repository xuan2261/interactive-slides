@@TITLE@@
Bài 2.5: Hệ tuần tự — Flip-Flop và Bộ đếm
@@THEME_OVERRIDE@@
:root {
  --accent: #00b8d4;
}
.reveal .columns {
  flex-wrap: wrap;
}
.reveal .column,
.reveal .column-30,
.reveal .column-40,
.reveal .column-50,
.reveal .column-60,
.reveal .column-70 {
  min-width: 0;
  box-sizing: border-box;
}
.reveal .column-30 { flex: 1 1 28%; }
.reveal .column-40 { flex: 1 1 36%; }
.reveal .column-50 { flex: 1 1 44%; }
.reveal .column-60 { flex: 1 1 54%; }
.reveal .column-70 { flex: 1 1 64%; }
.reveal img {
  max-width: 100%;
  height: auto;
}
.reveal img.diagram-img {
  border: 1px solid var(--border-color);
  box-sizing: border-box;
}
.reveal .card {
  background: var(--bg-card);
  padding: 0.55em 0.85em;
  border-radius: var(--radius);
  border: 1px solid var(--border-color);
  margin: 0.3em 0;
}
.reveal .card-accent {
  background: var(--bg-card);
  padding: 0.55em 0.85em;
  border-radius: var(--radius);
  border-left: 4px solid var(--accent);
  margin: 0.3em 0;
}
.reveal .card-warn {
  background: var(--bg-card);
  padding: 0.55em 0.85em;
  border-radius: var(--radius);
  border-left: 4px solid var(--accent2);
  margin: 0.3em 0;
}
.reveal .eq-box {
  background: var(--bg-card);
  padding: 0.45em 0.8em;
  border-radius: var(--radius);
  border: 1px solid var(--border-color);
  text-align: center;
  margin: 0.3em 0;
  overflow-x: auto;
  max-width: 100%;
}
.reveal .table-wrap {
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  margin: 0.25em 0;
}
.reveal table.state-table {
  width: 100%;
  font-size: 0.72em;
  margin: 0.2em 0;
}
.reveal table.state-table thead th,
.reveal table.state-table tbody td {
  text-align: center;
  padding: 0.25em 0.42em;
}
.reveal .trigger-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0.5em;
  margin-top: 0.35em;
}
.reveal .trigger-item {
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  padding: 0.35em 0.5em;
  text-align: center;
}
.reveal .katex-display {
  overflow-x: auto;
  overflow-y: hidden;
  max-width: 100%;
  margin: 0.2em 0;
  padding: 0.22em 0;
}
.reveal .seq-sim,
.reveal .km-wrapper {
  max-width: 100%;
  box-sizing: border-box;
}
.reveal .seq-wave-svg {
  max-width: 100%;
  height: auto;
}
@@SLIDES@@

<!-- Slide 1: Bìa bài giảng -->
<section class="slide-center">
  <h3 class="fg-muted" style="font-weight:400;">Học viện Hải quân — Khoa Kỹ thuật Cơ sở</h3>
  <h4 class="fg-muted" style="font-weight:400;">Bộ môn Kỹ thuật Xung số - Vi xử lý</h4>
  <h1 style="margin-top:0.45em;">BÀI 2.5: HỆ TUẦN TỰ — FLIP-FLOP VÀ BỘ ĐẾM</h1>
  <p class="subtitle">Học phần: Kỹ thuật Xung số – Vi xử lý (Chương 2: Kỹ thuật số — Mục 2.3)</p>
  <p class="hint">Phím mũi tên điều hướng &bull; M mở mục lục &bull; B bảng đen &bull; C bút ghi chú &bull; S ghi chú giảng viên &bull; R hiện đáp án quiz</p>
  <aside class="notes">Chào lớp, giới thiệu Bài 2.5: Hệ tuần tự — các phần tử Flip-Flop và thiết kế Bộ đếm đồng bộ thuộc Chương 2 (Kỹ thuật số). Kiểm tra nhanh hiển thị màn chiếu và cỡ chữ trước khi vào phần Kiểm tra bài cũ.</aside>
</section>

<!-- Slide 2: Quay số chọn học viên -->
<section class="slide-center">
  <h2>CHỌN HỌC VIÊN KIỂM TRA BÀI CŨ</h2>
  <p class="hint">Sĩ số mặc định 23 học viên (chỉnh trực tiếp nếu thay đổi); số đã quay không lặp lại.</p>
  <div data-widget="random-picker" data-config='{"max": 23}'></div>
  <aside class="notes">Gọi 2–3 học viên bằng vòng quay ngẫu nhiên để trả lời lần lượt các câu hỏi Kiểm tra bài cũ trên các slide tiếp theo.</aside>
</section>

<!-- Slide 3: KTBC Câu 1 (PPTX S4: 5BH) -->
<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 1</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Giá trị của con số thập lục phân 5BH theo các hệ đếm nhị phân (2), bát phân (8), thập phân (10) tương ứng là:",
    "options": [
      "1111011B; 331₈; 19₁₀",
      "1011011B; 133₈; 91₁₀",
      "1111011B; 133₈; 91₁₀",
      "1011011B; 331₈; 19₁₀"
    ],
    "correct": 1,
    "explanation": "5₁₆ = 0101₂, B₁₆ = 1011₂ nên 5BH = 01011011₂ = 1011011B. Nhóm 3 bit từ phải sang trái: (001)(011)(011)₂ = 133₈. Đổi thập phân: 5 × 16 + 11 = 91₁₀.",
    "verify": {
      "kind": "radix",
      "from": "hex",
      "to": "dec",
      "value": "5B"
    }
  }'></div>
  <aside class="notes">Câu kiểm tra hệ đếm trích từ Slide 4 giáo án gốc. Yêu cầu học viên trình bày rõ bước tách 4 bit/chữ số Hex và nhóm 3 bit sang bát phân. Bấm phím R nếu cần mở nhanh đáp án.</aside>
</section>

<!-- Slide 4: KTBC Câu 2 (PPTX S3: Dạng sóng cổng OR) -->
<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 2</h2>
  <div style="text-align:center;margin-bottom:0.35em;">
    <img class="diagram-img" src="assets/bai-2-5/slide-03-img-01.png" alt="Giản đồ dạng sóng ngõ vào X1, X2 và ngõ ra Y của phần tử logic" style="max-height:140px;">
  </div>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Phần tử logic có mối quan hệ dạng sóng ngõ vào X₁, X₂ và ngõ ra Y như hình vẽ trên là:",
    "options": [
      "Phần tử OR",
      "Phần tử AND",
      "Phần tử XOR",
      "Phần tử NAND"
    ],
    "correct": 0,
    "explanation": "Quan sát từng khoảng thời gian: Y = 0 duy nhất khi X₁ = 0 và X₂ = 0; khi X₁ = 1 hoặc X₂ = 1 (kể cả khi cả hai bằng 1) thì Y = 1. Đây chính là hàm Y = X₁ + X₂ (phần tử OR)."
  }'></div>
  <aside class="notes">Câu kiểm tra giản đồ xung trích từ Slide 3 giáo án gốc. Chỉ rõ khoảng X1=1, X2=1 vẫn cho Y=1 để học viên phân biệt dứt khoát giữa OR và XOR.</aside>
</section>

<!-- Slide 5: KTBC Câu 3 (PPTX S1-S2, S4: Mạch tổ hợp — Giải mã, MUX/DEMUX) -->
<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 3</h2>
  <div class="card" style="font-size:0.82em;">
    <p><strong class="fg-accent">Ôn tập mạch tổ hợp (Bài 2.4):</strong> Mạch giải mã Gray/BCD sang LED 7 đoạn (số 3 cathode chung theo thứ tự <code>gfedcba</code> là <code>1001111</code>), mạch phân kênh <strong>DEMUX 1→4</strong> và mạch dồn kênh <strong>MUX 4→1</strong>.</p>
  </div>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Phương trình logic chuẩn của mạch dồn kênh MUX 4→1 (4 đầu vào dữ liệu D₀..D₃, 2 đường chọn S₁, S₀) là:",
    "options": [
      "\\(Y = \\bar{S}_1\\bar{S}_0 D_0 + \\bar{S}_1 S_0 D_1 + S_1\\bar{S}_0 D_2 + S_1 S_0 D_3\\)",
      "\\(Y = D_0 + D_1 + D_2 + D_3\\)",
      "\\(Y = S_1 S_0(D_0 + D_1 + D_2 + D_3)\\)",
      "\\(Y = (\\bar{S}_1 + D_0)(S_0 + D_1)\\)"
    ],
    "correct": 0,
    "explanation": "Tại mỗi tổ hợp địa chỉ (S₁, S₀) ∈ {00, 01, 10, 11}, đúng một kênh Dᵢ được chọn nối ra ngõ ra Y. Ngược lại, ở DEMUX 1→4: \\(Y_i = m_i(S_1, S_0) \\cdot D\\)."
  }'></div>
  <aside class="notes">Tổng hợp câu hỏi kiểm tra mạch giải mã LED 7 đoạn và MUX/DEMUX từ Slide 1, 2, 4 của giáo án gốc. Hỏi bổ sung học viên đọc nhanh phương trình 4 ngõ ra Y0..Y3 của DEMUX 1→4 trên bảng.</aside>
</section>

<!-- Slide 6: KTBC Câu 4 (PPTX S5: Mạch 2 cổng NOR) -->
<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 4</h2>
  <div style="text-align:center;margin-bottom:0.35em;">
    <img class="diagram-img" src="assets/bai-2-5/slide-05-img-01.png" alt="Mạch tổ hợp gồm hai cổng NOR mắc nối tiếp, cổng thứ hai nối chung hai đầu vào" style="max-height:130px;">
  </div>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Hàm logic ngõ ra Y của sơ đồ mạch hai cổng NOR nối tiếp trên hình vẽ là:",
    "options": [
      "X₁ · X₂",
      "X₁ + X₂",
      "\\(\\overline{X_1 + X_2}\\)",
      "X₁ ⊕ X₂"
    ],
    "correct": 1,
    "explanation": "Cổng NOR thứ nhất cho ngõ ra trung gian \\(\\overline{X_1 + X_2}\\). Cổng NOR thứ hai chập chung hai đầu vào đóng vai trò cổng NOT, đảo thêm một lần nữa nên Y = X₁ + X₂ (tạo cổng OR từ cổng vạn năng NOR).",
    "verify": {
      "kind": "kmap",
      "vars": 2,
      "varNames": ["X₁", "X₂"],
      "minterms": [1, 2, 3]
    }
  }'></div>
  <aside class="notes">Câu kiểm tra trích từ Slide 5 giáo án gốc. Gợi ý học viên nhớ quy tắc phủ định kép và ứng dụng cổng vạn năng NOR đã học để nối sang cấu trúc chốt RS dùng NOR ở bài mới.</aside>
</section>

<!-- Slide 7: Mục đích - Yêu cầu (CĐR1-CĐR4) -->
<section>
  <h2>MỤC ĐÍCH — YÊU CẦU (CĐR1–CĐR4)</h2>
  <div class="justify-list">
    <p class="fragment fade-up"><strong class="fg-accent">A. Mục đích:</strong> Hiểu vững bản chất hệ tuần tự, cấu tạo và nguyên lý hoạt động của các phần tử nhớ Flip-Flop; vận dụng đại số logic và bìa Karnaugh để phân tích, thiết kế bộ đếm đồng bộ và khai thác vi mạch đếm số thực tế.</p>
    <p class="fragment fade-up"><strong class="fg-accent">B. Yêu cầu (Chuẩn đầu ra học phần):</strong></p>
    <ul>
      <li class="fragment fade-up"><strong>CĐR1:</strong> Khái quát hóa được kiến thức đại số logic; nhận dạng được các phần tử logic, mạch tổ hợp, phần tử Flip-Flop và các loại bộ đếm.</li>
      <li class="fragment fade-up"><strong>CĐR2:</strong> Vận dụng đại số logic và bìa Karnaugh để biểu diễn, rút gọn hàm kích thích; xây dựng sơ đồ và thiết kế được các mạch tổ hợp, bộ đếm đồng bộ.</li>
      <li class="fragment fade-up"><strong>CĐR3:</strong> Phân tích được nguyên lý hoạt động, bảng trạng thái, giản đồ xung của Flip-Flop, bộ đếm và các vi mạch đếm họ 74xx.</li>
      <li class="fragment fade-up"><strong>CĐR4:</strong> Chủ động trong học tập, thảo luận nhóm giải hệ thống bài tập thiết kế và liên hệ ứng dụng trong thiết bị kỹ thuật số thực tế.</li>
    </ul>
  </div>
  <aside class="notes">Nhấn mạnh 4 chuẩn đầu ra CĐR1–CĐR4 theo chương trình đào tạo Học viện Hải quân (đã chuẩn hóa đúng mã CĐR1–CĐR4 và căn đều hai biên bằng .justify-list).</aside>
</section>

<!-- Slide 8: Nội dung & Thời gian -->
<section>
  <h2>NỘI DUNG &amp; PHÂN BỔ BÀI HỌC</h2>
  <div class="columns">
    <div class="column-40">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-accent">Bài 2: KỸ THUẬT SỐ (16 tiết)</h3>
        <ol>
          <li class="fg-muted">2.1. Đại số logic</li>
          <li class="fg-muted">2.2. Mạch tổ hợp</li>
          <li><strong class="fg-accent">2.3. Hệ tuần tự (trọng tâm hôm nay)</strong></li>
          <li class="fg-muted">2.4. Khảo sát mạch số</li>
        </ol>
      </div>
    </div>
    <div class="column-60">
      <div class="card fragment fade-up">
        <h3 class="fg-accent">Cấu trúc mục 2.3. Hệ tuần tự</h3>
        <ul>
          <li class="fragment fade-up"><strong>2.3.1. Khái niệm, phân loại bộ đếm &amp; các phần tử Flip-Flop:</strong>
            <ul>
              <li>a. Khái niệm hệ tuần tự</li>
              <li>b. Phân loại bộ đếm</li>
              <li>c. Các phần tử Flip-Flop (RS, D, JK, T &amp; bảng kích thích)</li>
            </ul>
          </li>
          <li class="fragment fade-up"><strong>2.3.2. Bộ đếm đồng bộ:</strong>
            <ul>
              <li>a. Khái quát chung về bộ đếm</li>
              <li>b. Quy trình 4 bước thiết kế bộ đếm đồng bộ</li>
              <li>c. Các ví dụ &amp; hệ thống bài tập thiết kế (BT1–BT8)</li>
              <li>d. Một số IC đếm phổ biến (74LS90, 161, 191, 192, 193)</li>
            </ul>
          </li>
        </ul>
      </div>
    </div>
  </div>
  <aside class="notes">Giới thiệu lộ trình bài giảng hôm nay tập trung trọn vẹn mục 2.3 Hệ tuần tự; lưu ý thuật ngữ chuẩn là "phân loại bộ đếm", không dùng "hệ đếm" (vốn dùng cho cơ số 2, 8, 10, 16).</aside>
</section>

<!-- Slide 9: 2.3.1a Khái niệm hệ tuần tự -->
<section>
  <h2>2.3.1a. Khái niệm hệ tuần tự</h2>
  <div class="card-accent fragment fade-up">
    <p><strong>Mạch logic tuần tự (Sequential Circuit)</strong> là mạch số mà trạng thái logic ở các ngõ ra <em>không chỉ phụ thuộc vào tổ hợp tín hiệu vào hiện tại</em>, mà còn <em>phụ thuộc vào trạng thái logic của các ngõ ra trước đó</em> (trạng thái nhớ của hệ).</p>
  </div>
  <div class="columns" style="margin-top:0.35em;">
    <div class="column-50 fragment fade-up">
      <div class="card">
        <h3 class="fg-accent">Mạch tổ hợp (Combinational)</h3>
        <ul>
          <li>Ngõ ra: \(Y(t) = f\big(X(t)\big)\).</li>
          <li>Không có phần tử nhớ, không hồi tiếp trạng thái.</li>
          <li>Ví dụ: bộ cộng, giải mã, MUX, DEMUX.</li>
        </ul>
      </div>
    </div>
    <div class="column-50 fragment fade-up">
      <div class="card">
        <h3 class="fg-accent2">Hệ tuần tự (Sequential)</h3>
        <ul>
          <li>Ngõ ra: \(Y_n = f(X_n, Q_n)\); trạng thái kế: \(Q_{n+1} = g(X_n, Q_n)\).</li>
          <li>Gồm <strong>mạch tổ hợp</strong> + <strong>phần tử nhớ (Flip-Flop)</strong> hồi tiếp.</li>
          <li>Ví dụ: bộ đếm, thanh ghi dịch, máy trạng thái hữu hạn.</li>
        </ul>
      </div>
    </div>
  </div>
  <aside class="notes">Đặt câu hỏi gợi mở: tại sao cùng một nút bấm tăng kênh TV mà mỗi lần nhấn lại ra số kênh khác nhau? Vì mạch có khả năng "nhớ" trạng thái kênh trước đó — đó là bản chất hệ tuần tự.</aside>
</section>

<!-- Slide 10: 2.3.1b Khái quát & Phân loại bộ đếm -->
<section>
  <h2>2.3.1b. Khái quát &amp; Phân loại bộ đếm</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <p><strong>Bộ đếm (Counter)</strong> là mạch tuần tự tuần hoàn gồm 1 ngõ vào đếm (CLK) và \(n\) phần tử nhớ. Số trạng thái trong bằng <strong>hệ số đếm \(K_đ\)</strong> (Mod-\(K_đ\)); sau đúng \(K_đ\) xung, mạch quay về trạng thái ban đầu.</p>
      </div>
      <ul style="font-size:0.86em;">
        <li class="fragment fade-up"><strong>Theo cách làm việc:</strong> Bộ đếm <em>đồng bộ</em> (CLK chung) &amp; <em>không đồng bộ</em> (nối tiếp).</li>
        <li class="fragment fade-up"><strong>Theo hệ số đếm \(K_đ\):</strong> Đủ (\(K_đ = 2^n\): 2, 4, 8, 16…) &amp; thiếu (\(K_đ\) ≠ \(2^n\): 5, 6, 10…).</li>
        <li class="fragment fade-up"><strong>Theo hướng đếm:</strong> Đếm <em>thuận</em> (tiến), đếm <em>nghịch</em> (lùi) và <em>thuận – nghịch</em>.</li>
      </ul>
    </div>
    <div class="column-50 fragment fade-up" style="text-align:center;">
      <img class="diagram-img" src="assets/bai-2-5/slide-20-img-01.gif" alt="Sơ đồ động vòng trạng thái bộ đếm thập phân BCD từ 0000 đến 1001 lặp lại tuần hoàn" style="max-height:270px;">
      <p class="hint">Minh họa động chu trình tuần hoàn của bộ đếm thập phân BCD (\(K_đ = 10\), 4 bit \(Q_4Q_3Q_2Q_1\)).</p>
    </div>
  </div>
  <!-- replaced-image: slide-21-img-01.png (thay bằng KaTeX X_đ/1 và widget counter-simulator) -->
  <!-- replaced-image: slide-21-img-02.png (thay bằng KaTeX X_đ/0 nhánh 1 và widget counter-simulator) -->
  <!-- replaced-image: slide-21-img-03.png (thay bằng KaTeX X_đ/0 nhánh 2 và widget counter-simulator) -->
  <!-- replaced-image: slide-21-img-04.png (thay bằng KaTeX X_đ/0 nhánh 3 và widget counter-simulator) -->
  <!-- replaced-image: slide-22-img-01.png (thay bằng KaTeX xung đếm X_đ trên slide 22 gốc) -->
  <!-- replaced-image: slide-22-img-02.png (ảnh trùng lặp slide-21-img-01.png nhãn X_đ/1) -->
  <!-- replaced-image: slide-22-img-03.png (ảnh trùng lặp slide-21-img-02.png nhãn X_đ/0 nhánh 1) -->
  <!-- replaced-image: slide-22-img-04.png (ảnh trùng lặp slide-21-img-03.png nhãn X_đ/0 nhánh 2) -->
  <!-- replaced-image: slide-22-img-05.png (ảnh trùng lặp slide-21-img-04.png nhãn X_đ/0 nhánh 3) -->
  <aside class="notes">Lưu ý học viên phân biệt thuật ngữ: "Bộ đếm" (Counter) khác với "Hệ đếm" (Number System như hệ 2, 8, 10, 16). Nhấn mạnh công thức liên hệ giữa số Flip-Flop n và hệ số đếm: 2^(n-1) &lt; K_đ &le; 2^n.</aside>
</section>

<!-- Slide 11: 2.3.1c Tổng quan các phần tử Flip-Flop -->
<section>
  <h2>2.3.1c. Tổng quan phần tử Flip-Flop (FF)</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-60">
      <ul style="font-size:0.86em;">
        <li class="fragment fade-up"><strong>Khái niệm:</strong> Phần tử nhớ <strong>1 bit</strong>, duy trì một trong hai trạng thái \(Q = 0\) hoặc \(Q = 1\); luôn có hai ngõ ra bù nhau \(Q\) và \(\bar{Q}\).</li>
        <li class="fragment fade-up"><strong>Ngõ vào điều khiển đồng bộ:</strong> Tác động theo xung nhịp <strong>CLK</strong> (chốt nhạy <em>mức</em>; Flip-Flop nhạy <em>sườn</em> dương ↑ hoặc sườn âm ↓).</li>
        <li class="fragment fade-up"><strong>Ngõ vào đặt/xóa bất đồng bộ (ưu tiên):</strong> <code>Preset/Set</code> (\(\overline{\text{PR}}\)) ép \(Q = 1\); <code>Clear/Reset</code> (\(\overline{\text{CL}}\)) ép \(Q = 0\) không cần chờ CLK.</li>
        <li class="fragment fade-up"><strong>Phân loại theo chức năng:</strong> <strong>RS-FF</strong> (Reset–Set), <strong>D-FF</strong> (Data/Delay), <strong>JK-FF</strong>, <strong>T-FF</strong> (Toggle).</li>
      </ul>
    </div>
    <div class="column-40 fragment fade-up" style="text-align:center;">
      <img class="diagram-img" src="assets/bai-2-5/slide-11-img-05.png" alt="Ký hiệu khối phần tử Flip-Flop tổng quát với các chân Pr, CL, CK, Q và Q đảo" style="max-height:190px;">
      <p class="hint">Ký hiệu khối FF tổng quát (CK sườn dương, CL tích cực mức thấp).</p>
    </div>
  </div>
  <div class="trigger-grid fragment fade-up">
    <div class="trigger-item"><img class="diagram-img" src="assets/bai-2-5/slide-11-img-01.png" alt="Ký hiệu xung nhịp tích cực sườn dương" style="max-height:32px;margin:0 auto;"></div>
    <div class="trigger-item"><img class="diagram-img" src="assets/bai-2-5/slide-11-img-02.png" alt="Ký hiệu xung nhịp tích cực sườn âm" style="max-height:32px;margin:0 auto;"></div>
    <div class="trigger-item"><img class="diagram-img" src="assets/bai-2-5/slide-11-img-03.png" alt="Ký hiệu chân tích cực mức cao" style="max-height:32px;margin:0 auto;"></div>
    <div class="trigger-item"><img class="diagram-img" src="assets/bai-2-5/slide-11-img-04.png" alt="Ký hiệu chân tích cực mức thấp" style="max-height:32px;margin:0 auto;"></div>
  </div>
  <aside class="notes">Phân biệt rõ ký hiệu có tam giác (nhạy sườn — Flip-Flop) với không có tam giác (nhạy mức — Latch), và chấm tròn đảo (tích cực mức thấp / sườn âm). Tránh viết sai chính tả "Togger" → viết chuẩn "Toggle".</aside>
</section>

<!-- Slide 12: Flip-Flop RS dùng NOR (tích cực mức cao) -->
<section>
  <h2>Flip-Flop RS dùng cổng NOR (tích cực mức cao)</h2>
  <div class="columns" style="align-items:flex-start;">
    <div class="column-40">
      <div class="eq-box">
        $$Q_{n+1} = S + \bar{R}Q_n \quad (S \cdot R = 0)$$
      </div>
      <div class="table-wrap">
        <table class="state-table">
          <thead><tr><th>S</th><th>R</th><th>\(Q_{n+1}\)</th><th>Chế độ</th></tr></thead>
          <tbody>
            <tr><td>0</td><td>0</td><td>\(Q_n\)</td><td>Giữ nguyên (Hold)</td></tr>
            <tr><td>0</td><td>1</td><td>0</td><td>Xóa (Reset)</td></tr>
            <tr><td>1</td><td>0</td><td>1</td><td>Đặt (Set)</td></tr>
            <tr><td>1</td><td>1</td><td class="alert">Cấm</td><td class="alert">\(Q = \bar{Q} = 0\) (tránh)</td></tr>
          </tbody>
        </table>
      </div>
      <div style="text-align:center;margin-top:0.2em;">
        <img class="diagram-img" src="assets/bai-2-5/slide-13-img-01.png" alt="Đồ thị trạng thái hai nút Q=0 và Q=1 của Flip-Flop RS" style="max-height:78px;">
      </div>
    </div>
    <div class="column-60">
      <div data-widget="ff-simulator" data-config='{"type": "RS-NOR"}'></div>
    </div>
  </div>
  <aside class="notes">Gọi học viên thử lần lượt 4 tổ hợp (S,R) = (1,0), (0,0), (0,1), (1,1) và bấm +1 CLK trên bộ mô phỏng. Nhấn mạnh phương trình đặc trưng đúng là Q_{n+1} = S + R̄·Q_n kèm điều kiện ràng buộc S·R = 0.</aside>
</section>

<!-- Slide 13: Flip-Flop RS dùng NAND (tích cực mức thấp) -->
<section>
  <h2>Flip-Flop RS dùng cổng NAND (tích cực mức thấp)</h2>
  <div class="columns" style="align-items:flex-start;">
    <div class="column-40">
      <div class="card-warn" style="font-size:0.8em;">
        <strong>Cảnh báo nhầm lẫn:</strong> Mạch chốt 2 cổng NAND ghép chéo có hai ngõ vào <strong>tích cực mức thấp</strong> (\(\bar{S}, \bar{R}\)) — <em>ngược hoàn toàn</em> với mạch NOR!
      </div>
      <div class="table-wrap">
        <table class="state-table">
          <thead><tr><th>\(\bar{S}\)</th><th>\(\bar{R}\)</th><th>\(Q_{n+1}\)</th><th>Chế độ</th></tr></thead>
          <tbody>
            <tr><td>0</td><td>0</td><td class="alert">Cấm</td><td class="alert">\(Q = \bar{Q} = 1\)</td></tr>
            <tr><td>0</td><td>1</td><td>1</td><td>Đặt (Set → 1)</td></tr>
            <tr><td>1</td><td>0</td><td>0</td><td>Xóa (Reset → 0)</td></tr>
            <tr><td>1</td><td>1</td><td>\(Q_n\)</td><td>Giữ nguyên (Hold)</td></tr>
          </tbody>
        </table>
      </div>
      <p class="hint">Khi thêm tầng 2 cổng NAND nhận xung CLK phía trước để tạo RS-FF đồng bộ, tầng đầu vào đảo cực tính nên (S, R) quay lại tích cực mức cao.</p>
    </div>
    <div class="column-60">
      <div data-widget="ff-simulator" data-config='{"type": "RS-NAND"}'></div>
    </div>
  </div>
  <aside class="notes">Slide này tách biệt hoàn toàn chốt RS-NAND khỏi RS-NOR để khắc phục lỗi hay trộn bảng NOR vào mạch NAND. Cho học viên thao tác đặt S̄=0, R̄=1 rồi đưa về (1,1) để kiểm chứng trạng thái nhớ.</aside>
</section>

<!-- Slide 14: Flip-Flop D (Data / Delay) -->
<section>
  <h2>Flip-Flop D (Data / Delay)</h2>
  <div class="columns" style="align-items:flex-start;">
    <div class="column-40">
      <div class="eq-box">
        $$Q_{n+1} = D$$
      </div>
      <div class="table-wrap">
        <table class="state-table">
          <thead><tr><th>D</th><th>\(Q_n\)</th><th>\(Q_{n+1}\)</th><th>Trạng thái</th></tr></thead>
          <tbody>
            <tr><td>0</td><td>0</td><td>0</td><td>Xóa (Reset)</td></tr>
            <tr><td>0</td><td>1</td><td>0</td><td>Xóa (Reset)</td></tr>
            <tr><td>1</td><td>0</td><td>1</td><td>Đặt (Set)</td></tr>
            <tr><td>1</td><td>1</td><td>1</td><td>Đặt (Set)</td></tr>
          </tbody>
        </table>
      </div>
      <div class="card" style="font-size:0.78em;">
        <p><strong class="fg-accent">Cấu tạo:</strong> Nối \(S = D, \; R = \bar{D}\) (qua 1 cổng NOT) để loại bỏ triệt để trạng thái cấm \(S = R = 1\).</p>
        <p><strong class="fg-accent">Ứng dụng:</strong> Thanh ghi chốt dữ liệu, thanh ghi dịch, thiết kế bộ đếm đồng bộ cực nhanh (vì \(D = Q_{n+1}\)).</p>
      </div>
    </div>
    <div class="column-60">
      <div data-widget="ff-simulator" data-config='{"type": "D"}'></div>
    </div>
  </div>
  <aside class="notes">Nhấn mạnh tính chất "trễ 1 chu kỳ xung nhịp" (Delay): bất kể Q_n đang là gì, sau sườn tích cực CLK ngõ ra Q_{n+1} nhận đúng giá trị D có mặt ngay trước sườn xung.</aside>
</section>

<!-- Slide 15: Flip-Flop JK (Đa năng) -->
<section>
  <h2>Flip-Flop JK (Phần tử nhớ đa năng)</h2>
  <div class="columns" style="align-items:flex-start;">
    <div class="column-40">
      <div class="eq-box">
        $$Q_{n+1} = J\bar{Q}_n + \bar{K}Q_n$$
      </div>
      <div class="table-wrap">
        <table class="state-table">
          <thead><tr><th>J</th><th>K</th><th>\(Q_{n+1}\)</th><th>Chế độ</th></tr></thead>
          <tbody>
            <tr><td>0</td><td>0</td><td>\(Q_n\)</td><td>Giữ nguyên (Hold)</td></tr>
            <tr><td>0</td><td>1</td><td>0</td><td>Xóa (Reset)</td></tr>
            <tr><td>1</td><td>0</td><td>1</td><td>Đặt (Set)</td></tr>
            <tr><td>1</td><td>1</td><td class="fg-green">\(\bar{Q}_n\)</td><td class="fg-green">Đảo (Toggle)</td></tr>
          </tbody>
        </table>
      </div>
      <div class="card-accent" style="font-size:0.78em;">
        <p><strong>Ưu điểm vượt trội:</strong> Dùng hai nhánh hồi tiếp \(Q, \bar{Q}\) triệt tiêu trạng thái cấm của RS-FF; tổ hợp \(J = K = 1\) thực hiện <strong>đảo trạng thái</strong> mỗi xung CLK (chia tần số cho 2).</p>
      </div>
    </div>
    <div class="column-60">
      <div data-widget="ff-simulator" data-config='{"type": "JK"}'></div>
    </div>
  </div>
  <aside class="notes">Bấm J=1, K=1 và cấp liên tiếp 4 xung CLK để học viên thấy tần số Q bằng đúng 1/2 tần số CLK. Ghi chú chuyên môn: không đưa giai thoại thiếu căn cứ về tên gọi JK.</aside>
</section>

<!-- Slide 16: Flip-Flop T & Chuyển đổi giữa các loại FF -->
<section>
  <h2>Flip-Flop T (Toggle) &amp; Chuyển đổi Flip-Flop</h2>
  <div class="columns" style="align-items:flex-start;">
    <div class="column-40">
      <div class="eq-box">
        $$Q_{n+1} = T \oplus Q_n = T\bar{Q}_n + \bar{T}Q_n$$
      </div>
      <div style="display:flex;gap:0.5em;align-items:center;margin:0.25em 0;">
        <img class="diagram-img" src="assets/bai-2-5/slide-16-img-01.png" alt="Ký hiệu sơ đồ chân Flip-Flop T với chân T, CLK, S, R, Q và Q đảo" style="max-height:110px;margin:0;">
        <div style="font-size:0.76em;">
          <p><strong>T = 0:</strong> \(Q_{n+1} = Q_n\) (Giữ)</p>
          <p><strong>T = 1:</strong> \(Q_{n+1} = \bar{Q}_n\) (Đảo)</p>
        </div>
      </div>
      <div class="card-accent" style="font-size:0.76em;">
        <p><strong>Chuyển đổi chuẩn giữa các FF:</strong></p>
        <ul>
          <li><strong>JK → T:</strong> nối chung \(J = K = T\).</li>
          <li><strong>T → JK:</strong> \(T = J\bar{Q} + KQ\) (<em>không</em> viết \(J \oplus K\)!).</li>
          <li><strong>JK → D:</strong> \(J = D, \; K = \bar{D}\).</li>
          <li><strong>D → T:</strong> \(D = T \oplus Q\).</li>
        </ul>
      </div>
    </div>
    <div class="column-60">
      <div data-widget="ff-simulator" data-config='{"type": "T"}'></div>
    </div>
  </div>
  <aside class="notes">Chứng minh nhanh công thức T → JK trên bảng: đặt T⊕Q = JQ̄ + K̄Q suy ra T = (JQ̄ + K̄Q)⊕Q = JQ̄ + KQ. Nhấn mạnh lỗi hay gặp là viết nhầm T = J⊕K (sai khi J=K=1 vì 1⊕1=0 giữ nguyên thay vì đảo).</aside>
</section>

<!-- Slide 17: Bảng đầu vào kích thích (Excitation Table) cả 4 loại FF -->
<section>
  <h2>Tổng hợp Bảng đầu vào kích (Excitation Table)</h2>
  <p class="hint">Cho biết giá trị cần đặt lên đầu vào điều khiển để FF chuyển từ trạng thái hiện tại \(Q_n\) sang trạng thái mong muốn \(Q_{n+1}\) (<code>x</code> = tùy định, nhận 0 hoặc 1).</p>
  <div class="table-wrap fragment fade-up">
    <table class="state-table" style="font-size:0.84em;">
      <thead>
        <tr>
          <th rowspan="2">Chuyển trạng thái<br>\(Q_n \to Q_{n+1}\)</th>
          <th colspan="2">RS-FF (NOR)</th>
          <th colspan="2">JK-FF</th>
          <th>D-FF</th>
          <th>T-FF</th>
          <th rowspan="2">Ý nghĩa chuyển đổi</th>
        </tr>
        <tr>
          <th>S</th><th>R</th>
          <th>J</th><th>K</th>
          <th>D</th>
          <th>T</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>0 → 0</strong></td><td>0</td><td><code>x</code></td><td>0</td><td><code>x</code></td><td>0</td><td>0</td><td>Giữ 0 (hoặc xóa)</td></tr>
        <tr><td><strong>0 → 1</strong></td><td>1</td><td>0</td><td>1</td><td><code>x</code></td><td>1</td><td>1</td><td>Đặt lên 1 (hoặc đảo)</td></tr>
        <tr><td><strong>1 → 0</strong></td><td>0</td><td>1</td><td><code>x</code></td><td>1</td><td>0</td><td>1</td><td>Xóa về 0 (hoặc đảo)</td></tr>
        <tr><td><strong>1 → 1</strong></td><td><code>x</code></td><td>0</td><td><code>x</code></td><td>0</td><td>1</td><td>0</td><td>Giữ 1 (hoặc đặt)</td></tr>
      </tbody>
    </table>
  </div>
  <div class="card fragment fade-up" style="font-size:0.82em;margin-top:0.35em;">
    <p><strong class="fg-accent">Mẹo ghi nhớ nhanh khi thiết kế bộ đếm:</strong></p>
    <ul>
      <li><strong>JK-FF</strong> có nhiều dấu tùy định <code>x</code> nhất (4/8 ô) → bìa Karnaugh dễ rút gọn nhất!</li>
      <li><strong>D-FF:</strong> \(D = Q_{n+1}\) (chép thẳng cột trạng thái kế tiếp).</li>
      <li><strong>T-FF:</strong> \(T = Q_n \oplus Q_{n+1}\) (giữ nguyên → 0; đổi trạng thái → 1).</li>
    </ul>
  </div>
  <aside class="notes">Bảng kích thích là công cụ bắt buộc ở Bước 3 thiết kế bộ đếm (trích chuẩn từ Slide 18 giáo án gốc, tách riêng cột S, R và J, K để tránh đọc nhầm thứ tự). Dừng 1 phút cho học viên chép bảng vào vở.</aside>
</section>

<!-- Slide 18: Quiz củng cố 1 (TF - RS-NAND) -->
<section>
  <h2>CỦNG CỐ 1 — ĐÚNG HAY SAI? (FLIP-FLOP RS-NAND)</h2>
  <div data-widget="quiz" data-config='{
    "type": "tf",
    "question": "Ở mạch chốt RS dùng hai cổng NAND ghép chéo (tích cực mức thấp), tổ hợp đầu vào \\(\\bar{S} = 0, \\bar{R} = 0\\) là trạng thái cấm, còn \\(\\bar{S} = 1, \\bar{R} = 1\\) là trạng thái giữ nguyên.",
    "correct": true,
    "explanation": "Chính xác! Cổng NAND chỉ cần 1 ngõ vào bằng 0 là ngõ ra bằng 1. Do đó khi S̄ = R̄ = 0 thì cả Q và Q̄ đều bị kéo lên 1 (trạng thái cấm), còn khi S̄ = R̄ = 1 hai cổng giữ nguyên trạng thái trước đó."
  }'></div>
  <aside class="notes">Kiểm tra mức Hiểu (Bloom) ngay sau phần Flip-Flop để bảo đảm học viên không nhầm cực tính giữa chốt RS-NOR và chốt RS-NAND.</aside>
</section>

<!-- Slide 19: Quiz củng cố 2 (MCQ - JK-FF Toggle, verify: ff) -->
<section>
  <h2>CỦNG CỐ 2 — VẬN DỤNG FLIP-FLOP JK</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Một Flip-Flop JK đang có trạng thái hiện tại \\(Q_n = 1\\). Nếu đặt \\(J = 1, K = 1\\) và cấp 1 sườn xung nhịp CLK tích cực thì trạng thái kế tiếp \\(Q_{n+1}\\) bằng:",
    "options": [
      "0 (đảo trạng thái — Toggle)",
      "1 (giữ nguyên — Hold)",
      "Cấm (không xác định)",
      "Phụ thuộc ngõ vào Preset"
    ],
    "correct": 0,
    "explanation": "Theo phương trình đặc trưng JK-FF: \\(Q_{n+1} = J\\bar{Q}_n + \\bar{K}Q_n = 1 \\cdot 0 + 0 \\cdot 1 = 0\\). Khi J = K = 1, FF-JK hoạt động ở chế độ đảo trạng thái (Toggle).",
    "verify": {
      "kind": "ff",
      "ff": "JK",
      "inputs": { "J": 1, "K": 1 },
      "q": 1
    }
  }'></div>
  <aside class="notes">Câu hỏi vận dụng phương trình đặc trưng JK-FF (được kiểm chứng tự động bằng verify: ff). Gọi một học viên thế số trực tiếp vào công thức J·Q̄ + K̄·Q.</aside>
</section>

<!-- Slide 20: 2.3.2a Bộ đếm đồng bộ vs Không đồng bộ + Mod-8 (3 bit, 3 JK-FF) -->
<section>
  <h2>2.3.2a. Bộ đếm đồng bộ &amp; Bộ đếm nhị phân 3 bit (Mod-8)</h2>
  <div class="columns" style="align-items:flex-start;">
    <div class="column-40" style="font-size:0.82em;">
      <div class="card-accent">
        <p><strong>Đồng bộ (Synchronous):</strong> Xung nhịp CLK cấp <em>đồng thời</em> tới tất cả các FF → mọi bit chuyển trạng thái cùng lúc, không tích lũy trễ lan truyền, chạy được tần số cao.</p>
      </div>
      <div class="card">
        <p><strong>Không đồng bộ (Ripple):</strong> Ngõ ra của FF trước nối vào chân CLK của FF sau → mạch đơn giản nhưng có trễ nối tiếp \(n \cdot t_{pd}\).</p>
      </div>
      <div class="card-warn">
        <p><strong>Bộ đếm nhị phân tiến 3 bit (Mod-8):</strong> gồm <strong>8 trạng thái</strong> (\(000 \to 111\), tức \(0 \to 7\)) và sử dụng <strong>3 phần tử JK-FF</strong> (\(K_đ = 2^3 = 8\)).</p>
      </div>
    </div>
    <div class="column-60">
      <div data-widget="counter-simulator" data-config='{"bits": 3, "modulus": 8, "direction": "up", "start": 0, "end": 7, "title": "Bộ đếm nhị phân tiến 3 bit (Mod-8: 8 trạng thái, 3 JK-FF)"}'></div>
    </div>
  </div>
  <aside class="notes">Bấm +1 CLK từng bước hoặc Tự chạy để học viên thấy đủ 8 trạng thái 0..7 của bộ đếm 3 bit (3 JK-FF) và quan sát tần số Q0 = f/2, Q1 = f/4, Q2 = f/8.</aside>
</section>

<!-- Slide 21: Minh họa mạch Proteus 3 bit không đồng bộ & đồng bộ (PPTX S24) -->
<section>
  <h2>So sánh mạch bộ đếm 3 bit (Mod-8) trên Proteus</h2>
  <div class="columns" style="align-items:flex-start;">
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img" src="assets/bai-2-5/slide-24-img-01.gif" alt="Mô phỏng động Proteus bộ đếm 3 bit không đồng bộ dùng 3 JK-FF với đầu ra lấy từ chân Q đảo" style="max-height:255px;">
      <p class="fragment fade-up" style="font-size:0.78em;"><strong>Không đồng bộ (3 JK-FF, 8 trạng thái):</strong> CLK chỉ vào FF<sub>1</sub>; chân \(Q\) tầng trước cấp cho CLK sườn âm tầng sau. <span class="fg-muted"><em>Lưu ý:</em> mạch Proteus này lấy đầu ra hiển thị từ chân \(\bar{Q}\) nên khung hình 0 hiển thị <strong>7</strong> (<code>111</code>) rồi đếm <code>7→0</code> (phần bù của chuỗi đếm tiến <code>0→7</code> ở \(Q\)).</span></p>
    </div>
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img" src="assets/bai-2-5/slide-24-img-02.gif" alt="Mô phỏng động Proteus bộ đếm 3 bit đồng bộ dùng 3 JK-FF và cổng AND đếm tiến 0 đến 7" style="max-height:255px;">
      <p class="fragment fade-up" style="font-size:0.78em;"><strong>Đồng bộ (3 JK-FF, 8 trạng thái):</strong> Xung <code>Ck</code> nối chung cả 3 FF; \(J_1=K_1=1\), \(J_2=K_2=Q_1\), \(J_3=K_3=Q_1 \cdot Q_2\); đầu ra lấy trực tiếp từ \(Q\) nên đếm tiến <code>0→7</code>.</p>
    </div>
  </div>
  <aside class="notes">Hai ảnh động Proteus trích trực tiếp từ Slide 24 giáo án gốc. Nhắc học viên chú ý mạch không đồng bộ bên trái đấu đầu ra hiển thị vào chân Q̄ (chân 2, 6, 2) nên khung hình ban đầu hiện số 7 (111) khi Q = 000 và đếm lùi 7→0 (thực chất là đảo bit của Q đếm tiến 0→7), tránh nhầm với mạch đồng bộ bên phải lấy ra tại Q (0→7).</aside>
</section>

<!-- Slide 22: 2.3.2b Quy trình thiết kế bộ đếm đồng bộ 4 bước -->
<section>
  <h2>2.3.2b. Quy trình thiết kế bộ đếm đồng bộ (4 bước)</h2>
  <div class="card-accent fragment fade-up">
    <p><strong>Bước 1 — Lập Graph (đồ thị) trạng thái:</strong> Xác định chu trình chuyển đổi trạng thái theo yêu cầu (hệ số đếm \(K_đ\), chiều thuận/nghịch, bộ mã nhị phân/BCD/Gray) và tín hiệu ngõ ra tràn \(Y\).</p>
  </div>
  <div class="card-accent fragment fade-up">
    <p><strong>Bước 2 — Chọn số phần tử Flip-Flop &amp; mã hóa trạng thái:</strong> Chọn số FF tối thiểu \(n\) thỏa mãn \(2^{n-1} &lt; K_đ \le 2^n\) (hay \(n = \lceil \log_2 K_đ \rceil\)); chọn loại FF theo yêu cầu (JK, D, T, RS).</p>
  </div>
  <div class="card-accent fragment fade-up">
    <p><strong>Bước 3 — Lập bảng chuyển đổi trạng thái &amp; rút gọn hàm:</strong> Dựa vào <em>bảng kích thích</em> của loại FF đã chọn, xác định hàm kích thích và hàm ra \(Y\), sau đó rút gọn bằng <strong>bìa Karnaugh</strong>. Nếu \(K_đ &lt; 2^n\), kiểm tra tính <em>tự phục hồi</em> của các trạng thái thừa.</p>
  </div>
  <div class="card-accent fragment fade-up">
    <p><strong>Bước 4 — Xây dựng sơ đồ mạch &amp; kiểm chứng dạng sóng:</strong> Nối chung đường xung nhịp CLK, vẽ mạch tổ hợp kích thích và kiểm tra lại chu trình đếm trên giản đồ xung hoặc Proteus.</p>
  </div>
  <aside class="notes">Tóm tắt đúng 4 bước chuẩn trên Slide 25 giáo án gốc, bổ sung công thức chọn n và lưu ý kiểm tra tự phục hồi khi K_đ không phải lũy thừa của 2.</aside>
</section>

<!-- Slide 23: Ví dụ 1 (PPTX S26-S32) Mod-4 thuận dùng JK-FF — Phân tích & Sơ đồ -->
<section>
  <h2>Ví dụ 1: Bộ đếm thuận đồng bộ Mod-4 (\(K_đ = 4\)) dùng JK-FF</h2>
  <div class="columns" style="align-items:flex-start;">
    <div class="column-50">
      <p style="font-size:0.82em;"><strong>Bước 1 &amp; 2:</strong> Chu trình \(00 \to 01 \to 10 \to 11 \to 00\). Vì \(K_đ = 4 = 2^2\) nên cần <strong>\(n = 2\) JK-FF</strong> (\(Q_1, Q_0\)).</p>
      <div class="table-wrap">
        <table class="state-table">
          <thead>
            <tr><th>\(Q_1^n Q_0^n\)</th><th>\(Q_1^{n+1} Q_0^{n+1}\)</th><th>\(J_1 K_1\)</th><th>\(J_0 K_0\)</th><th>Y</th></tr>
          </thead>
          <tbody>
            <tr><td>0 0</td><td>0 1</td><td>0 x</td><td>1 x</td><td>0</td></tr>
            <tr><td>0 1</td><td>1 0</td><td>1 x</td><td>x 1</td><td>0</td></tr>
            <tr><td>1 0</td><td>1 1</td><td>x 0</td><td>1 x</td><td>0</td></tr>
            <tr><td>1 1</td><td>0 0</td><td>x 1</td><td>x 1</td><td>1</td></tr>
          </tbody>
        </table>
      </div>
      <div class="eq-box" style="font-size:0.86em;">
        $$J_0 = K_0 = 1 \;;\quad J_1 = K_1 = Q_0 \;;\quad Y = Q_1 \cdot Q_0$$
      </div>
    </div>
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img" src="assets/bai-2-5/slide-30-img-01.png" alt="Sơ đồ mạch bộ đếm thuận đồng bộ Mod-4 dùng 2 JK-FF và 1 cổng AND cho ngõ ra Y" style="max-height:255px;">
      <p class="hint">Sơ đồ mạch Ví dụ 1 (Nhóm 5 — Slide 30): CLK chung, JKFF<sub>0</sub> nối mức 1, JKFF<sub>1</sub> nối Q<sub>0</sub>.</p>
    </div>
  </div>
  <!-- replaced-image: slide-26-img-01.png (thay bằng KaTeX nhãn X_đ/1 trên graph Mod-4 PPTX S26) -->
  <!-- replaced-image: slide-26-img-02.png (thay bằng KaTeX nhãn X_đ/0 nhánh 1 trên graph Mod-4 PPTX S26) -->
  <!-- replaced-image: slide-26-img-03.png (thay bằng KaTeX nhãn X_đ/0 nhánh 2 trên graph Mod-4 PPTX S26) -->
  <!-- replaced-image: slide-26-img-04.png (thay bằng KaTeX nhãn X_đ/0 nhánh 3 trên graph Mod-4 PPTX S26) -->
  <aside class="notes">Hướng dẫn học viên đối chiếu từng dòng trong bảng chuyển đổi với bảng kích thích JK-FF: ví dụ 01→10 thì Q1 đổi 0→1 nên J1=1, K1=x; Q0 đổi 1→0 nên J0=x, K0=1.</aside>
</section>

<!-- Slide 24: Ví dụ 1 — Bìa Karnaugh & Mô phỏng trực tiếp Mod-4 -->
<section>
  <h2>Ví dụ 1: Kiểm chứng K-Map &amp; Mô phỏng Mod-4 (0 → 3)</h2>
  <div class="columns" style="align-items:flex-start;">
    <div class="column-40">
      <p style="font-size:0.78em;text-align:center;"><strong>Bìa K cho \(J_1\)</strong> (\(m_1\), tùy định \(d_{2,3}\))</p>
      <div data-widget="kmap" data-config='{"vars": 2, "mode": "sop", "varNames": ["Q₁", "Q₀"], "minterms": [1], "dontCares": [2, 3], "expected": "Q₀"}'></div>
      <p style="font-size:0.78em;text-align:center;margin-top:0.3em;"><strong>Bìa K cho \(K_1\)</strong> (\(m_3\), tùy định \(d_{0,1}\))</p>
      <div data-widget="kmap" data-config='{"vars": 2, "mode": "sop", "varNames": ["Q₁", "Q₀"], "minterms": [3], "dontCares": [0, 1], "expected": "Q₀"}'></div>
    </div>
    <div class="column-60">
      <div data-widget="counter-simulator" data-config='{"bits": 2, "modulus": 4, "direction": "up", "start": 0, "end": 3, "title": "Ví dụ 1: Bộ đếm thuận đồng bộ Mod-4 (2 JK-FF)"}'></div>
      <p class="hint" style="margin-top:0.25em;">Quan sát giản đồ sóng: \(Q_0\) đổi trạng thái mỗi xung CLK (\(J_0=K_0=1\)); \(Q_1\) chỉ đổi khi \(Q_0=1\).</p>
    </div>
  </div>
  <aside class="notes">Cho học viên thấy kết quả rút gọn tự động trên bìa Karnaugh khớp hoàn toàn với J1 = K1 = Q0 (Slide 28 giáo án gốc), sau đó bấm +1 CLK chạy trọn 1 chu trình 0→1→2→3→0.</aside>
</section>

<!-- Slide 25: Ví dụ 2 (PPTX S33-S34) Mod-6 thuận 0→5 dùng JK-FF — Cách 1 -->
<section>
  <h2>Ví dụ 2 (Cách 1): Bộ đếm thuận 0 → 5 (\(K_đ = 6\)) tự phục hồi</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img" src="assets/bai-2-5/slide-33-img-01.png" alt="Graph trạng thái bộ đếm thuận 0 đến 5 với trạng thái thừa 110 và 111 quay về 000" style="max-height:135px;">
      <p class="hint">Graph trạng thái: ép trạng thái thừa <code>110</code>, <code>111</code> về <code>000</code>.</p>
      <div class="eq-box" style="font-size:0.8em;text-align:left;">
        <p>\(J_2 = Q_1 Q_0 \;,\quad K_2 = Q_1 + Q_0\)</p>
        <p>\(J_1 = \bar{Q}_2 Q_0 \;,\quad K_1 = Q_2 + Q_0\)</p>
        <p>\(J_0 = \overline{Q_2 Q_1} \;,\quad K_0 = 1 \;,\quad Y = Q_2 \bar{Q}_1 Q_0\)</p>
      </div>
    </div>
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img" src="assets/bai-2-5/slide-34-img-01.png" alt="Bảng chuyển đổi trạng thái và đầu vào kích JK cho bộ đếm 0 đến 5 Cách 1" style="max-height:285px;">
      <p class="hint">Bảng trạng thái Ví dụ 2 — Cách 1 (Slide 34 giáo án gốc).</p>
    </div>
  </div>
  <!-- replaced-image: slide-34-img-02.png (thay bằng KaTeX công thức J2, K2 của Ví dụ 2 Cách 1) -->
  <!-- replaced-image: slide-34-img-03.png (thay bằng KaTeX công thức J1, K1 của Ví dụ 2 Cách 1) -->
  <!-- replaced-image: slide-34-img-04.png (thay bằng KaTeX công thức J0, K0 của Ví dụ 2 Cách 1) -->
  <aside class="notes">Phân tích Cách 1 (Slide 33–34): sử dụng hết cả 8 dòng của bảng trạng thái, chủ động điều hướng 110→000 và 111→000 nên mạch đảm bảo tự phục hồi ngay sau 1 xung CLK nếu nhiễu đẩy vào trạng thái thừa.</aside>
</section>

<!-- Slide 26: Ví dụ 2 (PPTX S35-S36) Mod-6 thuận 0→5 — Cách 2 (dùng RESET) -->
<section>
  <h2>Ví dụ 2 (Cách 2): Bộ đếm thuận 0 → 5 dùng tín hiệu RESET</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img" src="assets/bai-2-5/slide-35-img-01.png" alt="Graph trạng thái bộ đếm 0 đến 5 Cách 2 dùng chân Reset xóa về 000 tại trạng thái 110" style="max-height:145px;">
      <div class="card-accent" style="font-size:0.8em;text-align:left;margin-top:0.3em;">
        <p><strong>Nguyên lý Cách 2:</strong> Xây dựng như bộ đếm đủ Mod-8, nhưng phát hiện trạng thái 6 (<code>110</code>) để kích chân xóa bất đồng bộ \(\overline{\text{RESET}} = \overline{Q_2 \cdot Q_1} = 0\) đưa ngay mạch về <code>000</code>.</p>
        <p class="fg-muted"><em>Lưu ý thực tế:</em> Mạch gọn hơn nhưng xuất hiện trạng thái quá độ ngắn (glitch) tại <code>110</code> trong vài nano-giây trước khi bị xóa.</p>
      </div>
    </div>
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img" src="assets/bai-2-5/slide-36-img-01.png" alt="Bảng trạng thái bộ đếm 0 đến 5 Cách 2 có thêm cột tín hiệu RESET" style="max-height:275px;">
      <p class="hint">Bảng trạng thái Ví dụ 2 — Cách 2 có cột RESET (Slide 36).</p>
    </div>
  </div>
  <aside class="notes">So sánh trực tiếp Cách 1 (đồng bộ hoàn toàn, không glitch) và Cách 2 (dùng chân Clear bất đồng bộ, mạch cổng kích thích đơn giản hơn nhưng có xung kim ngắn ở trạng thái 6).</aside>
</section>

<!-- Slide 27: Ví dụ 3 (Chi tiết) Bộ đếm lùi đồng bộ 5→0 dùng D-FF — Bước 1 & 2 & Bảng trạng thái -->
<section>
  <h2>Ví dụ 3: Thiết kế bộ đếm lùi đồng bộ 5 → 0 dùng D-FF</h2>
  <p style="font-size:0.82em;"><strong>Bước 1 &amp; 2:</strong> Chu trình đếm lùi \(5(101) \to 4(100) \to 3(011) \to 2(010) \to 1(001) \to 0(000) \to 5(101)\). Hệ số đếm \(K_đ = 6 \Rightarrow\) dùng <strong>3 D-FF</strong> (\(Q_2, Q_1, Q_0\)); trạng thái <strong>6 (110)</strong> và <strong>7 (111)</strong> đặt là <em>tùy định</em> (<code>x</code>).</p>
  <div class="table-wrap fragment fade-up">
    <table class="state-table">
      <thead>
        <tr>
          <th>TT (m)</th>
          <th>\(Q_2^n \; Q_1^n \; Q_0^n\)</th>
          <th>\(Q_2^{n+1} \; Q_1^{n+1} \; Q_0^{n+1}\)</th>
          <th>\(D_2\)</th>
          <th>\(D_1\)</th>
          <th>\(D_0\)</th>
          <th>Ngõ ra Y</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>0</td><td>0 &nbsp; 0 &nbsp; 0</td><td>1 &nbsp; 0 &nbsp; 1</td><td class="fg-green">1</td><td>0</td><td class="fg-green">1</td><td class="fg-accent">1</td></tr>
        <tr><td>1</td><td>0 &nbsp; 0 &nbsp; 1</td><td>0 &nbsp; 0 &nbsp; 0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
        <tr><td>2</td><td>0 &nbsp; 1 &nbsp; 0</td><td>0 &nbsp; 0 &nbsp; 1</td><td>0</td><td>0</td><td class="fg-green">1</td><td>0</td></tr>
        <tr><td>3</td><td>0 &nbsp; 1 &nbsp; 1</td><td>0 &nbsp; 1 &nbsp; 0</td><td>0</td><td class="fg-green">1</td><td>0</td><td>0</td></tr>
        <tr><td>4</td><td>1 &nbsp; 0 &nbsp; 0</td><td>0 &nbsp; 1 &nbsp; 1</td><td>0</td><td class="fg-green">1</td><td class="fg-green">1</td><td>0</td></tr>
        <tr><td>5</td><td>1 &nbsp; 0 &nbsp; 1</td><td>1 &nbsp; 0 &nbsp; 0</td><td class="fg-green">1</td><td>0</td><td>0</td><td>0</td></tr>
        <tr class="fg-muted"><td>6</td><td>1 &nbsp; 1 &nbsp; 0</td><td>x &nbsp; x &nbsp; x</td><td>x</td><td>x</td><td>x</td><td>x</td></tr>
        <tr class="fg-muted"><td>7</td><td>1 &nbsp; 1 &nbsp; 1</td><td>x &nbsp; x &nbsp; x</td><td>x</td><td>x</td><td>x</td><td>x</td></tr>
      </tbody>
    </table>
  </div>
  <p class="hint">Vì D-FF có phương trình kích thích \(D = Q_{n+1}\), các cột \(D_2, D_1, D_0\) lấy trực tiếp từ trạng thái kế tiếp.</p>
  <aside class="notes">Trình bày bảng chuyển đổi của Ví dụ 3 (đếm lùi 5→0 dùng D-FF). Chỉ rõ danh sách minterm của từng hàm: D2 có minterms {0, 5}; D1 có minterms {3, 4}; D0 có minterms {0, 2, 4}; cả 3 đều có trạng thái tùy định {6, 7}.</aside>
</section>

<!-- Slide 28: Ví dụ 3 — Bước 3a: Bìa Karnaugh cho D2 -->
<section>
  <h2>Ví dụ 3 (Bước 3a): Rút gọn hàm \(D_2\) bằng bìa Karnaugh</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-50">
      <div data-widget="kmap" data-config='{"vars": 3, "mode": "sop", "varNames": ["Q₂", "Q₁", "Q₀"], "minterms": [0, 5], "dontCares": [6, 7], "expected": "Q₂*Q₀ + !Q₂*!Q₁*!Q₀"}'></div>
    </div>
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <p><strong>Tập minterm &amp; tùy định:</strong></p>
        <p>\(D_2(Q_2, Q_1, Q_0) = \sum m(0, 5) + \sum d(6, 7)\)</p>
      </div>
      <ul style="font-size:0.86em;">
        <li class="fragment fade-up"><strong>Nhóm 1 (2 ô):</strong> gộp \(m_5 (101)\) với ô tùy định \(d_7 (111)\) → \(Q_2 Q_0\).</li>
        <li class="fragment fade-up"><strong>Nhóm 2 (1 ô):</strong> ô \(m_0 (000)\) không có ô 1 hay <code>x</code> kề → \(\bar{Q}_2 \bar{Q}_1 \bar{Q}_0\).</li>
      </ul>
      <div class="eq-box fragment fade-up">
        $$D_2 = Q_2 Q_0 + \bar{Q}_2 \bar{Q}_1 \bar{Q}_0$$
      </div>
    </div>
  </div>
  <aside class="notes">Hướng dẫn học viên quan sát trực tiếp hai vòng nhóm trên bìa Karnaugh 3 biến (Q2 hàng, Q1Q0 cột theo mã Gray 00-01-11-10). Lưu ý ô tùy định d6 không cần dùng nếu không giúp mở rộng nhóm.</aside>
</section>

<!-- Slide 29: Ví dụ 3 — Bước 3b: Bìa Karnaugh cho D1 -->
<section>
  <h2>Ví dụ 3 (Bước 3b): Rút gọn hàm \(D_1\) bằng bìa Karnaugh</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-50">
      <div data-widget="kmap" data-config='{"vars": 3, "mode": "sop", "varNames": ["Q₂", "Q₁", "Q₀"], "minterms": [3, 4], "dontCares": [6, 7], "expected": "Q₂*!Q₀ + Q₁*Q₀"}'></div>
    </div>
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <p><strong>Tập minterm &amp; tùy định:</strong></p>
        <p>\(D_1(Q_2, Q_1, Q_0) = \sum m(3, 4) + \sum d(6, 7)\)</p>
      </div>
      <ul style="font-size:0.86em;">
        <li class="fragment fade-up"><strong>Nhóm 1 (2 ô — cuốn biên ngang):</strong> gộp \(m_4 (100)\) với \(d_6 (110)\) → \(Q_2 \bar{Q}_0\).</li>
        <li class="fragment fade-up"><strong>Nhóm 2 (2 ô — theo cột 11):</strong> gộp \(m_3 (011)\) với \(d_7 (111)\) → \(Q_1 Q_0\).</li>
      </ul>
      <div class="eq-box fragment fade-up">
        $$D_1 = Q_2 \bar{Q}_0 + Q_1 Q_0$$
      </div>
    </div>
  </div>
  <aside class="notes">Nhấn mạnh tính liền kề hai cạnh đối diện của bìa Karnaugh: cột 00 (m4) kề liền với cột 10 (d6) về mặt mã Gray nên gộp thành nhóm 2 ô rút gọn còn Q2·Q̄0.</aside>
</section>

<!-- Slide 30: Ví dụ 3 — Bước 3c: Bìa Karnaugh cho D0 & Kiểm tra tự phục hồi -->
<section>
  <h2>Ví dụ 3 (Bước 3c): Rút gọn \(D_0\) &amp; Kiểm tra tự phục hồi</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-50">
      <div data-widget="kmap" data-config='{"vars": 3, "mode": "sop", "varNames": ["Q₂", "Q₁", "Q₀"], "minterms": [0, 2, 4], "dontCares": [6, 7], "expected": "!Q₀"}'></div>
    </div>
    <div class="column-50">
      <div class="eq-box fragment fade-up">
        $$D_0 = \bar{Q}_0 \qquad ; \qquad Y = \bar{Q}_2 \bar{Q}_1 \bar{Q}_0$$
      </div>
      <p class="fragment fade-up" style="font-size:0.82em;">Gộp 4 ô \(m_0, m_2, m_4, d_6\) (hai cột biên <code>00</code> và <code>10</code>) rút gọn gọn nhất còn \(D_0 = \bar{Q}_0\).</p>
      <div class="card-accent fragment fade-up" style="font-size:0.8em;">
        <p><strong>Kiểm tra tự phục hồi trạng thái thừa:</strong></p>
        <ul>
          <li>Tại <strong>6 (110)</strong>: \(D_2 = 0, D_1 = 1, D_0 = 1 \Rightarrow\) về <strong>3 (011)</strong> ✓</li>
          <li>Tại <strong>7 (111)</strong>: \(D_2 = 1, D_1 = 1, D_0 = 0 \Rightarrow\) sang <strong>6 (110) → 3 (011)</strong> ✓</li>
        </ul>
        <p class="fg-green">→ Không có trạng thái treo! Đơn giản hơn hẳn khi ép 6, 7 → 000.</p>
      </div>
    </div>
  </div>
  <aside class="notes">Giải thích giá trị thực tiễn của việc dùng don't-care [6, 7]: biểu thức ngắn hơn rất nhiều so với đặt 6,7→000 (Slide 38 gốc) mà sau khi thay ngược lại vẫn chứng minh được mạch tự phục hồi về chu trình chính sau tối đa 2 xung nhịp.</aside>
</section>

<!-- Slide 31: Ví dụ 3 — Bước 4: Mô phỏng trực tiếp Bộ đếm lùi 5 → 0 -->
<section>
  <h2>Ví dụ 3 (Bước 4): Mô phỏng bộ đếm lùi đồng bộ 5 → 0</h2>
  <div class="eq-box" style="font-size:0.84em;">
    \(D_2 = Q_2 Q_0 + \bar{Q}_2 \bar{Q}_1 \bar{Q}_0 \quad|\quad D_1 = Q_2 \bar{Q}_0 + Q_1 Q_0 \quad|\quad D_0 = \bar{Q}_0 \quad|\quad Y = \bar{Q}_2 \bar{Q}_1 \bar{Q}_0\)
  </div>
  <div data-widget="counter-simulator" data-config='{"bits": 3, "direction": "down", "start": 5, "end": 0, "title": "Ví dụ 3: Bộ đếm lùi đồng bộ 5 → 0 (Mod-6, dùng D-FF)"}'></div>
  <p class="hint" style="margin-top:0.25em;">Bấm <strong>+1 CLK ↑</strong> để theo dõi chuỗi <code>5 → 4 → 3 → 2 → 1 → 0 → 5</code>; chú ý bit \(Q_0\) luôn đảo sau mỗi xung đúng như \(D_0 = \bar{Q}_0\).</p>
  <aside class="notes">Chạy trực tiếp bộ mô phỏng 5→0 trước lớp và đối chiếu từng bit Q2, Q1, Q0 trên giản đồ sóng với bảng chuyển đổi ở Slide 27.</aside>
</section>

<!-- Slide 32: Quiz củng cố 3 (Fill - số FF cho Mod-12) -->
<section>
  <h2>CỦNG CỐ 3 — ĐIỀN ĐÁP ÁN (XÁC ĐỊNH SỐ FLIP-FLOP)</h2>
  <div data-widget="quiz" data-config='{
    "type": "fill",
    "question": "Để thiết kế một bộ đếm đồng bộ có hệ số đếm \\(K_đ = 12\\) (Mod-12), cần sử dụng tối thiểu bao nhiêu phần tử Flip-Flop? (Nhập số nguyên)",
    "correct": "4",
    "answers": ["4", "4 FF", "4 flip-flop"],
    "placeholder": "Nhập số nguyên (ví dụ: 3, 4, 5)...",
    "explanation": "Áp dụng bất đẳng thức \\(2^{n-1} \\lt K_đ \\le 2^n\\): với \\(n = 3\\) chỉ có \\(2^3 = 8 \\lt 12\\) trạng thái (không đủ); với \\(n = 4\\) có \\(2^4 = 16 \\ge 12\\) trạng thái (dư 4 trạng thái thừa). Vậy cần tối thiểu 4 Flip-Flop."
  }'></div>
  <aside class="notes">Câu hỏi điền đáp án kiểm tra nhanh Bước 2 của quy trình thiết kế. Hỏi thêm lớp: 4 FF đếm Mod-12 thì có bao nhiêu trạng thái thừa (16 - 12 = 4 trạng thái).</aside>
</section>

<!-- Slide 33: 2.3.2d Các IC đếm tích hợp (74LS90, 74LS161, 74LS191, 74LS192, 74LS193) -->
<section>
  <h2>2.3.2d. Một số vi mạch (IC) đếm tích hợp phổ biến</h2>
  <div class="table-wrap fragment fade-up">
    <table class="state-table" style="font-size:0.74em;">
      <thead>
        <tr>
          <th>Mã IC</th>
          <th>Kiểu đếm</th>
          <th>Hệ số đếm</th>
          <th>Chiều đếm</th>
          <th>Nạp song song (LOAD)</th>
          <th>Xóa (Clear / Reset)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>74LS90</strong></td>
          <td>Không đồng bộ</td>
          <td>Thập phân BCD (Mod-10 = 2×5)</td>
          <td>Tiến</td>
          <td>Không</td>
          <td>Reset về 0 (\(R_{01}, R_{02}\)) &amp; Set về 9 (\(R_{91}, R_{92}\))</td>
        </tr>
        <tr>
          <td><strong>74LS161</strong></td>
          <td>Đồng bộ</td>
          <td>Nhị phân 4 bit (Mod-16)</td>
          <td>Tiến</td>
          <td>Đồng bộ (\(\overline{\text{LOAD}}\))</td>
          <td>Có — xóa bất đồng bộ (\(\overline{\text{CLR}}\))</td>
        </tr>
        <tr>
          <td><strong class="fg-accent">74LS191</strong></td>
          <td>Đồng bộ</td>
          <td>Nhị phân 4 bit (Mod-16)</td>
          <td>Tiến / Lùi (\(D/\bar{U}\))</td>
          <td>Không đồng bộ (\(\overline{\text{LOAD}}\))</td>
          <td class="alert"><strong>Không có chân Clear/Reset</strong></td>
        </tr>
        <tr>
          <td><strong>74LS192</strong></td>
          <td>Đồng bộ</td>
          <td>Thập phân BCD (Mod-10)</td>
          <td>Tiến / Lùi (\(CP_U, CP_D\))</td>
          <td>Không đồng bộ (\(\overline{\text{PL}}\))</td>
          <td>Có — Master Reset (\(MR\), mức cao)</td>
        </tr>
        <tr>
          <td><strong>74LS193</strong></td>
          <td>Đồng bộ</td>
          <td>Nhị phân 4 bit (Mod-16)</td>
          <td>Tiến / Lùi (\(CP_U, CP_D\))</td>
          <td>Không đồng bộ (\(\overline{\text{PL}}\))</td>
          <td>Có — Master Reset (\(MR\), mức cao)</td>
        </tr>
      </tbody>
    </table>
  </div>
  <div class="card-warn fragment fade-up" style="font-size:0.8em;margin-top:0.3em;">
    <p><strong>Lưu ý kỹ thuật quan trọng về 74LS191:</strong> Là IC đếm nhị phân tiến/lùi 4 bit đồng bộ (Mod-16), nạp song song không đồng bộ qua \(\overline{\text{LOAD}}\), cho phép đếm qua \(\overline{\text{CTEN}}\), <strong>không có chân Clear/Reset</strong>. Để đưa 74LS191 về 0, phải đặt \(D_3 D_2 D_1 D_0 = 0000\) và kích \(\overline{\text{LOAD}} = 0\).</p>
  </div>
  <aside class="notes">Đối chiếu chính xác datasheet họ 74LS. Nhấn mạnh đặc điểm của 74LS191 không có chân Clear/Reset (rất hay nhầm với 74LS161/74LS193) và sự khác biệt 1 chân clock + chân chọn chiều D/Ū của 74LS191 với 2 chân clock riêng CPU/CPD của 74LS192/74LS193.</aside>
</section>

<!-- Slide 34: Sơ đồ chân, cấu trúc logic & mạch ứng dụng 74LS193 (PPTX S43-S44) -->
<section>
  <h2>Khảo sát IC đếm đồng bộ 74LS193 (Slide 43–44)</h2>
  <div class="columns" style="align-items:center;">
    <div class="column-50" style="text-align:center;">
      <div style="display:flex;gap:0.45em;justify-content:center;align-items:center;flex-wrap:wrap;margin-bottom:0.3em;">
        <img class="diagram-img" src="assets/bai-2-5/slide-43-img-01.png" alt="Sơ đồ chân vỏ DIP-16 của vi mạch 74LS193" style="max-height:135px;margin:0;">
        <img class="diagram-img" src="assets/bai-2-5/slide-43-img-02.webp" alt="Ảnh thực tế vỏ DIP-16 vi mạch đếm SN74LS193N" style="max-height:135px;margin:0;">
      </div>
      <img class="diagram-img" src="assets/bai-2-5/slide-43-img-03.png" alt="Sơ đồ khối logic bên trong vi mạch đếm 4 bit 74LS193" style="max-height:175px;">
      <p class="hint">Sơ đồ chân, ảnh thực tế DIP-16 và cấu trúc 4 Flip-Flop bên trong 74LS193.</p>
    </div>
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img" src="assets/bai-2-5/slide-44-img-02.gif" alt="Mô phỏng động mạch khảo sát IC 74193 trên Proteus với công tắc chọn xung UP/DN và 4 LED hiển thị Q0 đến Q3" style="max-height:265px;">
      <p class="hint">Mô phỏng động 74193 trên Proteus: công tắc <code>SW1</code> chuyển xung nhịp giữa chân <code>UP</code> (5) và <code>DN</code> (4); <code>MR = 0</code>, \(\overline{\text{PL}} = 1\).</p>
    </div>
  </div>
  <!-- replaced-image: slide-44-img-01.webp (ảnh trùng lặp slide-43-img-02.webp — ảnh thực tế vỏ DIP-16 SN74LS193N) -->
  <!-- replaced-image: slide-44-img-03.png (ảnh trùng lặp slide-43-img-01.png — sơ đồ chân DIP-16 IC 74LS193) -->
  <aside class="notes">Giới thiệu chi tiết ảnh thực tế vỏ DIP-16, sơ đồ khối bên trong và mô phỏng động mạch lắp thực hành 74LS193 trên Proteus (trích Slide 43–44 giáo án gốc): giải thích vai trò chân TCU (Carry) và TCD (Borrow) dùng để mắc nối tầng nhiều IC tạo bộ đếm 8 bit, 12 bit.</aside>
</section>

<!-- Slide 35: Quiz củng cố 4 (TF - 74LS191) -->
<section>
  <h2>CỦNG CỐ 4 — ĐÚNG HAY SAI? (VI MẠCH 74LS191)</h2>
  <div data-widget="quiz" data-config='{
    "type": "tf",
    "question": "Vi mạch đếm nhị phân tiến/lùi 4 bit đồng bộ 74LS191 có chân xóa bất đồng bộ Clear (\\(\\overline{\\text{CLR}}\\)) giống như 74LS161 và 74LS193.",
    "correct": false,
    "explanation": "Sai! 74LS191 là bộ đếm nhị phân tiến/lùi 4 bit (Mod-16) có chân nạp song song không đồng bộ \\(\\overline{\\text{LOAD}}\\), cho phép \\(\\overline{\\text{CTEN}}\\) và chọn chiều \\(D/\\bar{U}\\), nhưng KHÔNG có chân Clear/Reset."
  }'></div>
  <aside class="notes">Củng cố lại thông số dễ nhầm nhất trong bảng IC đếm: 74LS191 không có chân Clear/Reset. Hỏi thêm học viên cách reset 74LS191 bằng chân LOAD.</aside>
</section>

<!-- Slide 36: Quiz củng cố 5 (MCQ - Chuyển đổi JK từ T, verify: kmap) -->
<section>
  <h2>CỦNG CỐ 5 — CHUYỂN ĐỔI FLIP-FLOP T → JK</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Để xây dựng một Flip-Flop JK từ một Flip-Flop T và các cổng logic tổ hợp, biểu thức đầu vào kích thích T theo các biến J, K, Q là:",
    "options": [
      "J·\u003cspan class=\"over\"\u003eQ\u003c/span\u003e + K·Q",
      "J ⊕ K",
      "J·Q + K·\u003cspan class=\"over\"\u003eQ\u003c/span\u003e",
      "J + K"
    ],
    "correct": 0,
    "explanation": "Cần T = 1 khi trạng thái phải đổi: khi Q = 0 và J = 1 (tích \\(J\\bar{Q}\\)), hoặc khi Q = 1 và K = 1 (tích \\(KQ\\)). Do đó \\(T = J\\bar{Q} + KQ\\). Biểu thức \\(J \\oplus K\\) là sai vì khi J = K = 1 (cần đảo) thì \\(J \\oplus K = 0\\) (lại giữ nguyên)!",
    "verify": {
      "kind": "kmap",
      "vars": 3,
      "varNames": ["J", "K", "Q"],
      "minterms": [3, 4, 6, 7]
    }
  }'></div>
  <aside class="notes">Câu hỏi khắc sâu công thức chuyển đổi T = J·Q̄ + K·Q (được verify tự động bằng bảng chân trị 3 biến J, K, Q), triệt tiêu lỗi sai kinh điển T = J ⊕ K.</aside>
</section>

<!-- Slide 37: Hệ thống Bài tập thiết kế bộ đếm đồng bộ (BT1 - BT4) -->
<section>
  <h2>Hệ thống bài tập thiết kế bộ đếm đồng bộ (BT1–BT4)</h2>
  <div class="card fragment fade-up" style="font-size:0.84em;">
    <ol>
      <li><strong>Bài tập 1 (Ví dụ 1 — Nhóm 5):</strong> Thiết kế bộ đếm thuận đồng bộ mã BCD hệ số đếm \(K_đ = 4\), dùng <strong>JK-FF</strong>.</li>
      <li><strong>Bài tập 2 (Nhóm 6):</strong> Thiết kế bộ đếm thuận đồng bộ mã BCD hệ số đếm \(K_đ = 5\), dùng <strong>JK-FF</strong>.</li>
      <li><strong>Bài tập 3:</strong> Thiết kế bộ đếm thuận đồng bộ mã BCD hệ số đếm \(K_đ = 6\), dùng <strong>D-FF</strong>.</li>
      <li><strong>Bài tập 4:</strong> Thiết kế bộ đếm thuận đồng bộ mã <strong>GRAY</strong> hệ số đếm \(K_đ = 6\), dùng <strong>T-FF</strong>.</li>
    </ol>
  </div>
  <div class="card-warn fragment fade-up" style="font-size:0.82em;margin-top:0.35em;">
    <p><strong>Lưu ý chuyên môn quan trọng cho Bài tập 4 (Chu trình Gray \(K_đ = 6\) tuần hoàn):</strong></p>
    <ul>
      <li>Nếu cắt ngang bảng Gray chuẩn từ 0 đến 5 (<code>000 → 001 → 011 → 010 → 110 → 111</code>), bước quay vòng <code>111 → 000</code> làm <strong>cả 3 bit đổi cùng lúc</strong> — phá vỡ tính đơn khoảng cách (khoảng cách Hamming = 1) của mã Gray!</li>
      <li>Để tạo <strong>chu trình Gray \(K_đ = 6\) tuần hoàn khép kín</strong> thực sự, chọn 6 đỉnh tạo chu trình đơn trên lập phương 3 bit, ví dụ: <code>000 → 001 → 011 → 010 → 110 → 100 → 000</code> (mọi bước chuyển kể cả quay vòng chỉ đổi đúng <strong>1 bit</strong>).</li>
    </ul>
  </div>
  <aside class="notes">Giao BT1–BT4 đúng theo Slide 26 và Slide 41 giáo án gốc. Nhấn mạnh phân tích toán học của chu trình Gray tuần hoàn K_đ = 6 để nhóm làm BT4 chọn đúng graph trạng thái trước khi lập bảng kích thích T-FF.</aside>
</section>

<!-- Slide 38: Hệ thống Bài tập thiết kế bộ đếm đồng bộ (BT5 - BT8) + Quiz phân tích -->
<section>
  <h2>Hệ thống bài tập thiết kế (BT5–BT8) &amp; Kiểm tra tự phục hồi</h2>
  <div class="card fragment fade-up" style="font-size:0.8em;">
    <ol start="5">
      <li><strong>Bài tập 5 (Nhóm 1):</strong> Thiết kế bộ đếm nghịch đồng bộ mã BCD hệ số đếm \(K_đ = 4\), dùng <strong>JK-FF</strong>.</li>
      <li><strong>Bài tập 6 (Nhóm 2):</strong> Thiết kế bộ đếm nghịch đồng bộ mã BCD hệ số đếm \(K_đ = 5\), dùng <strong>T-FF</strong>.</li>
      <li><strong>Bài tập 7 (Nhóm 3):</strong> Thiết kế bộ đếm nghịch đồng bộ mã <strong>GRAY</strong> hệ số đếm \(K_đ = 5\), dùng <strong>T-FF</strong>. <span class="fg-muted">(Lưu ý: đồ thị lập phương 3 bit lưỡng phân không có chu trình lẻ đơn khoảng cách, nên bước quay vòng của chuỗi 5 trạng thái đổi 2 bit.)</span></li>
      <li><strong>Bài tập 8 (Nhóm 4):</strong> Thiết kế bộ đếm <strong>thuận – nghịch</strong> đồng bộ mã BCD hệ số đếm \(K_đ = 4\), dùng <strong>JK-FF</strong> (thêm ngõ vào điều khiển chiều \(M\)).</li>
    </ol>
  </div>
  <div data-widget="quiz" data-config='{
    "type": "fill",
    "question": "Củng cố 6 (Phân tích): Trong Ví dụ 3 (bộ đếm lùi 5→0 dùng D-FF với \\(D_2 = Q_2 Q_0 + \\bar{Q}_2 \\bar{Q}_1 \\bar{Q}_0\\), \\(D_1 = Q_2 \\bar{Q}_0 + Q_1 Q_0\\), \\(D_0 = \\bar{Q}_0\\)), nếu nhiễu đưa mạch vào trạng thái thừa 110 (6), sau 1 xung CLK mạch tự phục hồi về số thập phân nào?",
    "correct": "3",
    "answers": ["3", "011", "3 (011)", "011 (3)"],
    "placeholder": "Nhập giá trị thập phân (0–7)...",
    "explanation": "Thay Q₂ = 1, Q₁ = 1, Q₀ = 0 vào ba phương trình: D₂ = 1·0 + 0 = 0; D₁ = 1·1 + 1·0 = 1; D₀ = 1. Trạng thái kế tiếp là 011₂ = 3₁₀ (nằm trong chu trình hợp lệ 5→0)."
  }'></div>
  <aside class="notes">Giao đầy đủ BT5–BT8 theo Slide 41–42 giáo án gốc và cho cả lớp tự tính nhanh câu Củng cố 6 để luyện kỹ năng kiểm tra tự phục hồi mạch đếm.</aside>
</section>

<!-- Slide 39: Tổng kết & Hướng dẫn tự học — nghiên cứu (PPTX S45) -->
<section>
  <h2>TỔNG KẾT &amp; HƯỚNG DẪN NGHIÊN CỨU</h2>
  <div class="columns">
    <div class="column-50">
      <div class="card-accent">
        <h3 class="fg-accent">Trọng tâm cần ghi nhớ</h3>
        <ul style="font-size:0.84em;">
          <li class="fragment fade-up"><strong>Hệ tuần tự:</strong> ngõ ra phụ thuộc cả ngõ vào hiện tại và trạng thái nhớ \(Q_n\).</li>
          <li class="fragment fade-up"><strong>4 loại Flip-Flop:</strong> RS-NOR (\(S\cdot R=0\)), RS-NAND (\(\bar{S}=\bar{R}=0\) cấm), D (\(Q_{n+1}=D\)), JK (\(Q_{n+1}=J\bar{Q}_n+\bar{K}Q_n\)), T (\(Q_{n+1}=T\oplus Q_n\)) và bảng đầu vào kích.</li>
          <li class="fragment fade-up"><strong>Quy trình 4 bước:</strong> Graph → Số FF → Bảng chuyển đổi + K-map (+ tự phục hồi) → Sơ đồ mạch.</li>
          <li class="fragment fade-up"><strong>IC đếm 74LS:</strong> 74LS90, 74LS161, 74LS191 (<em>không có Clear</em>), 74LS192, 74LS193.</li>
        </ul>
      </div>
    </div>
    <div class="column-50">
      <div class="card">
        <h3 class="fg-accent">Hướng dẫn tự học &amp; nghiên cứu</h3>
        <ol style="font-size:0.84em;">
          <li class="fragment fade-up">Hoàn thành theo nhóm hệ thống bài tập <strong>BT1–BT8</strong> về bộ đếm đồng bộ và mô phỏng kiểm chứng trên <strong>Proteus / CircuitJS</strong>.</li>
          <li class="fragment fade-up"><strong>Câu hỏi nghiên cứu 1:</strong> Trình bày khái niệm và đặc điểm của <em>bộ đếm không đồng bộ</em>?</li>
          <li class="fragment fade-up"><strong>Câu hỏi nghiên cứu 2:</strong> Trình bày phương pháp thiết kế <em>bộ đếm không đồng bộ</em> (\(K_đ = 2^n\) và \(K_đ\) ≠ \(2^n\))?</li>
        </ol>
        <p class="hint" style="margin-top:0.4em;">Tài liệu: Giáo trình Kỹ thuật Xung số – Vi xử lý (Học viện Hải quân); Datasheet Texas Instruments họ 74LS90/161/191/192/193.</p>
      </div>
    </div>
  </div>
  <aside class="notes">Tổng kết bài học, nhắc các nhóm nộp kết quả thiết kế và mô phỏng BT1–BT8, giao đúng 2 câu hỏi nghiên cứu chuẩn bị cho bài Bộ đếm không đồng bộ (theo Slide 45 giáo án gốc).</aside>
</section>
