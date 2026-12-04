@@TITLE@@
Bài 2.2 — Biểu diễn & Rút gọn hàm logic
@@THEME_OVERRIDE@@
.card-box {
  background: var(--bg-card);
  padding: 0.6em 0.9em;
  border-radius: var(--radius);
  border: 1px solid var(--border-color);
  margin-bottom: 0.45em;
}
.card-accent {
  background: var(--bg-card);
  padding: 0.6em 0.9em;
  border-radius: var(--radius);
  border-left: 4px solid var(--accent);
  margin-bottom: 0.45em;
}
.widget-row {
  display: flex;
  gap: 1em;
  justify-content: center;
  align-items: flex-start;
  flex-wrap: wrap;
  max-width: 100%;
}
.table-wrap {
  width: 100%;
  overflow-x: auto;
}
.mono {
  font-family: 'Consolas', 'Fira Code', monospace;
  overflow-wrap: anywhere;
}
.card-box .katex-display {
  font-size: 0.84em;
  overflow-x: auto;
}
.reveal .columns {
  flex-wrap: wrap;
}
.reveal .column,
.reveal .column-50 {
  min-width: 0;
  flex: 1 1 320px;
}
@@SLIDES@@
<!-- ========== 1. BÌA & QUAY SỐ ========== -->

<section class="slide-center">
  <h3 class="fg-muted" style="font-weight:400;">Học viện Hải quân — Khoa Kỹ thuật Cơ sở</h3>
  <h4 class="fg-muted" style="font-weight:400;">Bộ môn Kỹ thuật Xung số – Vi xử lý</h4>
  <h1 style="margin-top:0.45em;">BÀI 2.2: BIỂU DIỄN &amp; RÚT GỌN HÀM LOGIC</h1>
  <p class="subtitle">Học phần: Kỹ thuật Xung số – Vi xử lý (Mục 2.1.3 &amp; 2.1.4)</p>
  <p class="hint">Phím mũi tên điều hướng &bull; M mở mục lục &bull; B bảng đen &bull; C bút vẽ &bull; S ghi chú &bull; R hiện đáp án</p>
  <aside class="notes">Chào lớp, giới thiệu nội dung tiếp nối của phần 2.1 Đại số logic: phương pháp biểu diễn hàm logic (bảng trạng thái, dạng chuẩn tắc tuyển/hội, bìa Karnaugh) và rút gọn hàm logic tối ưu.</aside>
</section>

<section class="slide-center">
  <h2>CHỌN HỌC VIÊN KIỂM TRA BÀI CŨ</h2>
  <div data-widget="random-picker" data-config='{"max": 23}'></div>
  <aside class="notes">Quay số ngẫu nhiên gọi học viên kiểm tra bài cũ (kiến thức mã số và các phần tử logic cơ bản từ Bài 2.1).</aside>
</section>

<!-- ========== 2. KIỂM TRA BÀI CŨ (1 CÂU/SLIDE) ========== -->

<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 1</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Cho X = 1000 ở mã BCD (tức nhị phân 1000). Giá trị tương ứng của X ở mã Gray là gì?",
    "options": ["1011", "1100", "0100", "1110"],
    "correct": 1,
    "explanation": "Giữ MSB = 1, XOR các cặp bit kề của 1000: 1⊕0=1, 0⊕0=0, 0⊕0=0 → mã Gray = 1100 (còn mã XS3 = 1000 + 0011 = 1011).",
    "verify": {"kind": "radix", "from": "bin", "to": "gray", "value": "1000"}
  }'></div>
  <aside class="notes">Gọi học viên giải thích cách chuyển 1000 sang mã Gray (1100) và nhắc thêm kết quả mã XS3 = 1011 đúng theo câu hỏi 1 trong giáo án gốc.</aside>
</section>

<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 2</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Cho X = 0101 ở mã Gray. Giá trị của X ở mã BCD 8421 và mã XS3 lần lượt là gì?",
    "options": [
      "BCD = 0101, XS3 = 1000",
      "BCD = 0110, XS3 = 1001",
      "BCD = 0111, XS3 = 1010",
      "BCD = 0100, XS3 = 0111"
    ],
    "correct": 1,
    "explanation": "Gray 0101 → nhị phân: B₃=0, B₂=0⊕1=1, B₁=1⊕0=1, B₀=1⊕1=0 → 0110 (số 6). Do đó BCD = 0110 và XS3 = 0110 + 0011 = 1001.",
    "verify": {"kind": "radix", "from": "gray", "to": "bcd", "value": "0101"}
  }'></div>
  <aside class="notes">Lưu ý học viên: phải chuyển Gray → nhị phân trước (0101 → 0110 = 6), sau đó mới cộng 0011 để ra XS3 = 1001, tránh nhầm cộng trực tiếp 0011 vào mã Gray.</aside>
</section>

<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 3</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Với phần tử XOR 2 đầu vào (Y = A ⊕ B), khi A = 1 và B = 1 thì ngõ ra Y bằng bao nhiêu?",
    "options": ["0", "1", "x (tùy định)", "Bằng A"],
    "correct": 0,
    "explanation": "Phần tử XOR cho Y = 1 khi hai đầu vào khác nhau (01 hoặc 10) và Y = 0 khi hai đầu vào giống nhau (00 hoặc 11).",
    "verify": {"kind": "gate", "gate": "XOR", "inputs": [1, 1]}
  }'></div>
  <aside class="notes">Ôn nhanh đặc trưng cổng XOR; có thể hỏi thêm học viên nhắc miệng bảng trạng thái cổng AND và OR.</aside>
</section>

<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 4</h2>
  <div data-widget="quiz" data-config='{
    "type": "tf",
    "question": "Với phần tử OR 2 đầu vào, ngõ ra Y = 0 khi và chỉ khi cả hai đầu vào A = 0 và B = 0.",
    "correct": true,
    "explanation": "Đúng. Phần tử OR (Y = A + B) chỉ bằng 0 khi mọi đầu vào đều bằng 0; chỉ cần ít nhất 1 đầu vào bằng 1 thì Y = 1."
  }'></div>
  <aside class="notes">Chốt phần kiểm tra bài cũ và dẫn dắt sang bài mới: khi hàm logic có 3–4 biến phức tạp, cần biểu diễn chuẩn và rút gọn để giảm số cổng IC thực tế.</aside>
</section>

<!-- ========== 3. MỤC ĐÍCH — YÊU CẦU — NỘI DUNG ========== -->

<section>
  <h2>MỤC ĐÍCH — YÊU CẦU (CĐR1–CĐR4)</h2>
  <div class="justify-list" style="max-width:980px;margin:0 auto;">
    <p class="fragment fade-up"><strong class="fg-accent">A. Mục đích:</strong> Trang bị phương pháp biểu diễn hàm logic đầy đủ (bảng trạng thái, chuẩn tắc tuyển/hội, bìa Karnaugh) và kỹ thuật tối ưu hóa hàm logic nhằm giảm số lượng phần tử khi thiết kế mạch tổ hợp và hệ tuần tự.</p>
    <p class="fragment fade-up"><strong class="fg-accent">B. Yêu cầu chuẩn đầu ra:</strong></p>
    <ul>
      <li class="fragment fade-up"><strong>CĐR1:</strong> Trình bày chính xác khái niệm tích chuẩn (minterm), tổng chuẩn (maxterm), trạng thái tùy định và cấu trúc bìa Karnaugh 2, 3, 4 biến.</li>
      <li class="fragment fade-up"><strong>CĐR2:</strong> Vận dụng các định luật đại số logic và quy tắc khoanh nhóm \(2^k\) ô trên bìa Karnaugh để rút gọn tối ưu hàm logic theo cả dạng CTT (SOP) và CTH (POS).</li>
      <li class="fragment fade-up"><strong>CĐR3:</strong> Chuyển đổi linh hoạt giữa bảng trạng thái, biểu thức đại số và bìa Karnaugh để chuẩn bị thiết kế mạch tổ hợp.</li>
      <li class="fragment fade-up"><strong>CĐR4:</strong> Chủ động thực hành giải bài tập rút gọn hàm logic và thảo luận nhóm chuẩn bị cho bài mạch tổ hợp.</li>
    </ul>
  </div>
  <aside class="notes">Nhấn mạnh tầm quan trọng của CĐR2: rút gọn đúng hàm logic giúp tiết kiệm vi mạch, giảm công suất tiêu thụ và trễ truyền tín hiệu.</aside>
</section>

<section>
  <h2>NỘI DUNG BÀI HỌC (2.1.3 &amp; 2.1.4)</h2>
  <div class="columns" style="max-width:960px;margin:0 auto;">
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-accent">2.1.3. Biểu diễn hàm logic</h3>
        <ul>
          <li>Bảng trạng thái (bảng chân lý)</li>
          <li>Biểu thức đại số: dạng chuẩn tắc tuyển (CTT / SOP)</li>
          <li>Biểu thức đại số: dạng chuẩn tắc hội (CTH / POS)</li>
          <li>Biểu diễn trên bìa Karnaugh</li>
        </ul>
      </div>
    </div>
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-accent">2.1.4. Rút gọn hàm logic</h3>
        <ul>
          <li>Phương pháp đại số (vận dụng các định luật ĐSLG)</li>
          <li>Phương pháp bìa Karnaugh (nhóm \(2^k\) ô, \(k \le n\))</li>
          <li>Ví dụ rút gọn 3 biến, 4 biến (CTT &amp; CTH)</li>
          <li>Bài tập vận dụng &amp; củng cố</li>
        </ul>
      </div>
    </div>
  </div>
  <aside class="notes">Phác thảo 2 mạch kiến thức chính của buổi học: biểu diễn trước, rút gọn sau.</aside>
</section>

<!-- ========== 4. BIỂU DIỄN HÀM LOGIC ========== -->

<section>
  <h2>2.1.3. Biểu diễn hàm logic — Bảng trạng thái</h2>
  <p>Hàm 3 biến: <strong class="fg-accent mono">Y = f(X₂, X₁, X₀) = X₂·X₁ + <span class="over">X₁</span>·X₀</strong></p>
  <div class="columns" style="max-width:980px;margin:0 auto;align-items:center;">
    <div class="column-50">
      <div class="table-wrap">
        <table class="truth-table" data-verify-expr="X₂*X₁+!X₁*X₀">
          <thead>
            <tr><th>TT</th><th>X₂</th><th>X₁</th><th>X₀</th><th>Y</th></tr>
          </thead>
          <tbody>
            <tr><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>1</td><td>0</td><td>0</td><td>1</td><td class="fg-green"><strong>1</strong></td></tr>
            <tr><td>2</td><td>0</td><td>1</td><td>0</td><td>0</td></tr>
            <tr><td>3</td><td>0</td><td>1</td><td>1</td><td>0</td></tr>
            <tr><td>4</td><td>1</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>5</td><td>1</td><td>0</td><td>1</td><td class="fg-green"><strong>1</strong></td></tr>
            <tr><td>6</td><td>1</td><td>1</td><td>0</td><td class="fg-green"><strong>1</strong></td></tr>
            <tr><td>7</td><td>1</td><td>1</td><td>1</td><td class="fg-green"><strong>1</strong></td></tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="column-50" style="text-align:center;">
      <p class="hint">Tập minterm \(Y = \sum(1, 5, 6, 7)\) khớp 100% với bảng trạng thái:</p>
      <div data-widget="kmap" data-config='{"vars": 3, "minterms": [1, 5, 6, 7], "varNames": ["X₂", "X₁", "X₀"], "expected": "X₂*X₁+!X₁*X₀"}'></div>
    </div>
  </div>
  <aside class="notes">Kiểm chứng từng dòng của bảng trạng thái cho Y = X₂X₁ + X̄₁X₀: khi X₁=0 và X₀=1 thì Y=1 (dòng 1, 5); khi X₂=1 và X₁=1 thì Y=1 (dòng 6, 7). Tập minterm chính xác là {1, 5, 6, 7} và cột Y là 0,1,0,0,0,1,1,1.</aside>
</section>

<section>
  <h2>Tích chuẩn (Minterm) &amp; Dạng chuẩn tắc tuyển (CTT / SOP)</h2>
  <!-- replaced-image: slide-09-img-01.png (thay ảnh chụp định nghĩa CTT/SOP bằng bố cục thẻ HTML + KaTeX thích ứng Sáng/Tối) -->
  <div style="max-width:960px;margin:0 auto;">
    <div class="card-accent fragment fade-up">
      <p><strong class="fg-accent">Tích chuẩn \(m_i\)</strong> (\(0 \le i \le 2^n - 1\)): là số hạng <strong>tích (AND)</strong> đủ mặt cả \(n\) biến của hàm logic (ví dụ \(X_2, X_1, X_0\), tương đương ký hiệu \(A, B, C\)).</p>
      <p><strong>Quy ước:</strong> biến nhận giá trị <code>0</code> thì lấy đảo (\(\bar{X}\)); biến nhận giá trị <code>1</code> thì giữ nguyên (\(X\)).</p>
    </div>
    <div class="card-box fragment fade-up">
      <p><strong class="fg-accent">Dạng chuẩn tắc tuyển (CTT / Canonical SOP):</strong> tổng (OR) của tất cả các tích chuẩn ứng với tổ hợp làm \(Y = 1\):</p>
      <p style="text-align:center;">$$Y = \sum m_i \qquad \text{(kèm trạng thái tùy định } d_j \text{ nếu có)}$$</p>
    </div>
    <div class="card-box fragment fade-up">
      <p><strong class="fg-accent">Trạng thái tùy định (Don't-care, ký hiệu <code>x</code> hoặc <code>d</code>):</strong> tổ hợp không xuất hiện trong thực tế, được phép gán <code>0</code> hoặc <code>1</code> để rút gọn tối ưu nhất.</p>
    </div>
  </div>
  <aside class="notes">Giải thích ngắn gọn: mỗi dòng có Y = 1 trong bảng trạng thái đóng góp đúng một minterm m_i vào tổng chính tắc. Thống nhất dùng ký hiệu biến X₂, X₁, X₀ (3 biến) và X₃, X₂, X₁, X₀ (4 biến) xuyên suốt bài theo đúng giáo trình HVHQ.</aside>
</section>

<section>
  <h2>Ví dụ biểu diễn dạng chuẩn tắc tuyển (SOP)</h2>
  <!-- replaced-image: slide-10-img-01.png (thay ảnh chụp đề Ví dụ 1 SOP bằng bảng trạng thái và widget kmap tương tác) -->
  <p class="mono">Hàm 3 biến: <strong class="fg-accent">\(Y(X_2, X_1, X_0) = \sum(4, 5);\; d(2)\)</strong> — biểu diễn dạng tích chuẩn &amp; rút gọn:</p>
  <div class="columns" style="max-width:980px;margin:0 auto;align-items:center;">
    <div class="column-50">
      <div class="table-wrap">
        <table class="truth-table" data-verify-expr="X₂*!X₁">
          <thead>
            <tr><th>TT</th><th>X₂</th><th>X₁</th><th>X₀</th><th>Y</th></tr>
          </thead>
          <tbody>
            <tr><td>0</td><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>1</td><td>0</td><td>0</td><td>1</td><td>0</td></tr>
            <tr><td>2</td><td>0</td><td>1</td><td>0</td><td class="fg-accent"><strong>x</strong></td></tr>
            <tr><td>3</td><td>0</td><td>1</td><td>1</td><td>0</td></tr>
            <tr><td>4</td><td>1</td><td>0</td><td>0</td><td class="fg-green"><strong>1</strong></td></tr>
            <tr><td>5</td><td>1</td><td>0</td><td>1</td><td class="fg-green"><strong>1</strong></td></tr>
            <tr><td>6</td><td>1</td><td>1</td><td>0</td><td>0</td></tr>
            <tr><td>7</td><td>1</td><td>1</td><td>1</td><td>0</td></tr>
          </tbody>
        </table>
      </div>
      <p class="fragment fade-up mono">\(Y = m_4 + m_5 = X_2\bar{X}_1\bar{X}_0 + X_2\bar{X}_1 X_0 = \mathbf{X_2\bar{X}_1}\)</p>
    </div>
    <div class="column-50" style="text-align:center;">
      <div data-widget="kmap" data-config='{"vars": 3, "minterms": [4, 5], "dontCares": [2], "varNames": ["X₂", "X₁", "X₀"], "expected": "X₂*!X₁"}'></div>
    </div>
  </div>
  <aside class="notes">Cho học viên thấy ô x (m₂) không kề với cặp ô 4–5 nên không cần đưa vào nhóm; hai ô 4 và 5 gộp lại cho kết quả gọn Y = X₂·X̄₁.</aside>
</section>

<section>
  <h2>Tổng chuẩn (Maxterm) &amp; Dạng chuẩn tắc hội (CTH / POS)</h2>
  <!-- replaced-image: slide-11-img-01.png (thay ảnh chụp định nghĩa CTH/POS bằng bố cục thẻ HTML + KaTeX thích ứng Sáng/Tối) -->
  <div style="max-width:960px;margin:0 auto;">
    <div class="card-accent fragment fade-up">
      <p><strong class="fg-accent">Tổng chuẩn \(M_i\)</strong> (\(0 \le i \le 2^n - 1\)): là số hạng <strong>tổng (OR)</strong> đủ mặt cả \(n\) biến của hàm logic.</p>
      <p><strong>Quy ước (ngược với minterm):</strong> biến nhận giá trị <code>0</code> thì giữ nguyên (\(X\)); biến nhận giá trị <code>1</code> thì lấy đảo (\(\bar{X}\)).</p>
    </div>
    <div class="card-box fragment fade-up">
      <p><strong class="fg-accent">Dạng chuẩn tắc hội (CTH / Canonical POS):</strong> tích (AND) của tất cả các tổng chuẩn ứng với tổ hợp làm \(Y = 0\):</p>
      <p style="text-align:center;">$$Y = \prod M_i \qquad \text{(kèm trạng thái tùy định } d_j \text{ nếu có)}$$</p>
    </div>
    <div class="card-box fragment fade-up">
      <p>Ví dụ với 3 biến \((X_2, X_1, X_0)\): tổ hợp <code>011</code> (chỉ số 3) ứng với tổng chuẩn \(M_3 = X_2 + \bar{X}_1 + \bar{X}_0\).</p>
    </div>
  </div>
  <aside class="notes">Nhấn mạnh quy ước maxterm: sở dĩ biến = 1 phải lấy đảo là để khi thay tổ hợp đó vào tổng M_i thì mọi số hạng đều bằng 0, kéo cả tích Y về 0.</aside>
</section>

<section>
  <h2>Ví dụ biểu diễn &amp; rút gọn dạng chuẩn tắc hội (POS)</h2>
  <p class="mono">Hàm 3 biến: <strong class="fg-accent">\(Y(X_2, X_1, X_0) = \prod(3, 6);\; d(1)\)</strong></p>
  <div class="columns" style="max-width:980px;margin:0 auto;align-items:center;">
    <div class="column-50">
      <div class="table-wrap">
        <table class="truth-table" data-verify-expr="(X₂+!X₀)*(!X₂+!X₁+X₀)">
          <thead>
            <tr><th>TT</th><th>X₂</th><th>X₁</th><th>X₀</th><th>Y</th></tr>
          </thead>
          <tbody>
            <tr><td>0</td><td>0</td><td>0</td><td>0</td><td class="fg-green">1</td></tr>
            <tr><td>1</td><td>0</td><td>0</td><td>1</td><td class="fg-accent"><strong>x</strong></td></tr>
            <tr><td>2</td><td>0</td><td>1</td><td>0</td><td class="fg-green">1</td></tr>
            <tr><td>3</td><td>0</td><td>1</td><td>1</td><td class="fg-red"><strong>0</strong></td></tr>
            <tr><td>4</td><td>1</td><td>0</td><td>0</td><td class="fg-green">1</td></tr>
            <tr><td>5</td><td>1</td><td>0</td><td>1</td><td class="fg-green">1</td></tr>
            <tr><td>6</td><td>1</td><td>1</td><td>0</td><td class="fg-red"><strong>0</strong></td></tr>
            <tr><td>7</td><td>1</td><td>1</td><td>1</td><td class="fg-green">1</td></tr>
          </tbody>
        </table>
      </div>
      <p class="fragment fade-up mono">Kết quả POS tối ưu: <strong class="fg-green">Y = (X₂ + <span class="over">X₀</span>)·(<span class="over">X₂</span> + <span class="over">X₁</span> + X₀)</strong></p>
    </div>
    <div class="column-50" style="text-align:center;">
      <div data-widget="kmap" data-config='{"vars": 3, "mode": "pos", "maxterms": [3, 6], "dontCares": [1], "varNames": ["X₂", "X₁", "X₀"], "expected": "(X₂+!X₀)*(!X₂+!X₁+X₀)"}'></div>
      <p class="hint">Nhóm ô 0 tại (3) kết hợp tùy định (1) → \((X_2 + \bar{X}_0)\); ô 0 tại (6) đứng riêng → \((\bar{X}_2 + \bar{X}_1 + X_0)\).</p>
    </div>
  </div>
  <aside class="notes">Chỉ rõ tác dụng của trạng thái tùy định d(1) ở chế độ POS: gộp ô 3 (011) với ô tùy định 1 (001) khử được biến X₁, rút gọn M₃ thành (X₂ + X̄₀), còn ô 6 (110) giữ nguyên (X̄₂ + X̄₁ + X₀).</aside>
</section>

<section>
  <h2>Đối chiếu hai dạng biểu diễn: CTT (SOP) vs CTH (POS)</h2>
  <!-- replaced-image: slide-13-img-01.png (thay ảnh bảng so sánh CTT/CTH tĩnh bằng bảng HTML thích ứng chế độ Sáng/Tối) -->
  <div class="table-wrap" style="max-width:920px;margin:0 auto;">
    <table>
      <thead>
        <tr><th>Tiêu chí</th><th>Chuẩn tắc tuyển (CTT / SOP)</th><th>Chuẩn tắc hội (CTH / POS)</th></tr>
      </thead>
      <tbody>
        <tr><td>Ký hiệu</td><td class="mono fg-green">\(Y = \sum m_i\)</td><td class="mono fg-red">\(Y = \prod M_i\)</td></tr>
        <tr><td>Cấu trúc biểu thức</td><td>Tổng của các tích (OR của các AND)</td><td>Tích của các tổng (AND của các OR)</td></tr>
        <tr><td>Giá trị quan tâm</td><td>Các tổ hợp làm <strong class="fg-green">Y = 1</strong> (và tùy định <code>x</code>)</td><td>Các tổ hợp làm <strong class="fg-red">Y = 0</strong> (và tùy định <code>x</code>)</td></tr>
        <tr><td>Khi biến \(X = 0\)</td><td class="mono">Ghi <span class="over">X</span> (có bù)</td><td class="mono">Ghi X (không bù)</td></tr>
        <tr><td>Khi biến \(X = 1\)</td><td class="mono">Ghi X (không bù)</td><td class="mono">Ghi <span class="over">X</span> (có bù)</td></tr>
      </tbody>
    </table>
  </div>
  <aside class="notes">Bảng tổng hợp đối ngẫu giúp học viên chọn nhanh dạng nào có ít số hạng hơn: ít số 1 dùng CTT, ít số 0 dùng CTH.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh 1 — Giá trị hàm logic</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Với hàm logic Y = X₂·X₁ + &lt;span class=\"over\"&gt;X₁&lt;/span&gt;·X₀, khi (X₂, X₁, X₀) = (1, 0, 1) thì giá trị Y bằng bao nhiêu?",
    "options": ["0", "1", "x (tùy định)", "Không xác định"],
    "correct": 1,
    "explanation": "Thay X₂=1, X₁=0, X₀=1: Y = 1·0 + 1·1 = 0 + 1 = 1 (ứng với minterm m₅).",
    "verify": {"kind": "expr", "expr": "X₂*X₁+!X₁*X₀", "inputs": {"X₂": 1, "X₁": 0, "X₀": 1}}
  }'></div>
  <aside class="notes">Kiểm tra nhanh kỹ năng tính giá trị biểu thức logic và đối chiếu với chỉ số minterm m₅.</aside>
</section>

<!-- ========== 5. RÚT GỌN BẰNG PHƯƠNG PHÁP ĐẠI SỐ ========== -->

<section>
  <h2>2.1.4a. Rút gọn bằng phương pháp đại số — VD1</h2>
  <div class="card-box" style="max-width:920px;margin:0 auto 0.45em;">
    <p><strong>Phương pháp:</strong> Vận dụng các tính chất và định luật ĐSLG (phân bố, bù, đồng nhất, hấp thụ, nuốt) để khử biến thừa.</p>
  </div>
  <div data-widget="boolean-steps" data-config='{"example": 2}'></div>
  <aside class="notes">Bấm từng bước rút gọn X̄₁X₂ + X₁X₂ = X₂(X̄₁ + X₁) = X₂·1 = X₂; yêu cầu học viên gọi tên định luật trước mỗi lần bấm Bước tiếp.</aside>
</section>

<section>
  <h2>Rút gọn bằng phương pháp đại số — VD2</h2>
  <div class="card-box" style="max-width:920px;margin:0 auto 0.45em;">
    <p><strong>Gợi ý:</strong> Kết hợp định luật phân bố \(X_1(X_2 + X_3) = X_1X_2 + X_1X_3\), tính chất bù và định luật nuốt \(X_2 + \bar{X}_2 X_3 = X_2 + X_3\).</p>
  </div>
  <div data-widget="boolean-steps" data-config='{"example": 3}'></div>
  <aside class="notes">Nhấn mạnh hạn chế của phương pháp đại số: với hàm 3–4 biến trở lên, việc chọn đúng định luật phụ thuộc kinh nghiệm và khó chắc đã tối thiểu; vì vậy cần phương pháp bìa Karnaugh.</aside>
</section>

<!-- ========== 6. RÚT GỌN BẰNG BÌA KARNAUGH ========== -->

<section>
  <h2>2.1.4b. Phương pháp bìa Karnaugh — Cấu trúc &amp; Quy tắc</h2>
  <div style="max-width:960px;margin:0 auto;">
    <div class="card-accent fragment fade-up">
      <p><strong>Cấu trúc bìa:</strong> Hàm \(n\) biến (\(X_{n-1}\dots X_0\), tương đương \(A, B, C, D\)) biểu diễn bằng bìa gồm <strong>\(2^n\) ô vuông</strong>; mỗi ô ứng với đúng một tổ hợp biến.</p>
    </div>
    <ul>
      <li class="fragment fade-up"><strong>Tính liền kề mã Gray:</strong> Thứ tự hàng/cột là <code>00, 01, 11, 10</code> — hai ô kế cận hoặc nằm ở <strong>cạnh đối diện / 4 góc</strong> chỉ khác nhau đúng <strong>1 biến</strong>.</li>
      <li class="fragment fade-up"><strong>Quy tắc khoanh nhóm:</strong> Mỗi vòng nhóm phải chứa đúng <strong class="fg-green">\(2^k\) ô</strong> kề nhau (<strong class="fg-accent">\(k \le n\)</strong>, tức \(1, 2, 4, 8, 16\) ô) và khử được đúng \(k\) biến thay đổi giá trị.</li>
      <li class="fragment fade-up"><strong>Chọn phủ tối ưu:</strong> Ưu tiên vòng nhóm lớn nhất (\(2^k\) lớn nhất), ít vòng nhóm nhất; một ô có thể thuộc nhiều nhóm nhưng mỗi nhóm phải có ít nhất 1 ô riêng.</li>
    </ul>
  </div>
  <aside class="notes">Nhấn mạnh hai điểm chuẩn hóa chuyên môn: (1) kích thước mỗi nhóm là 2^k ô với k ≤ n (không nhầm sang 2^n); (2) trục hàng/cột phải theo mã Gray và chỉ số ô có thể đánh theo mã nhị phân (không gọi nhầm thành BCD) hoặc theo mã Gray.</aside>
</section>

<section>
  <h2>Bìa Karnaugh: Đánh số theo mã Nhị phân vs mã Gray</h2>
  <!-- replaced-image: slide-08-img-01.png (thay ảnh chụp ví dụ mã nhị phân/Gray bằng cặp widget kmap đối chiếu trực quan binary vs gray) -->
  <p class="hint">Cùng hàm \(Y(X_2, X_1, X_0) = \sum(1, 3, 5, 7) = X_0\): đối chiếu trục <code>binary</code> (<code>00,01,10,11</code>) với trục chuẩn <code>gray</code> (<code>00,01,11,10</code>)</p>
  <div class="widget-row">
    <div style="text-align:center;">
      <h3 class="fg-red">Trục nhị phân (<code>00, 01, 10, 11</code>)</h3>
      <div data-widget="kmap" data-config='{"vars": 3, "indexing": "binary", "minterms": [1, 3, 5, 7], "varNames": ["X₂", "X₁", "X₀"], "expected": "X₀"}'></div>
      <p class="hint">Cột <code>01</code> → <code>10</code> đổi <strong>2 bit</strong> nên 4 ô 1 bị tách rời!</p>
    </div>
    <div style="text-align:center;">
      <h3 class="fg-green">Trục mã Gray (<code>00, 01, 11, 10</code>)</h3>
      <div data-widget="kmap" data-config='{"vars": 3, "indexing": "gray", "minterms": [1, 3, 5, 7], "varNames": ["X₂", "X₁", "X₀"], "expected": "X₀"}'></div>
      <p class="hint">Hai cột kề chỉ khác <strong>1 bit</strong> → 4 ô 1 gộp thành khối 2×2!</p>
    </div>
  </div>
  <div class="card-box" style="max-width:980px;margin:0.25em auto 0;padding:0.4em 0.75em;font-size:0.78em;">
    <p><strong>Lưu ý chỉ số ô (S08, S17–20):</strong> Trên bìa trục chuẩn Gray, chỉ số ô trong hàng có thể ghi theo <strong>mã nhị phân</strong> (<code>0, 1, 3, 2</code>) hoặc <strong>thứ tự mã Gray</strong> (<code>0, 1, 2, 3</code> vì <code>011</code> là từ mã Gray thứ 2) — luôn đối chiếu theo yêu cầu đề bài.</p>
  </div>
  <aside class="notes">Slide đối chiếu trực tiếp hai khái niệm hay nhầm trong PPTX S08 và S17–20: (1) Vì sao trục hàng/cột bắt buộc sắp theo mã Gray 00–01–11–10 (nhìn hình trái: cột 01 và 11 bị tách bởi cột 10 nên không khoanh liền khối được); (2) Khi đã cố định trục Gray, đánh số thứ tự từng ô theo nhị phân (0,1,3,2) hay theo mã Gray (0,1,2,3) phải bám đúng đề bài.</aside>
</section>

<section>
  <h2>Lập bìa Karnaugh 2 biến &amp; 3 biến (theo mã nhị phân)</h2>
  <p class="hint">Click trực tiếp vào các ô để đổi giá trị (0 → 1 → x) rồi bấm Rút gọn</p>
  <div class="widget-row">
    <div style="text-align:center;">
      <h3 class="fg-accent">Bìa 2 biến: \(Y(X_1, X_0) = \sum(0, 2)\)</h3>
      <div data-widget="kmap" data-config='{"vars": 2, "minterms": [0, 2], "varNames": ["X₁", "X₀"], "expected": "!X₀"}'></div>
    </div>
    <div style="text-align:center;">
      <h3 class="fg-accent">Bìa 3 biến: \(Y(X_2, X_1, X_0) = \sum(3, 7)\)</h3>
      <div data-widget="kmap" data-config='{"vars": 3, "minterms": [3, 7], "varNames": ["X₂", "X₁", "X₀"], "expected": "X₁*X₀"}'></div>
    </div>
  </div>
  <aside class="notes">Ví dụ bìa 2 biến bám đề PPTX S08: Y = Σ(0, 2) ghép cột X₀ = 0 thành nhóm 2 ô → Y = X̄₀. Trên bìa 3 biến, ô 3 (011) và ô 7 (111) ghép thành nhóm 2 ô khử X₂ còn Y = X₁X₀.</aside>
</section>

<section>
  <h2>Tương ứng Bảng trạng thái → Bìa Karnaugh</h2>
  <div class="columns" style="max-width:920px;margin:0 auto;align-items:center;">
    <div class="column-50">
      <div class="table-wrap">
        <table class="truth-table" data-verify-expr="X₁*X₀">
          <thead>
            <tr><th>TT</th><th>X₁</th><th>X₀</th><th>Y</th></tr>
          </thead>
          <tbody>
            <tr><td>0</td><td>0</td><td>0</td><td>0</td></tr>
            <tr><td>1</td><td>0</td><td>1</td><td>0</td></tr>
            <tr><td>2</td><td>1</td><td>0</td><td>0</td></tr>
            <tr><td>3</td><td>1</td><td>1</td><td class="fg-green"><strong>1</strong></td></tr>
          </tbody>
        </table>
      </div>
      <p class="fragment fade-up mono">Theo mã nhị phân: \(Y = \sum(3) = \mathbf{X_1 \cdot X_0}\)</p>
    </div>
    <div class="column-50" style="text-align:center;">
      <div data-widget="kmap" data-config='{"vars": 2, "minterms": [3], "varNames": ["X₁", "X₀"], "expected": "X₁*X₀"}'></div>
    </div>
  </div>
  <aside class="notes">Cho học viên đối chiếu vị trí từng dòng 0, 1, 2, 3 của bảng trạng thái với từng ô tương ứng trên bìa Karnaugh 2 biến (PPTX S21).</aside>
</section>

<section>
  <h2>Các bước rút gọn trên bìa Karnaugh (CTT &amp; CTH)</h2>
  <div class="columns" style="max-width:980px;margin:0 auto;">
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-green">Dạng CTT (SOP — nhóm ô 1)</h3>
        <ol>
          <li>Đưa các giá trị <strong>1</strong> và tùy định <strong>x</strong> lên bìa.</li>
          <li>Khoanh hết ô 1 thành các nhóm <strong>\(2^k\) ô</strong> (\(k \le n\)) lớn nhất, số nhóm ít nhất.</li>
          <li>Mỗi nhóm là 1 tích: biến giữ nguyên = 1 ghi \(X\), = 0 ghi \(\bar{X}\). Kết quả = <strong>tổng các tích</strong>.</li>
        </ol>
      </div>
    </div>
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-red">Dạng CTH (POS — nhóm ô 0)</h3>
        <ol>
          <li>Đưa các giá trị <strong>0</strong> và tùy định <strong>x</strong> lên bìa.</li>
          <li>Khoanh hết ô 0 thành các nhóm <strong>\(2^k\) ô</strong> (\(k \le n\)) lớn nhất, số nhóm ít nhất.</li>
          <li>Mỗi nhóm là 1 tổng: biến giữ nguyên = 0 ghi \(X\), = 1 ghi \(\bar{X}\). Kết quả = <strong>tích các tổng</strong>.</li>
        </ol>
      </div>
    </div>
  </div>
  <aside class="notes">Nhấn mạnh điểm chung và điểm khác nhau duy nhất giữa 3 bước rút gọn CTT và 3 bước rút gọn CTH.</aside>
</section>

<section>
  <h2>Các dạng nhóm \(2^k\) ô điển hình — Nhóm 4 ô cùng hàng</h2>
  <p class="hint">4 ô trên hàng \(X_3 X_2 = 01\) (\(k = 2\), khử đồng thời 2 biến \(X_1, X_0\)) → \(Y = \bar{X}_3 X_2\)</p>
  <div data-widget="kmap" data-config='{"vars": 4, "minterms": [4, 5, 6, 7], "varNames": ["X₃", "X₂", "X₁", "X₀"], "expected": "!X₃*X₂"}'></div>
  <aside class="notes">Minh họa nhóm 2² = 4 ô khử đúng 2 biến X₁, X₀ vì trên cả 4 cột (00, 01, 11, 10), X₁ và X₀ đều thay đổi giá trị.</aside>
</section>

<section>
  <h2>Các dạng nhóm \(2^k\) ô điển hình — Nhóm 4 ô ở 4 góc</h2>
  <p class="hint">4 góc bảng (0, 2, 8, 10) liền kề khép vòng theo cả hàng đầu–cuối và cột đầu–cuối → \(Y = \bar{X}_2 \bar{X}_0\)</p>
  <div data-widget="kmap" data-config='{"vars": 4, "minterms": [0, 2, 8, 10], "varNames": ["X₃", "X₂", "X₁", "X₀"], "expected": "!X₂*!X₀"}'></div>
  <aside class="notes">Nhắc học viên hình dung bìa Karnaugh 4 biến như một mặt xuyến (cuộn mép trên nối mép dưới, mép trái nối mép phải) nên 4 ô góc kề nhau thành 1 nhóm 4 ô hợp lệ, khử X₃ và X₁.</aside>
</section>

<section>
  <h2>Các dạng nhóm \(2^k\) ô điển hình — Nhóm 8 ô đối xứng</h2>
  <p class="hint">Cột đầu (00) và cột cuối (10) đối xứng nhau tạo nhóm \(2^3 = 8\) ô, khử 3 biến \(X_3, X_2, X_1\) → \(Y = \bar{X}_0\)</p>
  <div data-widget="kmap" data-config='{"vars": 4, "minterms": [0, 2, 4, 6, 8, 10, 12, 14], "varNames": ["X₃", "X₂", "X₁", "X₀"], "expected": "!X₀"}'></div>
  <aside class="notes">Nhóm 2³ = 8 ô trên bìa 4 biến khử tới 3 biến, chỉ còn lại đúng 1 biến không đổi là X₀ = 0 → X̄₀.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh 2 — Khoanh nhóm bìa Karnaugh</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Hàm 4 biến Y(X₃, X₂, X₁, X₀) = Σ(0, 2, 8, 10) (4 ô ở 4 góc bìa Karnaugh) rút gọn thành biểu thức nào?",
    "options": [
      "&lt;span class=\"over\"&gt;X₃&lt;/span&gt;·&lt;span class=\"over\"&gt;X₁&lt;/span&gt;",
      "&lt;span class=\"over\"&gt;X₂&lt;/span&gt;·&lt;span class=\"over\"&gt;X₀&lt;/span&gt;",
      "X₂·X₀",
      "&lt;span class=\"over\"&gt;X₃&lt;/span&gt;·&lt;span class=\"over\"&gt;X₀&lt;/span&gt;"
    ],
    "correct": 1,
    "explanation": "4 ô góc (0000, 0010, 1000, 1010) tạo 1 nhóm 2² = 4 ô: biến X₃ và X₁ thay đổi nên bị khử; X₂ = 0 và X₀ = 0 không đổi nên Y = &lt;span class=\"over\"&gt;X₂&lt;/span&gt;·&lt;span class=\"over\"&gt;X₀&lt;/span&gt;.",
    "verify": {"kind": "kmap", "vars": 4, "minterms": [0, 2, 8, 10], "varNames": ["X₃", "X₂", "X₁", "X₀"]}
  }'></div>
  <aside class="notes">Kiểm tra học viên có nhớ quy tắc khép vòng 4 góc và quy ước viết biến bằng 0 thành biến đảo ở dạng CTT hay không.</aside>
</section>

<!-- ========== 7. VÍ DỤ RÚT GỌN ĐẦY ĐỦ ========== -->

<section>
  <h2>Ví dụ 1: Tối ưu hàm 4 biến dạng CTH (POS) theo mã nhị phân</h2>
  <p class="mono">Hàm 4 biến: <strong class="fg-accent">\(Y(X_3, X_2, X_1, X_0) = \prod(3, 4, 6, 7, 8, 9, 12, 13, 14)\)</strong></p>
  <div class="columns" style="max-width:1000px;margin:0 auto;align-items:center;">
    <div class="column-50" style="text-align:center;">
      <div data-widget="kmap" data-config='{"vars": 4, "mode": "pos", "maxterms": [3, 4, 6, 7, 8, 9, 12, 13, 14], "varNames": ["X₃", "X₂", "X₁", "X₀"], "expected": "(X₃+!X₁+!X₀)*(!X₂+X₀)*(!X₃+X₁)"}'></div>
    </div>
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <p><strong>Bước 1–2 (Khoanh 3 nhóm ô 0):</strong></p>
        <ul>
          <li>Nhóm 1 (2 ô: <code>3, 7</code>): \(X_3 + \bar{X}_1 + \bar{X}_0\)</li>
          <li>Nhóm 2 (4 ô: <code>4, 6, 12, 14</code>): \(\bar{X}_2 + X_0\)</li>
          <li>Nhóm 3 (4 ô: <code>8, 9, 12, 13</code>): \(\bar{X}_3 + X_1\)</li>
        </ul>
      </div>
      <div class="card-box fragment fade-up">
        <p><strong>Bước 3 (Tích các tổng):</strong></p>
        <p class="mono fg-green">$$Y = (X_3 + \bar{X}_1 + \bar{X}_0)(\bar{X}_2 + X_0)(\bar{X}_3 + X_1)$$</p>
      </div>
    </div>
  </div>
  <aside class="notes">Giải chi tiết Ví dụ 1 dạng chuẩn tắc hội theo đúng ma trận 0 của giáo án gốc: 9 ô 0 được phủ trọn bởi đúng 3 nhóm (một nhóm 2 ô và hai nhóm 4 ô).</aside>
</section>

<section>
  <h2>Ví dụ 2: Rút gọn \(Y = \sum(1, 5, 6, 7, 13, 15)\) theo mã nhị phân</h2>
  <!-- replaced-image: slide-37-img-01.png (thay ảnh bìa Karnaugh tĩnh của Ví dụ 2 bằng widget kmap 4 biến tương tác tự khoanh nhóm) -->
  <div class="columns" style="max-width:1000px;margin:0 auto;align-items:center;">
    <div class="column-50" style="text-align:center;">
      <div data-widget="kmap" data-config='{"vars": 4, "minterms": [1, 5, 6, 7, 13, 15], "varNames": ["X₃", "X₂", "X₁", "X₀"], "expected": "X₂*X₀+!X₃*!X₁*X₀+!X₃*X₂*X₁"}'></div>
    </div>
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <p><strong>Phân tích 3 vòng nhóm tối ưu (CTT):</strong></p>
        <ul>
          <li>Nhóm 1 (4 ô: <code>5, 7, 13, 15</code>): \(X_2 X_0\)</li>
          <li>Nhóm 2 (2 ô: <code>1, 5</code>): \(\bar{X}_3 \bar{X}_1 X_0\)</li>
          <li>Nhóm 3 (2 ô: <code>6, 7</code>): \(\bar{X}_3 X_2 X_1\)</li>
        </ul>
      </div>
      <div class="card-box fragment fade-up">
        <p><strong>Kết quả tối ưu đã kiểm chứng:</strong></p>
        <p class="mono fg-green">$$Y = X_2 X_0 + \bar{X}_3 \bar{X}_1 X_0 + \bar{X}_3 X_2 X_1$$</p>
      </div>
    </div>
  </div>
  <aside class="notes">Giải trọn vẹn Ví dụ 2 theo mã nhị phân: ô 5 và 7 nằm trong nhóm 4 ô giữa bảng (5,7,13,15) → X₂X₀; ô 1 ghép với ô 5 → X̄₃X̄₁X₀; ô 6 ghép với ô 7 → X̄₃X₂X₁.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh 3 — Rút gọn hàm 4 biến</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Biểu thức rút gọn tối ưu dạng CTT của hàm Y(X₃, X₂, X₁, X₀) = Σ(1, 5, 6, 7, 13, 15) là:",
    "options": [
      "X₂X₀ + &lt;span class=\"over\"&gt;X₃&lt;/span&gt;&lt;span class=\"over\"&gt;X₁&lt;/span&gt;X₀ + &lt;span class=\"over\"&gt;X₃&lt;/span&gt;X₂X₁",
      "X₂X₀ + &lt;span class=\"over\"&gt;X₃&lt;/span&gt;X₁X₀ + X₃X₂X₁",
      "X₃X₀ + &lt;span class=\"over\"&gt;X₂&lt;/span&gt;&lt;span class=\"over\"&gt;X₁&lt;/span&gt; + X₂X₁",
      "X₂X₁ + &lt;span class=\"over\"&gt;X₃&lt;/span&gt;X₀"
    ],
    "correct": 0,
    "explanation": "Ba nhóm tối ưu là (5,7,13,15) → X₂X₀, (1,5) → &lt;span class=\"over\"&gt;X₃&lt;/span&gt;&lt;span class=\"over\"&gt;X₁&lt;/span&gt;X₀ và (6,7) → &lt;span class=\"over\"&gt;X₃&lt;/span&gt;X₂X₁.",
    "verify": {"kind": "kmap", "vars": 4, "minterms": [1, 5, 6, 7, 13, 15], "varNames": ["X₃", "X₂", "X₁", "X₀"]}
  }'></div>
  <aside class="notes">Củng cố ngay quy trình đọc biến không đổi từ từng vòng nhóm trên bìa Karnaugh 4 biến.</aside>
</section>

<!-- ========== 8. BÀI TẬP VẬN DỤNG (1 BÀI/SLIDE, ĐỀ BÀI CỤ THỂ) ========== -->

<section>
  <h2>Bài tập 1: Rút gọn hàm 4 biến theo mã nhị phân</h2>
  <p class="mono">Đề bài: Rút gọn hàm <strong class="fg-accent">\(Y_1(X_3, X_2, X_1, X_0) = \sum(0, 2, 4, 6, 8, 10, 12, 14);\; d(5)\)</strong></p>
  <div class="columns" style="max-width:980px;margin:0 auto;align-items:center;">
    <div class="column-50" style="text-align:center;">
      <div data-widget="kmap" data-config='{"vars": 4, "minterms": [0, 2, 4, 6, 8, 10, 12, 14], "dontCares": [5], "varNames": ["X₃", "X₂", "X₁", "X₀"], "expected": "!X₀"}'></div>
    </div>
    <div class="column-50">
      <div class="card-box fragment fade-up">
        <p><strong class="fg-accent">Hướng dẫn chữa bài:</strong></p>
        <p>8 ô <code>1</code> nằm gọn trên hai cột đối xứng <code>X₁X₀ = 00</code> và <code>X₁X₀ = 10</code>, tạo 1 nhóm \(2^3 = 8\) ô.</p>
        <p>Ô tùy định <code>d(5)</code> không cần sử dụng vì mọi ô 1 đã được phủ tối ưu.</p>
        <p class="mono fg-green"><strong>Đáp án: \(Y_1 = \bar{X}_0\)</strong></p>
      </div>
    </div>
  </div>
  <aside class="notes">Cho học viên tự khoanh nhóm trước khi bật fragment đáp án. Nhấn mạnh nguyên tắc: trạng thái tùy định x chỉ đưa vào nhóm khi giúp phóng to kích thước nhóm 2^k, tuyệt đối không tạo thêm nhóm thừa chỉ để phủ x.</aside>
</section>

<section>
  <h2>Bài tập 2: Rút gọn hàm 4 biến có trạng thái tùy định</h2>
  <p class="mono">Đề bài: Rút gọn hàm <strong class="fg-accent">\(Y_2(X_3, X_2, X_1, X_0) = \sum(1, 3, 7, 11, 15);\; d(0, 2, 5)\)</strong></p>
  <div class="columns" style="max-width:980px;margin:0 auto;align-items:center;">
    <div class="column-50" style="text-align:center;">
      <div data-widget="kmap" data-config='{"vars": 4, "minterms": [1, 3, 7, 11, 15], "dontCares": [0, 2, 5], "varNames": ["X₃", "X₂", "X₁", "X₀"], "expected": "X₁*X₀+!X₃*!X₂"}'></div>
    </div>
    <div class="column-50">
      <div class="card-box fragment fade-up">
        <p><strong class="fg-accent">Hướng dẫn chữa bài:</strong></p>
        <p>Nhóm 1 (cột <code>X₁X₀ = 11</code>: ô <code>3, 7, 11, 15</code>) → \(X_1 X_0\).</p>
        <p>Nhóm 2 (hàng <code>X₃X₂ = 00</code>: gộp ô <code>1, 3</code> với tùy định <code>d(0), d(2)</code>) → \(\bar{X}_3 \bar{X}_2\).</p>
        <p class="mono fg-green"><strong>Đáp án: \(Y_2 = X_1 X_0 + \bar{X}_3 \bar{X}_2\)</strong></p>
      </div>
    </div>
  </div>
  <aside class="notes">Học viên thấy rõ sức mạnh của trạng thái tùy định d(0), d(2) giúp gom trọn hàng X₃X₂ = 00 thành nhóm 4 ô (khử X₁ và X₀), còn d(5) giữ bằng 0 để không phát sinh thêm số hạng.</aside>
</section>

<section>
  <h2>Bài tập 3: Luyện đổi Binary → Gray cho trục bìa Karnaugh</h2>
  <p class="hint">Kéo bit 0/1 vào đúng vị trí mã Gray của số nhị phân 1010 (1 bài tập/slide)</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2gray", "value": "1010", "mode": "drag"}'></div>
  <aside class="notes">Bài tập tương tác kéo-thả củng cố lại chuyển đổi Binary 1010 → Gray 1111 dùng khi đánh nhãn trục mã Gray trên bìa Karnaugh.</aside>
</section>

<!-- ========== 9. QUIZ TỔNG KẾT & HƯỚNG DẪN NGHIÊN CỨU ========== -->

<section>
  <h2>Kiểm tra tổng kết — Rút gọn dạng chuẩn tắc hội (POS)</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Cho hàm 3 biến Y(X₂, X₁, X₀) = Π(3, 6); d(1). Biểu thức rút gọn tối ưu dạng chuẩn tắc hội (POS) là:",
    "options": [
      "(X₂ + &lt;span class=\"over\"&gt;X₀&lt;/span&gt;)·(&lt;span class=\"over\"&gt;X₂&lt;/span&gt; + &lt;span class=\"over\"&gt;X₁&lt;/span&gt; + X₀)",
      "(&lt;span class=\"over\"&gt;X₂&lt;/span&gt; + X₀)·(X₂ + X₁ + &lt;span class=\"over\"&gt;X₀&lt;/span&gt;)",
      "(X₂ + X₁)·(&lt;span class=\"over\"&gt;X₁&lt;/span&gt; + &lt;span class=\"over\"&gt;X₀&lt;/span&gt;)",
      "(X₂ + &lt;span class=\"over\"&gt;X₁&lt;/span&gt; + &lt;span class=\"over\"&gt;X₀&lt;/span&gt;)·(&lt;span class=\"over\"&gt;X₂&lt;/span&gt; + X₀)"
    ],
    "correct": 0,
    "explanation": "Trong chế độ POS, gộp ô 0 tại m₃ (011) với tùy định d₁ (001) cho tổng (X₂ + &lt;span class=\"over\"&gt;X₀&lt;/span&gt;); ô 0 tại m₆ (110) cho tổng (&lt;span class=\"over\"&gt;X₂&lt;/span&gt; + &lt;span class=\"over\"&gt;X₁&lt;/span&gt; + X₀) → Y = (X₂ + &lt;span class=\"over\"&gt;X₀&lt;/span&gt;)·(&lt;span class=\"over\"&gt;X₂&lt;/span&gt; + &lt;span class=\"over\"&gt;X₁&lt;/span&gt; + X₀).",
    "verify": {"kind": "kmap", "vars": 3, "maxterms": [3, 6], "dontCares": [1], "varNames": ["X₂", "X₁", "X₀"]}
  }'></div>
  <aside class="notes">Câu hỏi tổng kết cuối bài giúp rà soát lần cuối quy tắc rút gọn POS có trạng thái tùy định trước khi giao nhiệm vụ tự nghiên cứu.</aside>
</section>

<section>
  <h2>TỔNG KẾT &amp; HƯỚNG DẪN NGHIÊN CỨU</h2>
  <div class="columns" style="max-width:980px;margin:0 auto;">
    <div class="column-50">
      <div class="card-accent">
        <h3 class="fg-accent">Trọng tâm cần ghi nhớ</h3>
        <ul>
          <li class="fragment fade-up">Biểu diễn chính xác hàm logic theo bảng trạng thái, CTT (\(\sum m_i\)) và CTH (\(\prod M_i\)).</li>
          <li class="fragment fade-up">Trên bìa Karnaugh đánh số theo <strong>mã nhị phân</strong>, khoanh nhóm đúng <strong>\(2^k\) ô</strong> (\(k \le n\)) kể cả cạnh đối diện và 4 góc.</li>
          <li class="fragment fade-up">Tận dụng trạng thái tùy định <code>x</code> đúng lúc để mở rộng nhóm \(2^k\) ô lớn nhất.</li>
        </ul>
      </div>
    </div>
    <div class="column-50">
      <div class="card-box fragment fade-up">
        <h3 class="fg-accent">Chuẩn bị bài sau: 2.2 Mạch tổ hợp</h3>
        <p>1. Khái niệm, phân loại và 4 bước thiết kế mạch tổ hợp.</p>
        <p>2. Phân 3 nhóm thiết kế mạch:</p>
        <ul>
          <li><strong>Nhóm 1:</strong> Mạch chuyển mã nhị phân → Gray (3 bit).</li>
          <li><strong>Nhóm 2:</strong> Mạch giải mã nhị phân → thập phân (3→8).</li>
          <li><strong>Nhóm 3:</strong> Mạch giải mã BCD → LED 7 đoạn (anode chung).</li>
        </ul>
      </div>
    </div>
  </div>
  <aside class="notes">Tổng kết kết quả buổi học, biểu dương học viên làm bài tốt và giao rõ nhiệm vụ chuẩn bị cho 3 nhóm ở tiết Mạch tổ hợp tiếp theo.</aside>
</section>
