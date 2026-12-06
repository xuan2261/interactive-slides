@@TITLE@@
Bài 2.1 — Đại số Logic & Các phần tử cơ bản
@@THEME_OVERRIDE@@
.widget-row {
  display: flex;
  gap: 1em;
  justify-content: center;
  align-items: flex-start;
  flex-wrap: wrap;
  max-width: 100%;
}
.card-box .katex-display {
  font-size: 0.86em;
  overflow-x: auto;
}
.reveal table.lookup-table {
  font-size: 0.72em;
  margin: 0.25em auto;
  width: 100%;
}
.reveal table.lookup-table thead th,
.reveal table.lookup-table tbody td {
  padding: 0.22em 0.48em;
  text-align: center;
}
.reveal table.lookup-table.matrix-table tbody td:first-child {
  text-align: left;
  font-weight: 600;
}
.reveal .columns {
  flex-wrap: wrap;
}
.reveal .column,
.reveal .column-50 {
  min-width: 0;
  flex: 1 1 320px;
}
.reveal .column-40 {
  min-width: 0;
  flex: 1 1 300px;
}
.reveal .column-60 {
  min-width: 0;
  flex: 1.45 1 380px;
}
.ic-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.6em;
  justify-items: center;
  max-width: 1120px;
  margin: 0 auto;
}
@@SLIDES@@
<!-- ========== 1. BÌA & KHỞI ĐỘNG ========== -->

<section class="slide-center">
  <!-- replaced-image: slide-01-img-01.webp (thay ảnh nền bìa cũ bằng bố cục trang bìa chuẩn HVHQ và logo .hvhq-logo) -->
  <h3 class="fg-muted" style="font-weight:400;">Học viện Hải quân — Khoa Kỹ thuật Cơ sở</h3>
  <h4 class="fg-muted" style="font-weight:400;">Bộ môn Kỹ thuật Xung số – Vi xử lý</h4>
  <h1 style="margin-top:0.45em;">BÀI 2.1: ĐẠI SỐ LOGIC &amp; CÁC PHẦN TỬ CƠ BẢN</h1>
  <p class="subtitle">Học phần: Kỹ thuật Xung số – Vi xử lý</p>
  <p class="hint">Phím mũi tên điều hướng &bull; M mở mục lục &bull; B bảng đen &bull; C bút vẽ &bull; S ghi chú &bull; R hiện đáp án</p>
  <aside class="notes">Chào lớp, ổn định quân số, giới thiệu vị trí Bài 2.1 mở đầu Chương 2 (Kỹ thuật số) trong học phần Kỹ thuật Xung số – Vi xử lý. Nhắc học viên cách sử dụng các nút phóng chữ A+/A− và chuyển sáng/tối khi theo dõi bài giảng.</aside>
</section>

<section class="slide-center">
  <h2>CHỌN HỌC VIÊN KIỂM TRA BÀI CŨ</h2>
  <div data-widget="random-picker" data-config='{"max": 23}'></div>
  <aside class="notes">Quay số ngẫu nhiên gọi học viên trả lời câu hỏi kiểm tra bài cũ. Điều chỉnh sĩ số trực tiếp nếu lớp thay đổi quân số; các số đã quay không lặp lại cho tới khi bấm Đặt lại.</aside>
</section>

<!-- ========== 2. KIỂM TRA BÀI CŨ (1 CÂU/SLIDE) ========== -->

<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 1</h2>
  <!-- replaced-image: slide-02-img-01.png (thay bằng bản đầy đủ nhãn R, D, vi, vo, E tại assets/bai-2-1/HinhTracNghiemCau1_Bai21.png) -->
  <div class="columns" style="max-width:1080px;margin:0 auto;align-items:center;">
    <div class="column-40" style="text-align:center;">
      <img class="diagram-img"
           src="assets/bai-2-1/HinhTracNghiemCau1_Bai21.png"
           alt="Sơ đồ mạch hạn biên song song gồm điện trở R nối tiếp đường tín hiệu và nhánh diode D mắc nối tiếp nguồn E song song với tải"
           style="max-height:260px;">
    </div>
    <div class="column-60">
      <div data-widget="quiz" data-config='{
        "type": "mcq",
        "question": "Mạch hạn biên trên hình thuộc loại nào?",
        "options": ["Hạn biên trên", "Hạn biên dưới", "Hạn biên hai phía", "Mạch khuếch đại"],
        "correct": 0,
        "explanation": "Hạn biên song song: nhánh D–E mắc song song với tải, khi \\(v_i > E\\) thì diode D thông nên \\(v_o \\approx E\\)."
      }'></div>
    </div>
  </div>
  <aside class="notes">Gọi học viên vừa quay số nhận dạng mạch và giải thích trạng thái dẫn/ngắt của diode D khi vᵢ > E và vᵢ < E. Nhấn mạnh đây là mạch hạn biên song song cắt phần đỉnh dương tại ngưỡng E.</aside>
</section>

<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 2</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Mạch dao động đa hài được phân loại thành mấy loại cơ bản?",
    "options": ["2 loại: đa hài tự kích và đa hài ngoại kích", "3 loại: tự kích, cộng hưởng và khuếch đại", "4 loại theo số lượng tụ điện", "Chỉ có 1 loại duy nhất là tự dao động"],
    "correct": 0,
    "explanation": "Mạch dao động đa hài gồm 2 loại chính: đa hài tự kích (tự dao động không có trạng thái ổn định) và đa hài ngoại kích / dao động đợi (có 1 trạng thái ổn định, tạo 1 xung khi có xung kích)."
  }'></div>
  <aside class="notes">Gọi học viên thứ hai trả lời câu hỏi lý thuyết về phân loại mạch dao động đa hài và yêu cầu nêu nhanh đặc điểm trạng thái ổn định của từng loại.</aside>
</section>

<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 3</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Mạch đa hài ngoại kích (dao động đợi) hoạt động như thế nào khi nhận một xung kích?",
    "options": [
      "Tự dao động liên tục tạo chuỗi xung vuông không ngừng",
      "Tạo ra một xung đầu ra có độ rộng xác định rồi tự trở về trạng thái ổn định",
      "Giữ nguyên trạng thái hiện tại mãi mãi không thay đổi",
      "Khuếch đại tuyến tính biên độ tín hiệu đầu vào"
    ],
    "correct": 1,
    "explanation": "Đa hài ngoại kích (đơn ổn) chỉ có 1 trạng thái ổn định; khi nhận xung kích sẽ chuyển sang trạng thái tạm thời trong khoảng thời gian xác định bởi mạch RC rồi tự quay về trạng thái ban đầu."
  }'></div>
  <aside class="notes">Câu hỏi không cần hình giúp kiểm tra nhanh khả năng phân biệt cơ chế hoạt động giữa đa hài tự kích và đa hài ngoại kích (dao động đợi).</aside>
</section>

<section>
  <h2>KIỂM TRA BÀI CŨ — CÂU 4</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Tín hiệu số (digital) khác tín hiệu tương tự (analog) ở đặc điểm cơ bản nào?",
    "options": [
      "Biến thiên liên tục theo cả biên độ và thời gian",
      "Chỉ nhận các giá trị rời rạc (thường là 2 mức logic 0 và 1)",
      "Luôn có biên độ điện áp lớn hơn nhiều lần tín hiệu tương tự",
      "Không bao giờ thay đổi mức điện áp trong quá trình truyền dẫn"
    ],
    "correct": 1,
    "explanation": "Tín hiệu số chỉ nhận tập giá trị rời rạc (trong mạch số nhị phân là hai mức logic 0 và 1), giúp chống nhiễu tốt và thuận lợi cho xử lý bằng đại số logic."
  }'></div>
  <aside class="notes">Câu hỏi ngắn kết nối trực tiếp từ Chương 1 Kỹ thuật xung sang Chương 2 Kỹ thuật số, dẫn dắt vào hệ nhị phân và đại số logic.</aside>
</section>

<!-- ========== 3. MỤC ĐÍCH — YÊU CẦU — NỘI DUNG ========== -->

<section>
  <h2>MỤC ĐÍCH — YÊU CẦU (CĐR1–CĐR4)</h2>
  <div class="justify-list" style="max-width:980px;margin:0 auto;">
    <p class="fragment fade-up"><strong class="fg-accent">A. Mục đích:</strong> Trang bị kiến thức hệ đếm, mã số, đại số logic, 7 phần tử cơ bản và kỹ năng mô phỏng mạch số.</p>
    <p class="fragment fade-up"><strong class="fg-accent">B. Yêu cầu:</strong></p>
    <ul>
      <li class="fragment fade-up"><strong>CĐR1:</strong> Trình bày hệ đếm, mã BCD/XS3/Gray, định luật ĐSLG và 7 phần tử logic họ 74xx.</li>
      <li class="fragment fade-up"><strong>CĐR2:</strong> Chuyển đổi hệ đếm, mã số; rút gọn biểu thức và biến đổi cổng logic.</li>
      <li class="fragment fade-up"><strong>CĐR3:</strong> Phân tích mạch cơ bản, mô phỏng Proteus và tra cứu sơ đồ chân IC.</li>
      <li class="fragment fade-up"><strong>CĐR4:</strong> Chủ động thảo luận, giải bài tập và liên hệ thiết bị số thực tế.</li>
    </ul>
  </div>
  <aside class="notes">Trình bày ngắn gọn mục đích và 4 chuẩn đầu ra CĐR1–CĐR4 của Bài 2.1, gắn liền với nhiệm vụ thực hành khảo sát vi mạch 74xx và mô phỏng Proteus.</aside>
</section>

<section>
  <h2>NỘI DUNG &amp; THỜI GIAN CHƯƠNG 2</h2>
  <div class="columns" style="max-width:980px;margin:0 auto;">
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <strong class="fg-accent">2.1. Đại số logic (Trọng tâm hôm nay)</strong>
        <p>Khái niệm, tính chất của đại số logic</p>
        <p>Các phần tử logic cơ bản &amp; vi mạch họ 74xx</p>
        <p>Biểu diễn và rút gọn hàm logic</p>
        <p>Bài tập vận dụng</p>
      </div>
      <div class="card-box fragment fade-up">
        <strong class="fg-accent">2.2. Mạch tổ hợp</strong>
        <p>Khái niệm mạch tổ hợp</p>
        <p>Mạch giải mã, dồn kênh và phân kênh</p>
      </div>
    </div>
    <div class="column-50">
      <div class="card-box fragment fade-up">
        <strong class="fg-accent">2.3. Hệ tuần tự</strong>
        <p>Khái niệm hệ tuần tự và các phần tử Flip-Flop</p>
        <p>Bộ đếm đồng bộ và bộ đếm không đồng bộ</p>
      </div>
      <div class="card-box fragment fade-up">
        <strong class="fg-accent">2.4. Thực hành khảo sát mạch số</strong>
        <p>Tổng thời gian chương 2: <strong class="fg-green">16 tiết</strong></p>
      </div>
    </div>
  </div>
  <aside class="notes">Khái quát toàn bộ 4 phần của Bài 2 (16 tiết) và chỉ rõ phạm vi Bài 2.1 hôm nay tập trung vào mục 2.1.1 (Hệ đếm, Mã số, Đại số Boole) và mục 2.1.2 (Các phần tử logic cơ bản).</aside>
</section>

<!-- ========== 4. HỆ ĐẾM & CHUYỂN ĐỔI ========== -->

<section>
  <h2>2.1.1a. Khái niệm hệ đếm &amp; Bảng các hệ đếm</h2>
  <div class="card-accent fragment fade-up">
    <p><strong>Hai loại hệ đếm:</strong> không theo vị trí (hệ La Mã) và <strong>theo vị trí</strong> (nhị phân, bát phân, thập phân, thập lục phân).</p>
    <p style="text-align:center;margin-top:0.25em;">$$X = \sum_{i} a_i \cdot N^i$$ <span class="hint">(\(X\): giá trị số; \(N\): cơ số; \(a_i\): chữ số vị trí \(i\); \(N^i\): trọng số)</span></p>
  </div>
  <div class="table-wrap fragment fade-up">
    <table>
      <thead>
        <tr><th>Tên hệ đếm</th><th>Tập ký hiệu</th><th>Cơ số (\(N\))</th></tr>
      </thead>
      <tbody>
        <tr><td>Thập phân (Decimal)</td><td class="mono">0, 1, 2, 3, 4, 5, 6, 7, 8, 9</td><td><strong class="fg-accent">10</strong></td></tr>
        <tr><td>Nhị phân (Binary)</td><td class="mono">0, 1</td><td><strong class="fg-green">2</strong></td></tr>
        <tr><td>Bát phân (Octal)</td><td class="mono">0, 1, 2, 3, 4, 5, 6, 7</td><td><strong class="fg-red">8</strong></td></tr>
        <tr><td>Thập lục phân (Hexadecimal)</td><td class="mono">0–9, A, B, C, D, E, F</td><td><strong>16</strong></td></tr>
      </tbody>
    </table>
  </div>
  <aside class="notes">Giải thích khái niệm cơ số và trọng số vị trí N^i; nhấn mạnh hệ nhị phân (cơ số 2) phù hợp hai trạng thái điện áp của mạch số, còn hệ bát phân và thập lục phân dùng viết gọn chuỗi bit dài.</aside>
</section>

<section>
  <h2>Bảng tra cứu hệ đếm (0–15)</h2>
  <p class="hint">Đối chiếu nhanh giá trị tương đương giữa Thập phân (10), Nhị phân 4 bit (2), Bát phân (8) và Hex (16)</p>
  <div class="table-wrap fragment fade-up" style="max-width:960px;margin:0 auto;">
    <table class="lookup-table">
      <thead>
        <tr><th>Dec</th><th>Bin</th><th>Oct</th><th>Hex</th><th>Dec</th><th>Bin</th><th>Oct</th><th>Hex</th></tr>
      </thead>
      <tbody>
        <tr><td>0</td><td class="mono">0000</td><td class="mono">0</td><td class="mono fg-accent">0</td><td>8</td><td class="mono">1000</td><td class="mono">10</td><td class="mono fg-accent">8</td></tr>
        <tr><td>1</td><td class="mono">0001</td><td class="mono">1</td><td class="mono fg-accent">1</td><td>9</td><td class="mono">1001</td><td class="mono">11</td><td class="mono fg-accent">9</td></tr>
        <tr><td>2</td><td class="mono">0010</td><td class="mono">2</td><td class="mono fg-accent">2</td><td>10</td><td class="mono">1010</td><td class="mono">12</td><td class="mono fg-accent">A</td></tr>
        <tr><td>3</td><td class="mono">0011</td><td class="mono">3</td><td class="mono fg-accent">3</td><td>11</td><td class="mono">1011</td><td class="mono">13</td><td class="mono fg-accent">B</td></tr>
        <tr><td>4</td><td class="mono">0100</td><td class="mono">4</td><td class="mono fg-accent">4</td><td>12</td><td class="mono">1100</td><td class="mono">14</td><td class="mono fg-accent">C</td></tr>
        <tr><td>5</td><td class="mono">0101</td><td class="mono">5</td><td class="mono fg-accent">5</td><td>13</td><td class="mono">1101</td><td class="mono">15</td><td class="mono fg-accent">D</td></tr>
        <tr><td>6</td><td class="mono">0110</td><td class="mono">6</td><td class="mono fg-accent">6</td><td>14</td><td class="mono">1110</td><td class="mono">16</td><td class="mono fg-accent">E</td></tr>
        <tr><td>7</td><td class="mono">0111</td><td class="mono">7</td><td class="mono fg-accent">7</td><td>15</td><td class="mono">1111</td><td class="mono">17</td><td class="mono fg-accent">F</td></tr>
      </tbody>
    </table>
  </div>
  <aside class="notes">Hướng dẫn học viên ghi nhớ dải 0–15 bằng cách đếm 4 bit nhị phân: 8 giá trị đầu có MSB = 0, 8 giá trị sau có MSB = 1; từ 10 đến 15 tương ứng chữ cái A–F trong hệ Hex.</aside>
</section>

<section>
  <h2>Quan hệ chuyển đổi giữa các hệ đếm</h2>
  <p class="hint">Ma trận quy tắc chuyển đổi trực tiếp và qua trung gian nhị phân giữa bốn hệ cơ số</p>
  <div class="table-wrap fragment fade-up" style="max-width:980px;margin:0 auto;">
    <table class="lookup-table matrix-table">
      <thead>
        <tr><th>Từ \ Sang</th><th>Nhị phân (2)</th><th>Bát phân (8)</th><th>Thập phân (10)</th><th>Hex (16)</th></tr>
      </thead>
      <tbody>
        <tr><td>Nhị phân (2)</td><td>—</td><td>Nhóm 3 bit (từ phải)</td><td>\(\sum a_i \cdot 2^i\)</td><td>Nhóm 4 bit (từ phải)</td></tr>
        <tr><td>Bát phân (8)</td><td>Mỗi số → 3 bit</td><td>—</td><td>\(\sum a_i \cdot 8^i\)</td><td>Qua nhị phân (3→4 bit)</td></tr>
        <tr><td>Thập phân (10)</td><td>Chia 2 lấy dư</td><td>Chia 8 lấy dư</td><td>—</td><td>Chia 16 lấy dư</td></tr>
        <tr><td>Hex (16)</td><td>Mỗi số → 4 bit</td><td>Qua nhị phân (4→3 bit)</td><td>\(\sum a_i \cdot 16^i\)</td><td>—</td></tr>
      </tbody>
    </table>
  </div>
  <div class="card-accent fragment fade-up" style="max-width:980px;margin:0.45em auto 0;">
    <p><strong class="fg-accent">Mẹo nhớ nhanh:</strong> Hệ \(2 \leftrightarrow 8 \leftrightarrow 16\) dùng chung cầu nối nhị phân (\(8 = 2^3\), \(16 = 2^4\)) nên không cần qua thập phân.</p>
  </div>
  <aside class="notes">Chỉ rõ tính đối xứng của ma trận: chuyển về hệ 10 luôn dùng tổng trọng số a_i · N^i; chuyển từ hệ 10 sang hệ N luôn dùng chia liên tiếp lấy dư; giữa hệ 8 và hệ 16 chuyển qua trung gian nhị phân rất nhanh và ít nhầm lẫn.</aside>
</section>

<section>
  <h2>Chuyển đổi hệ đếm trực quan</h2>
  <div class="columns" style="max-width:1020px;margin:0 auto;align-items:center;">
    <div class="column-50">
      <div data-widget="number-converter" data-config='{"max": 255, "initial": 42}'></div>
    </div>
    <div class="column-50">
      <div class="card-box">
        <p><strong class="fg-accent">Quy tắc chuyển nhanh:</strong></p>
        <ul>
          <li class="fragment fade-up"><strong>Hệ \(N \rightarrow 10\):</strong> cộng tổng \(a_i \cdot N^i\).</li>
          <li class="fragment fade-up"><strong>Hệ \(10 \rightarrow N\):</strong> chia liên tiếp cho \(N\), đọc số dư từ dưới lên (MSB → LSB).</li>
          <li class="fragment fade-up"><strong>Hệ \(2 \leftrightarrow 8\):</strong> mỗi chữ số bát phân ứng đúng <strong>3 bit</strong>.</li>
          <li class="fragment fade-up"><strong>Hệ \(2 \leftrightarrow 16\):</strong> mỗi chữ số Hex ứng đúng <strong>4 bit</strong>.</li>
        </ul>
      </div>
    </div>
  </div>
  <aside class="notes">Thử nhập các số 10, 15, 42, 255 trên widget tương tác để học viên thấy quy đổi tức thời sang nhị phân, bát phân, thập lục phân và BCD mà không cần tra bảng tĩnh rườm rà.</aside>
</section>

<section>
  <h2>Ví dụ chuyển đổi: Nhị phân ↔ Thập phân</h2>
  <div class="columns" style="max-width:980px;margin:0 auto;">
    <div class="column-50">
      <div class="card-accent">
        <h3 class="fg-accent">VD1: \(1011_{(2)} \rightarrow ?_{(10)}\)</h3>
        <p class="fragment fade-up mono">\(= 1\cdot 2^3 + 0\cdot 2^2 + 1\cdot 2^1 + 1\cdot 2^0\)</p>
        <p class="fragment fade-up mono">\(= 8 + 0 + 2 + 1 = \mathbf{11_{(10)}}\)</p>
      </div>
    </div>
    <div class="column-50">
      <div class="card-accent">
        <h3 class="fg-accent">VD2: \(13_{(10)} \rightarrow ?_{(2)}\)</h3>
        <p class="fragment fade-up mono">13 ÷ 2 = 6 dư <strong class="fg-green">1</strong> (LSB = \(a_0\))</p>
        <p class="fragment fade-up mono">6 ÷ 2 = 3 dư <strong class="fg-green">0</strong> (\(a_1\))</p>
        <p class="fragment fade-up mono">3 ÷ 2 = 1 dư <strong class="fg-green">1</strong> (\(a_2\))</p>
        <p class="fragment fade-up mono">1 ÷ 2 = 0 dư <strong class="fg-green">1</strong> (MSB = \(a_3\))</p>
        <p class="fragment fade-up mono">Đọc ngược lên: <strong class="fg-green">13<sub>(10)</sub> = 1101<sub>(2)</sub></strong></p>
      </div>
    </div>
  </div>
  <aside class="notes">Trình bày từng bước phương pháp cộng trọng số và phương pháp chia lấy dư; lưu ý học viên luôn kiểm tra lại bit LSB (số dư đầu tiên) và bit MSB (số dư cuối cùng).</aside>
</section>

<section>
  <h2>Ví dụ chuyển đổi: Hệ 2 ↔ Hệ 8 &amp; Hệ 16</h2>
  <div style="max-width:960px;margin:0 auto;">
    <div class="card-box fragment fade-up">
      <strong class="fg-accent">Nhị phân → Bát phân (nhóm 3 bit từ phải sang trái):</strong>
      <p class="mono">10110101<sub>(2)</sub> = <span class="fg-red">010</span> <span class="fg-green">110</span> <span class="fg-accent">101</span><sub>(2)</sub> = <strong class="fg-green">265<sub>(8)</sub></strong></p>
    </div>
    <div class="card-box fragment fade-up">
      <strong class="fg-accent">Bát phân → Nhị phân (mỗi chữ số → 3 bit):</strong>
      <p class="mono">512<sub>(8)</sub> = <span class="fg-red">101</span> <span class="fg-green">001</span> <span class="fg-accent">010</span><sub>(2)</sub></p>
    </div>
    <div class="card-box fragment fade-up">
      <strong class="fg-accent">Nhị phân → Thập lục phân (nhóm 4 bit từ phải sang trái):</strong>
      <p class="mono">10011011011<sub>(2)</sub> = <span class="fg-red">0100</span> <span class="fg-green">1101</span> <span class="fg-accent">1011</span><sub>(2)</sub> = <strong class="fg-green">4DB<sub>(16)</sub></strong></p>
    </div>
    <div class="card-box fragment fade-up">
      <strong class="fg-accent">Thập lục phân → Nhị phân (mỗi chữ số → 4 bit):</strong>
      <p class="mono">7FAC6<sub>(16)</sub> = <strong class="fg-green">0111 1111 1010 1100 0110<sub>(2)</sub></strong></p>
    </div>
  </div>
  <aside class="notes">Nhấn mạnh quy tắc thêm số 0 vào bên trái nhóm cuối cùng khi tổng số bit không chia hết cho 3 (với bát phân) hoặc 4 (với thập lục phân).</aside>
</section>

<!-- ========== 5. BÀI TẬP CHUYỂN ĐỔI HỆ ĐẾM (TỐI ĐA 1 BÀI/SLIDE, CẢ INPUT & DRAG) ========== -->

<section>
  <h2>Bài tập 1: Nhị phân → Bát phân (Điền đáp án)</h2>
  <p class="hint">Nhóm 3 bit từ phải sang trái và điền từng chữ số bát phân tương ứng</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2oct", "value": "110101011", "mode": "input"}'></div>
  <aside class="notes">Gọi 1 học viên tự tính và nhập kết quả trực tiếp (110=6, 101=5, 011=3 → 653_8). Mỗi slide chỉ đặt 1 bài tập để không tràn màn hình.</aside>
</section>

<section>
  <h2>Bài tập 2: Bát phân → Nhị phân (Điền đáp án)</h2>
  <p class="hint">Điền 3 bit nhị phân tương ứng với mỗi chữ số bát phân (0–7)</p>
  <div data-widget="conversion-exercise" data-config='{"type": "oct2bin", "value": "274", "mode": "input"}'></div>
  <aside class="notes">Kiểm tra quy đổi ngược từ hệ 8 sang hệ 2: 2=010, 7=111, 4=100 → 010 111 100₂. Chú ý giữ đủ 3 bit cho mỗi chữ số bát phân.</aside>
</section>

<section>
  <h2>Bài tập 3: Nhị phân → Hex (Điền đáp án)</h2>
  <p class="hint">Nhóm 4 bit từ phải sang trái và điền chữ số thập lục phân tương ứng (0–9, A–F)</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2hex", "value": "101111001010", "mode": "input"}'></div>
  <aside class="notes">Học viên đọc từng cụm 4 bit: 1011=B, 1100=C, 1010=A → BCA_16. Khuyến khích học viên tự quy đổi giá trị 10–15 thành A–F.</aside>
</section>

<section>
  <h2>Bài tập 4: Hex → Nhị phân (Điền đáp án)</h2>
  <p class="hint">Điền 4 bit nhị phân tương ứng với mỗi chữ số thập lục phân (0–9, A–F)</p>
  <div data-widget="conversion-exercise" data-config='{"type": "hex2bin", "value": "3F8", "mode": "input"}'></div>
  <aside class="notes">Luyện kỹ năng tách từng ký tự Hex thành cụm 4 bit: 3=0011, F=1111, 8=1000 → 0011 1111 1000₂.</aside>
</section>

<section>
  <h2>Bài tập 5: Nhị phân → Bát phân (Kéo – thả)</h2>
  <p class="hint">Kéo hoặc click chọn chip chữ số bát phân thả vào dưới mỗi nhóm 3 bit</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2oct", "value": "101110010", "mode": "drag"}'></div>
  <aside class="notes">Chuyển sang hình thức kéo-thả nhanh trên bảng tương tác: 101=5, 110=6, 010=2 → 562_8.</aside>
</section>

<section>
  <h2>Bài tập 6: Nhị phân → Hex (Kéo – thả)</h2>
  <p class="hint">Thêm bit 0 vào bên trái để đủ cụm 4 bit từ phải sang trái rồi kéo chip Hex tương ứng</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2hex", "value": "1110100011110", "mode": "drag"}'></div>
  <aside class="notes">Ví dụ 13 bit (1110100011110) giúp học viên rèn kỹ năng thêm số 0 bên trái ở nhóm đầu tiên: 0001=1, 1101=D, 0001=1, 1110=E → 1D1E_16.</aside>
</section>

<section>
  <h2>Bài tập 7: Hex → Nhị phân (Kéo – thả)</h2>
  <p class="hint">Kéo hoặc click chọn nhóm 4 bit tương ứng với từng chữ số thập lục phân</p>
  <div data-widget="conversion-exercise" data-config='{"type": "hex2bin", "value": "A5C", "mode": "drag"}'></div>
  <aside class="notes">Kiểm tra phản xạ đọc nhanh: A = 1010, 5 = 0101, C = 1100. Bấm Kiểm tra để xem phản hồi ngay trên lớp.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh 1 — Chuyển đổi hệ đếm</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Số nhị phân 1101₂ chuyển sang hệ thập phân bằng bao nhiêu?",
    "options": ["11", "12", "13", "14"],
    "correct": 2,
    "explanation": "1101₂ = 1·2³ + 1·2² + 0·2¹ + 1·2⁰ = 8 + 4 + 0 + 1 = 13₁₀.",
    "verify": {"kind": "radix", "from": "bin", "to": "dec", "value": "1101"}
  }'></div>
  <aside class="notes">Củng cố nhanh nội dung hệ đếm trước khi chuyển sang phần Mã số. Có thể bấm phím R để hiện đáp án nhanh nếu cần.</aside>
</section>

<!-- ========== 6. MÃ SỐ (BCD, XS3, GRAY, LED 7 ĐOẠN) ========== -->

<section>
  <h2>2.1.1b. Mã BCD (8421) &amp; Mã XS3 (Dư 3)</h2>
  <div style="max-width:960px;margin:0 auto;">
    <div class="card-accent fragment fade-up">
      <p><strong class="fg-accent">Mã BCD 8421 (có trọng số):</strong> mã hóa riêng từng chữ số thập phân (0–9) bằng <strong>4 bit nhị phân</strong>. Không dùng 6 tổ hợp <code>1010</code>–<code>1111</code>.</p>
      <p class="mono">Ví dụ: 47<sub>(10)</sub> = <span class="fg-accent">0100</span> <span class="fg-green">0111</span><sub>(BCD)</sub></p>
    </div>
    <div class="card-accent fragment fade-up">
      <p><strong class="fg-accent">Mã XS3 — Excess-3 (không trọng số):</strong> cộng thêm 3 (<code>0011</code>) vào từng tổ hợp 4 bit BCD: \(\text{XS3} = \text{BCD} + 0011_{(2)}\). Có tính tự bù 9.</p>
      <p class="mono">Ví dụ: 8<sub>(10)</sub> → BCD = 1000 → XS3 = 1000 + 0011 = <strong class="fg-green">1011</strong></p>
    </div>
    <div class="card-box fragment fade-up">
      <p><strong class="fg-accent">Mã LED 7 đoạn:</strong> dùng 7 thanh LED (a, b, c, d, e, f, g) hiển thị trực tiếp chữ số thập phân 0–9 trên đồng hồ, bảng đo.</p>
    </div>
  </div>
  <aside class="notes">Phân biệt rõ mã BCD 8421 với số nhị phân thuần (ví dụ số 12 thập phân là 1100 nhị phân nhưng là 0001 0010 ở BCD). Giải thích cách cộng 0011 tạo mã XS3.</aside>
</section>

<section>
  <h2>Mã Gray (Reflected Binary)</h2>
  <div style="max-width:960px;margin:0 auto;">
    <div class="card-accent fragment fade-up">
      <p><strong class="fg-accent">Đặc điểm cốt lõi:</strong> Hai từ mã Gray kế cận chỉ khác nhau đúng <strong class="fg-green">1 bit</strong> (khoảng cách Hamming = 1).</p>
      <p><strong class="fg-accent">Ứng dụng:</strong> Triệt tiêu nhiễu chuyển trạng thái nhiều bit trong <strong>encoder quay</strong>, <strong>bộ ADC</strong> và sắp xếp hàng/cột <strong>bìa Karnaugh</strong>.</p>
    </div>
    <div class="table-wrap fragment fade-up">
      <table class="lookup-table">
        <thead>
          <tr><th>Dec</th><th>Nhị phân</th><th>Gray</th><th>Dec</th><th>Nhị phân</th><th>Gray</th></tr>
        </thead>
        <tbody>
          <tr><td>0</td><td class="mono">0000</td><td class="mono fg-accent">0000</td><td>8</td><td class="mono">1000</td><td class="mono fg-accent">1100</td></tr>
          <tr><td>1</td><td class="mono">0001</td><td class="mono fg-accent">0001</td><td>9</td><td class="mono">1001</td><td class="mono fg-accent">1101</td></tr>
          <tr><td>2</td><td class="mono">0010</td><td class="mono fg-accent">0011</td><td>10</td><td class="mono">1010</td><td class="mono fg-accent">1111</td></tr>
          <tr><td>3</td><td class="mono">0011</td><td class="mono fg-accent">0010</td><td>11</td><td class="mono">1011</td><td class="mono fg-accent">1110</td></tr>
          <tr><td>4</td><td class="mono">0100</td><td class="mono fg-accent">0110</td><td>12</td><td class="mono">1100</td><td class="mono fg-accent">1010</td></tr>
          <tr><td>5</td><td class="mono">0101</td><td class="mono fg-accent">0111</td><td>13</td><td class="mono">1101</td><td class="mono fg-accent">1011</td></tr>
          <tr><td>6</td><td class="mono">0110</td><td class="mono fg-accent">0101</td><td>14</td><td class="mono">1110</td><td class="mono fg-accent">1001</td></tr>
          <tr><td>7</td><td class="mono">0111</td><td class="mono fg-accent">0100</td><td>15</td><td class="mono">1111</td><td class="mono fg-accent">1000</td></tr>
        </tbody>
      </table>
    </div>
  </div>
  <aside class="notes">So sánh bước chuyển từ 3 (0011) sang 4 (0100) và từ 7 (0111) sang 8 (1000): ở mã nhị phân có tới 3–4 bit cùng đổi, dễ sinh xung nhiễu glitch; ở mã Gray (0010 → 0110 và 0100 → 1100) chỉ đúng 1 bit thay đổi.</aside>
</section>

<section>
  <h2>Chuyển đổi Binary ↔ Gray từng bước</h2>
  <div class="columns" style="max-width:980px;margin:0 auto;">
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-accent">Binary → Gray</h3>
        <p>\(G_n = B_n\) (giữ nguyên MSB); &nbsp; \(G_i = B_{i+1} \oplus B_i\)</p>
        <p class="mono"><strong>VD:</strong> \(B = 10110_{(2)}\)</p>
        <p class="mono">G<sub>4</sub> = 1 &bull; G<sub>3</sub> = 1⊕0 = 1 &bull; G<sub>2</sub> = 0⊕1 = 1</p>
        <p class="mono">G<sub>1</sub> = 1⊕1 = 0 &bull; G<sub>0</sub> = 1⊕0 = 1</p>
        <p class="mono fg-green"><strong>→ Gray = 11101</strong></p>
      </div>
    </div>
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-green">Gray → Binary</h3>
        <p>\(B_n = G_n\) (giữ nguyên MSB); &nbsp; \(B_i = B_{i+1} \oplus G_i\)</p>
        <p class="mono"><strong>VD:</strong> \(G = 11101_{(\text{Gray})}\)</p>
        <p class="mono">B<sub>4</sub> = 1 &bull; B<sub>3</sub> = 1⊕1 = 0 &bull; B<sub>2</sub> = 0⊕1 = 1</p>
        <p class="mono">B<sub>1</sub> = 1⊕0 = 1 &bull; B<sub>0</sub> = 1⊕1 = 0</p>
        <p class="mono fg-accent"><strong>→ Binary = 10110</strong></p>
      </div>
    </div>
  </div>
  <aside class="notes">Chỉ rõ sự khác biệt giữa hai chiều: Binary→Gray lấy XOR cặp bit kề nhau của chính chuỗi Binary; Gray→Binary lấy bit Binary vừa tìm được XOR với bit Gray kế tiếp.</aside>
</section>

<section>
  <h2>Sơ đồ cổng XOR chuyển đổi Binary ↔ Gray (Bổ trợ)</h2>
  <p class="hint">Sơ đồ khối phép cộng modulo 2 (⊕) nối tiếp giữa các bit kề — minh họa nguyên lý chuyển đổi hai chiều</p>
  <div class="columns" style="max-width:1060px;margin:0 auto;align-items:flex-start;">
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img"
           src="assets/bai-2-1/slide-40-img-01.webp"
           alt="Sơ đồ nguyên lý chuyển số nhị phân 0111 sang mã Gray 0100 bằng chuỗi phép cộng modulo 2"
           style="max-height:360px;">
    </div>
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img"
           src="assets/bai-2-1/slide-41-img-01.webp"
           alt="Sơ đồ nguyên lý chuyển mã Gray 1000 sang số nhị phân 1111 bằng chuỗi phép cộng modulo 2 hồi tiếp"
           style="max-height:360px;">
    </div>
  </div>
  <aside class="notes">So sánh trực quan hai sơ đồ mạch XOR: chiều Binary→Gray các cổng cộng modulo 2 nhận trực tiếp cặp bit kề của số nhị phân (xử lý song song được), còn chiều Gray→Binary có đường hồi tiếp nối tiếp từ bit MSB sang LSB.</aside>
</section>

<section>
  <h2>Bảng mã số tương tác (BCD, XS3, Gray &amp; LED 7 đoạn)</h2>
  <!-- replaced-image: slide-15-img-01.png (thay bảng mã BCD 8421 tĩnh bằng widget code-converter tương tác kèm 2 LED 7 đoạn) -->
  <p class="hint">Nhập số thập phân (0–99) để quan sát đồng thời 4 dạng mã và hiển thị 2 LED 7 đoạn</p>
  <div data-widget="code-converter" data-config='{"max": 99, "initial": 25}'></div>
  <aside class="notes">Nhập lần lượt 0, 8, 25, 47, 99 để học viên quan sát LED 7 đoạn 2 chữ số và kiểm chứng ngay quy luật Gray chỉ thay đổi 1 bit khi tăng giảm 1 đơn vị.</aside>
</section>

<section>
  <h2>Bài tập 8: Chuyển Binary → Gray (Kéo – thả)</h2>
  <p class="hint">Kéo bit 0/1 vào đúng vị trí từ mã Gray (áp dụng \(G_n = B_n, \; G_i = B_{i+1} \oplus B_i\))</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2gray", "value": "110100", "mode": "drag"}'></div>
  <aside class="notes">Cho học viên thực hành trên chuỗi 6 bit 110100 → Gray = 101110. Chú ý mỗi slide chỉ chứa 1 bài tập.</aside>
</section>

<section>
  <h2>Bài tập 9: Chuyển Binary → Gray (Kéo – thả)</h2>
  <p class="hint">Kéo bit 0/1 vào đúng vị trí từ mã Gray cho chuỗi 5 bit 10111</p>
  <div data-widget="conversion-exercise" data-config='{"type": "bin2gray", "value": "10111", "mode": "drag"}'></div>
  <aside class="notes">Luyện thêm một chuỗi 5 bit: Binary 10111 → giữ MSB=1, 1⊕0=1, 0⊕1=1, 1⊕1=0, 1⊕1=0 → Gray = 11100.</aside>
</section>

<section>
  <h2>Bài tập 10: Chuyển Gray → Binary (Kéo – thả)</h2>
  <p class="hint">Kéo bit 0/1 vào đúng vị trí số nhị phân (áp dụng \(B_n = G_n, \; B_i = B_{i+1} \oplus G_i\))</p>
  <div data-widget="conversion-exercise" data-config='{"type": "gray2bin", "value": "10110", "mode": "drag"}'></div>
  <aside class="notes">Gọi học viên lên thực hiện chuỗi Gray 10110 → Binary = 11011 và giải thích từng phép XOR nối tiếp.</aside>
</section>

<section>
  <h2>Bài tập 11: Chuyển Gray → Binary (Kéo – thả)</h2>
  <p class="hint">Kéo bit 0/1 vào đúng vị trí số nhị phân cho từ mã Gray 11001</p>
  <div data-widget="conversion-exercise" data-config='{"type": "gray2bin", "value": "11001", "mode": "drag"}'></div>
  <aside class="notes">Thực hành giải mã Gray 11001 → giữ MSB=1, 1⊕1=0, 0⊕0=0, 0⊕0=0, 0⊕1=1 → Binary = 10001.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh 2 — Chuyển đổi mã Gray</h2>
  <div data-widget="quiz" data-config='{
    "type": "fill",
    "question": "Chuyển số nhị phân 10110 sang mã Gray (nhập chuỗi 5 bit):",
    "answers": ["11101", "11101(Gray)"],
    "placeholder": "Nhập chuỗi 5 bit...",
    "explanation": "Giữ MSB = 1, sau đó XOR từng cặp bit kề: 1⊕0=1, 0⊕1=1, 1⊕1=0, 1⊕0=1 → 11101.",
    "verify": {"kind": "radix", "from": "bin", "to": "gray", "value": "10110"}
  }'></div>
  <aside class="notes">Câu hỏi điền đáp án kiểm tra kỹ năng tự tính Binary sang Gray mà không có gợi ý lựa chọn.</aside>
</section>

<!-- ========== 7. ĐẠI SỐ BOOLE ========== -->

<section>
  <h2>2.1.1c–d. Biến, hàm logic &amp; Tính chất cơ bản ĐSLG</h2>
  <div class="card-accent fragment fade-up">
    <p><strong>Biến logic:</strong> chỉ nhận hai giá trị rời rạc <strong class="fg-red">0</strong> (mức thấp) hoặc <strong class="fg-green">1</strong> (mức cao). <strong>Hàm logic:</strong> \(Y = f(X_1, X_2, \dots, X_n)\) xây từ 3 phép toán: <strong>AND</strong> (\(A\cdot B\)), <strong>OR</strong> (\(A+B\)), <strong>NOT</strong> (\(\bar{A}\)).</p>
  </div>
  <div class="table-wrap fragment fade-up">
    <table>
      <thead>
        <tr><th>Tính chất</th><th>Dạng AND</th><th>Dạng OR</th></tr>
      </thead>
      <tbody>
        <tr><td>Luật đồng nhất</td><td class="mono">X · 1 = X</td><td class="mono">X + 0 = X</td></tr>
        <tr><td>Luật cưỡng bức (Null)</td><td class="mono">X · 0 = 0</td><td class="mono">X + 1 = 1</td></tr>
        <tr><td>Phần tử bù</td><td class="mono">X · <span class="over">X</span> = 0</td><td class="mono">X + <span class="over">X</span> = 1</td></tr>
        <tr><td>Lũy đẳng</td><td class="mono">X · X = X</td><td class="mono">X + X = X</td></tr>
        <tr><td>Phủ định kép</td><td colspan="2" class="mono" style="text-align:center;"><span class="over"><span class="over">X</span></span> = X</td></tr>
      </tbody>
    </table>
  </div>
  <aside class="notes">Nhấn mạnh tính đối ngẫu giữa cột AND và cột OR (đổi dấu · thành +, đổi 0 thành 1) và phân biệt rõ luật Đồng nhất (X·1=X, X+0=X) với luật Cưỡng bức / Null (X·0=0, X+1=1).</aside>
</section>

<section>
  <h2>Các định luật cơ bản của Đại số Boole</h2>
  <p class="hint">Click vào từng thẻ định luật để lật vế phải tương đương (Giao hoán, Kết hợp, Phân bố, Hấp thụ/Dính, Nuốt, Giản ước, De Morgan)</p>
  <div data-widget="boolean-demo" data-config='{"law": "all"}'></div>
  <aside class="notes">Cho học viên đoán trước vế phải của định luật Hấp thụ, Nuốt và đặc biệt là hai định luật De Morgan ("đứt gạch, đổi dấu") rồi click thẻ để đối chiếu.</aside>
</section>

<section>
  <h2>Ví dụ rút gọn biểu thức Đại số Boole</h2>
  <!-- replaced-image: slide-22-img-01.png (thay nét gạch ngang phủ định thứ 1 bằng widget boolean-steps) -->
  <!-- replaced-image: slide-22-img-02.png (thay nét gạch ngang phủ định thứ 2 bằng widget boolean-steps) -->
  <p class="hint">Bấm nút "Bước tiếp →" để theo dõi từng phép biến đổi đại số và tên định luật áp dụng</p>
  <div data-widget="boolean-steps" data-config='{"example": 1}'></div>
  <aside class="notes">Chạy từng bước rút gọn biểu thức AB C̄ + ABC + ABCD = AB. Lưu ý giải thích rõ bước đặt nhân tử chung AB và bước dùng luật cưỡng bức / Null (1 + CD = 1).</aside>
</section>

<section>
  <h2>Kiểm tra nhanh 3 — Định luật De Morgan</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Biểu thức nào sau đây thể hiện đúng định luật De Morgan?",
    "options": [
      "A + B = A · B",
      "&lt;span class=\"over\"&gt;A · B&lt;/span&gt; = &lt;span class=\"over\"&gt;A&lt;/span&gt; + &lt;span class=\"over\"&gt;B&lt;/span&gt;",
      "&lt;span class=\"over\"&gt;A + B&lt;/span&gt; = &lt;span class=\"over\"&gt;A&lt;/span&gt; + &lt;span class=\"over\"&gt;B&lt;/span&gt;",
      "&lt;span class=\"over\"&gt;A · B&lt;/span&gt; = &lt;span class=\"over\"&gt;A&lt;/span&gt; · &lt;span class=\"over\"&gt;B&lt;/span&gt;"
    ],
    "correct": 1,
    "explanation": "Định luật De Morgan: phủ định của tích bằng tổng các phủ định (&lt;span class=\"over\"&gt;A · B&lt;/span&gt; = &lt;span class=\"over\"&gt;A&lt;/span&gt; + &lt;span class=\"over\"&gt;B&lt;/span&gt;) và phủ định của tổng bằng tích các phủ định (&lt;span class=\"over\"&gt;A + B&lt;/span&gt; = &lt;span class=\"over\"&gt;A&lt;/span&gt; · &lt;span class=\"over\"&gt;B&lt;/span&gt;)."
  }'></div>
  <aside class="notes">Kiểm tra khả năng nhớ quy tắc "đứt gạch, đổi dấu" của De Morgan — nền tảng trực tiếp cho phần chuyển đổi cổng NAND/NOR ngay sau đây.</aside>
</section>

<!-- ========== 8. CÁC PHẦN TỬ LOGIC CƠ BẢN (7 CỔNG) ========== -->

<section>
  <h2>2.1.2. Tổng quan 7 phần tử logic cơ bản</h2>
  <div style="max-width:780px;margin:0 auto;">
    <ul>
      <li class="fragment fade-up"><strong>a. Phần tử NOT</strong> (Đảo / Phủ định): \(Y = \bar{A}\) — IC <code>7404</code></li>
      <li class="fragment fade-up"><strong>b. Phần tử AND</strong> (Và): \(Y = A \cdot B\) — IC <code>7408</code></li>
      <li class="fragment fade-up"><strong>c. Phần tử NAND</strong> (Đảo – Và): \(Y = \overline{A \cdot B}\) — IC <code>7400</code></li>
      <li class="fragment fade-up"><strong>d. Phần tử OR</strong> (Hoặc): \(Y = A + B\) — IC <code>7432</code></li>
      <li class="fragment fade-up"><strong>e. Phần tử NOR</strong> (Đảo – Hoặc): \(Y = \overline{A + B}\) — IC <code>7402</code></li>
      <li class="fragment fade-up"><strong>f. Phần tử XOR</strong> (Cộng modulo 2): \(Y = A \oplus B\) — IC <code>7486</code></li>
      <li class="fragment fade-up"><strong>g. Phần tử XNOR</strong> (Đảo cộng modulo 2): \(Y = \overline{A \oplus B}\) — IC <code>74266</code></li>
    </ul>
  </div>
  <aside class="notes">Giới thiệu 7 phần tử logic cơ bản. Nhấn mạnh quy tắc sư phạm: học viên cần ghi nhớ hình dạng chuẩn IEEE của từng cổng (không ghi chữ trong thân cổng), tự bấm thử đầu vào để lập bảng trạng thái trước khi mở bảng, rồi quan sát giản đồ xung từng mốc.</aside>
</section>

<section>
  <h2>a. Phần tử NOT (Đảo / Phủ định) — IC 7404</h2>
  <p>Hàm logic: <strong class="mono">Y = <span class="over">A</span></strong> &nbsp;|&nbsp; <span class="hint">Click đầu vào A → tự lập bảng trạng thái → chạy giản đồ xung</span></p>
  <div class="widget-row">
    <div data-widget="gate-simulator" data-config='{"gate": "NOT", "inputs": 1}'></div>
    <div data-widget="truth-table" data-config='{"gate": "NOT", "inputs": 1}'></div>
    <div data-widget="timing-diagram" data-config='{"gate": "NOT", "speedMs": 900}'></div>
  </div>
  <aside class="notes">Khi A=0 thì Y=1 ngay từ lúc khởi tạo. Gọi học viên bấm đổi A, đọc bảng trạng thái trước khi nhấn nút Hiện bảng, sau đó bấm Phát giản đồ xung từng mốc.</aside>
</section>

<section>
  <h2>b. Phần tử AND (Và) — IC 7408</h2>
  <!-- replaced-image: slide-25-img-01.png (thay hình tĩnh cổng AND bằng widget gate-simulator, truth-table và timing-diagram) -->
  <p>Hàm logic: <strong class="mono">Y = A · B</strong> &nbsp;|&nbsp; <span class="hint">Y = 1 khi và chỉ khi mọi đầu vào đều bằng 1</span></p>
  <div class="widget-row">
    <div data-widget="gate-simulator" data-config='{"gate": "AND", "inputs": 2}'></div>
    <div data-widget="truth-table" data-config='{"gate": "AND", "inputs": 2}'></div>
    <div data-widget="timing-diagram" data-config='{"gate": "AND", "speedMs": 900}'></div>
  </div>
  <aside class="notes">Cho học viên lần lượt thử cả 4 tổ hợp (00, 01, 10, 11) trên cổng AND, chốt bảng trạng thái rồi nhấn Hiện bảng để đối chiếu và chạy giản đồ xung.</aside>
</section>

<section>
  <h2>c. Phần tử NAND (Đảo – Và) — IC 7400</h2>
  <!-- replaced-image: slide-26-img-01.png (thay hình tĩnh cổng NAND bằng widget gate-simulator, truth-table và timing-diagram) -->
  <p>Hàm logic: <strong class="mono">Y = <span class="over">A · B</span></strong> &nbsp;|&nbsp; <span class="hint">Y = 0 chỉ khi mọi đầu vào bằng 1 (cổng vạn năng)</span></p>
  <div class="widget-row">
    <div data-widget="gate-simulator" data-config='{"gate": "NAND", "inputs": 2}'></div>
    <div data-widget="truth-table" data-config='{"gate": "NAND", "inputs": 2}'></div>
    <div data-widget="timing-diagram" data-config='{"gate": "NAND", "speedMs": 900}'></div>
  </div>
  <aside class="notes">Lưu ý vòng tròn đảo ở ngõ ra cổng NAND; với A=0, B=0 thì ngõ ra khởi tạo bằng 1. Đây là một trong hai cổng vạn năng quan trọng nhất trong thực tế chế tạo IC.</aside>
</section>

<section>
  <h2>d. Phần tử OR (Hoặc) — IC 7432</h2>
  <!-- replaced-image: slide-27-img-01.png (thay hình tĩnh cổng OR bằng widget gate-simulator, truth-table và timing-diagram) -->
  <p>Hàm logic: <strong class="mono">Y = A + B</strong> &nbsp;|&nbsp; <span class="hint">Y = 1 khi có ít nhất một đầu vào bằng 1</span></p>
  <div class="widget-row">
    <div data-widget="gate-simulator" data-config='{"gate": "OR", "inputs": 2}'></div>
    <div data-widget="truth-table" data-config='{"gate": "OR", "inputs": 2}'></div>
    <div data-widget="timing-diagram" data-config='{"gate": "OR", "speedMs": 900}'></div>
  </div>
  <aside class="notes">Phân biệt ký hiệu thân cong của cổng OR với cạnh thẳng của cổng AND. Học viên bấm thử 4 tổ hợp, đối chiếu bảng trạng thái và theo dõi giản đồ sóng.</aside>
</section>

<section>
  <h2>e. Phần tử NOR (Đảo – Hoặc) — IC 7402</h2>
  <!-- replaced-image: slide-28-img-01.png (thay hình tĩnh cổng NOR bằng widget gate-simulator, truth-table và timing-diagram) -->
  <p>Hàm logic: <strong class="mono">Y = <span class="over">A + B</span></strong> &nbsp;|&nbsp; <span class="hint">Y = 1 chỉ khi mọi đầu vào bằng 0 (IC chuẩn: 7402 / 74LS02)</span></p>
  <div class="widget-row">
    <div data-widget="gate-simulator" data-config='{"gate": "NOR", "inputs": 2}'></div>
    <div data-widget="truth-table" data-config='{"gate": "NOR", "inputs": 2}'></div>
    <div data-widget="timing-diagram" data-config='{"gate": "NOR", "speedMs": 900}'></div>
  </div>
  <aside class="notes">Nhấn mạnh mã vi mạch chuẩn của cổng NOR 2 đầu vào là IC 7402 (74LS02) — chân 1 là ngõ ra 1Y, chân 2–3 là ngõ vào, khác thứ tự chân của 7400/7408/7432.</aside>
</section>

<section>
  <h2>f. Phần tử XOR (Cộng modulo 2) — IC 7486</h2>
  <!-- replaced-image: slide-29-img-01.png (thay hình tĩnh cổng XOR bằng widget gate-simulator, truth-table và timing-diagram) -->
  <p>Hàm logic: <strong class="mono">Y = A ⊕ B = <span class="over">A</span>·B + A·<span class="over">B</span></strong> &nbsp;|&nbsp; <span class="hint">Y = 1 khi hai đầu vào khác nhau</span></p>
  <div class="widget-row">
    <div data-widget="gate-simulator" data-config='{"gate": "XOR", "inputs": 2}'></div>
    <div data-widget="truth-table" data-config='{"gate": "XOR", "inputs": 2}'></div>
    <div data-widget="timing-diagram" data-config='{"gate": "XOR", "speedMs": 900}'></div>
  </div>
  <aside class="notes">Liên hệ ngay ứng dụng của cổng XOR vừa học ở phần chuyển đổi mã Binary ↔ Gray và phép cộng nhị phân không nhớ (Half Adder).</aside>
</section>

<section>
  <h2>g. Phần tử XNOR (Đảo cộng modulo 2) — IC 74266</h2>
  <!-- replaced-image: slide-30-img-01.png (thay hình tĩnh cổng XNOR bằng widget gate-simulator, truth-table và timing-diagram) -->
  <p>Hàm logic: <strong class="mono">Y = <span class="over">A ⊕ B</span> = A·B + <span class="over">A</span>·<span class="over">B</span></strong> &nbsp;|&nbsp; <span class="hint">Y = 1 khi hai đầu vào bằng nhau (bộ so sánh 1 bit)</span></p>
  <div class="widget-row">
    <div data-widget="gate-simulator" data-config='{"gate": "XNOR", "inputs": 2}'></div>
    <div data-widget="truth-table" data-config='{"gate": "XNOR", "inputs": 2}'></div>
    <div data-widget="timing-diagram" data-config='{"gate": "XNOR", "speedMs": 900}'></div>
  </div>
  <aside class="notes">Giải thích vai trò so sánh trùng khớp 1 bit của cổng XNOR: ngõ ra bằng 1 khi A = B (00 hoặc 11).</aside>
</section>

<!-- ========== 9. CHUYỂN ĐỔI CỔNG VẠN NĂNG, IC 74XX & MẠCH PHỨC HỢP ========== -->

<section>
  <h2>Chuyển đổi phần tử logic từ NAND</h2>
  <div class="card-box" style="max-width:960px;margin:0 auto 0.45em;">
    <p class="mono fragment fade-up"><strong class="fg-accent">NOT:</strong> nối chung 2 đầu vào → \(Y = \overline{A \cdot A} = \bar{A}\)</p>
    <p class="mono fragment fade-up"><strong class="fg-accent">AND:</strong> NAND nối tiếp NOT(NAND) → \(Y = \overline{\overline{A \cdot B}} = A \cdot B\)</p>
    <p class="mono fragment fade-up"><strong class="fg-accent">OR:</strong> đảo A, đảo B rồi đưa vào NAND → \(Y = \overline{\bar{A} \cdot \bar{B}} = A + B\) (De Morgan)</p>
  </div>
  <div class="fragment fade-up" data-widget="gate-conversion" data-config='{"from": "NAND"}'></div>
  <aside class="notes">Giải thích tính vạn năng của cổng NAND: mọi mạch số tổ hợp đều có thể lắp hoàn toàn từ 1 loại IC duy nhất là 7400 để tối ưu tồn kho và diện tích bo mạch.</aside>
</section>

<section>
  <h2>Chuyển đổi phần tử logic từ NOR</h2>
  <div class="card-box" style="max-width:960px;margin:0 auto 0.45em;">
    <p class="mono fragment fade-up"><strong class="fg-accent">NOT:</strong> nối chung 2 đầu vào → \(Y = \overline{A + A} = \bar{A}\)</p>
    <p class="mono fragment fade-up"><strong class="fg-accent">OR:</strong> NOR nối tiếp NOT(NOR) → \(Y = \overline{\overline{A + B}} = A + B\)</p>
    <p class="mono fragment fade-up"><strong class="fg-accent">AND:</strong> đảo A, đảo B rồi đưa vào NOR → \(Y = \overline{\bar{A} + \bar{B}} = A \cdot B\) (De Morgan)</p>
  </div>
  <div class="fragment fade-up" data-widget="gate-conversion" data-config='{"from": "NOR"}'></div>
  <aside class="notes">So sánh đối xứng giữa hai sơ đồ chuyển đổi từ NAND và từ NOR: chỉ cần hoán đổi vai trò AND và OR theo đúng định luật De Morgan.</aside>
</section>

<section>
  <h2>Bảng tra cứu vi mạch số họ 74xx thông dụng</h2>
  <div class="table-wrap" style="max-width:920px;margin:0 auto;">
    <table>
      <thead>
        <tr><th>Phần tử</th><th>IC TTL chuẩn</th><th>Biến thể LS</th><th>Cấu trúc vỏ DIP-14</th></tr>
      </thead>
      <tbody>
        <tr><td><strong>NOT</strong></td><td class="mono fg-accent">7404</td><td class="mono">74LS04, 74LS14</td><td>6 cổng NOT</td></tr>
        <tr><td><strong>AND</strong></td><td class="mono fg-accent">7408</td><td class="mono">74LS08</td><td>4 cổng AND 2 đầu vào</td></tr>
        <tr><td><strong>NAND</strong></td><td class="mono fg-accent">7400</td><td class="mono">74LS00</td><td>4 cổng NAND 2 đầu vào</td></tr>
        <tr><td><strong>OR</strong></td><td class="mono fg-accent">7432</td><td class="mono">74LS32</td><td>4 cổng OR 2 đầu vào</td></tr>
        <tr><td><strong>NOR</strong></td><td class="mono fg-green"><strong>7402</strong></td><td class="mono"><strong>74LS02</strong></td><td>4 cổng NOR (chân 1 là <code>1Y</code>)</td></tr>
        <tr><td><strong>XOR</strong></td><td class="mono fg-accent">7486</td><td class="mono">74LS86</td><td>4 cổng XOR 2 đầu vào</td></tr>
      </tbody>
    </table>
  </div>
  <p class="hint" style="margin-top:0.4em;">Nguồn nuôi chuẩn họ 74xx: \(V_{CC} = +5\,\text{V}\) tại chân 14, GND tại chân 7.</p>
  <aside class="notes">Nhấn mạnh điểm dễ đấu nhầm nhất trong phòng thực hành: IC 7402 (NOR) đặt ngõ ra 1Y ở chân 1 và đầu vào ở chân 2–3, ngược chiều với 7400, 7408, 7432, 7486.</aside>
</section>

<section>
  <h2>Sơ đồ chân IC số họ 74xx tương tác</h2>
  <!-- replaced-image: slide-34-img-01.png (thay ảnh chân 74LS04 tĩnh bằng widget ic-pinout 7404) -->
  <!-- replaced-image: slide-34-img-02.png (thay ảnh chân 74LS08 tĩnh bằng widget ic-pinout 7408) -->
  <!-- replaced-image: slide-34-img-03.png (thay ảnh chân 74LS00 tĩnh bằng widget ic-pinout 7400) -->
  <!-- replaced-image: slide-34-img-04.png (thay ảnh chân 74LS32 tĩnh bằng widget ic-pinout 7432) -->
  <!-- replaced-image: slide-34-img-05.png (thay ảnh chân 74LS02 tĩnh bằng widget ic-pinout 7402) -->
  <!-- replaced-image: slide-34-img-06.png (thay ảnh chân 74LS86 tĩnh bằng widget ic-pinout 7486) -->
  <p class="hint">Rê chuột lên từng chân để xem chức năng; click vào 1 chân để tô sáng cả cổng logic tương ứng</p>
  <div class="ic-grid">
    <div data-widget="ic-pinout" data-config='{"ic": "7404"}'></div>
    <div data-widget="ic-pinout" data-config='{"ic": "7408"}'></div>
    <div data-widget="ic-pinout" data-config='{"ic": "7400"}'></div>
    <div data-widget="ic-pinout" data-config='{"ic": "7432"}'></div>
    <div data-widget="ic-pinout" data-config='{"ic": "7402"}'></div>
    <div data-widget="ic-pinout" data-config='{"ic": "7486"}'></div>
  </div>
  <aside class="notes">Click trực tiếp chân 1 của 7400 rồi click chân 1 của 7402 để học viên nhìn thấy ngay sự khác biệt về bố trí chân đầu vào/ra giữa hai vi mạch.</aside>
</section>

<section>
  <h2>Mô phỏng mạch logic phức hợp từ biểu thức</h2>
  <p class="hint">Click các đầu vào A, B trên từng mạch để theo dõi đường truyền tín hiệu qua nhiều tầng cổng</p>
  <div class="widget-row">
    <div style="text-align:center;">
      <div data-widget="circuit-builder" data-config='{"expr": "!A*B+A*!B", "inputs": ["A", "B"]}'></div>
      <p class="hint">XOR: \(Y = \bar{A}B + A\bar{B}\) (2 NOT + 2 AND + 1 OR)</p>
    </div>
    <div style="text-align:center;">
      <div data-widget="circuit-builder" data-config='{"expr": "!(A*B)", "inputs": ["A", "B"]}'></div>
      <p class="hint">NAND: \(Y = \overline{A \cdot B}\) (1 AND + 1 NOT)</p>
    </div>
    <div style="text-align:center;">
      <div data-widget="circuit-builder" data-config='{"expr": "!(A+B)", "inputs": ["A", "B"]}'></div>
      <p class="hint">NOR: \(Y = \overline{A + B}\) (1 OR + 1 NOT)</p>
    </div>
  </div>
  <aside class="notes">Cho học viên thao tác chuyển đổi A, B trên mạch XOR để thấy luồng tín hiệu đi qua từng cổng NOT, AND và OR hội tụ ra ngõ ra Y.</aside>
</section>

<!-- ========== 10. BÀI TẬP BẢNG TRẠNG THÁI, GIẢN ĐỒ XUNG (1 BÀI/SLIDE) & QUIZ CỦNG CỐ ========== -->

<section>
  <h2>Bài tập 12: Hoàn thành bảng trạng thái cổng NAND</h2>
  <p class="hint">Điền cột ngõ ra Y của cổng NAND (đảo của AND) bằng cách kéo hoặc click thẻ 0/1 rồi bấm Kiểm tra</p>
  <div data-widget="tt-exercise" data-config='{"gate": "NAND"}'></div>
  <aside class="notes">Mỗi bài tập bảng trạng thái đặt trên 1 slide riêng. Gọi học viên hoàn thành cột Y cho cổng NAND (1, 1, 1, 0).</aside>
</section>

<section>
  <h2>Bài tập 13: Hoàn thành bảng trạng thái cổng XOR</h2>
  <p class="hint">Điền cột ngõ ra Y của cổng XOR (bằng 1 khi hai đầu vào khác nhau) bằng cách kéo hoặc click thẻ 0/1</p>
  <div data-widget="tt-exercise" data-config='{"gate": "XOR"}'></div>
  <aside class="notes">Gọi học viên tiếp theo hoàn thành cột Y cho cổng XOR (0, 1, 1, 0) và phân biệt với XNOR.</aside>
</section>

<section>
  <h2>Bài tập 14: Hoàn thành giản đồ xung cổng AND</h2>
  <p class="hint">Quan sát hai sóng đầu vào A, B qua 4 chu kỳ rồi kéo hoặc click thẻ 0/1 dựng dạng sóng ngõ ra Y của cổng AND</p>
  <div data-widget="td-exercise" data-config='{"gate": "AND"}'></div>
  <aside class="notes">Gọi một học viên lên bảng thực hành vẽ giản đồ xung ngõ ra cho cổng AND (0, 0, 0, 1 theo 4 chu kỳ tổ hợp 00, 01, 10, 11). Mỗi slide chỉ đặt đúng 1 bài tập tương tác.</aside>
</section>

<section>
  <h2>Bài tập 15: Hoàn thành giản đồ xung cổng OR</h2>
  <p class="hint">Quan sát hai sóng đầu vào A, B qua 4 chu kỳ rồi kéo hoặc click thẻ 0/1 dựng dạng sóng ngõ ra Y của cổng OR</p>
  <div data-widget="td-exercise" data-config='{"gate": "OR"}'></div>
  <aside class="notes">Gọi học viên hoàn thành giản đồ xung ngõ ra cổng OR (0, 1, 1, 1 theo 4 chu kỳ tổ hợp 00, 01, 10, 11) và đối chiếu sự khác biệt với cổng AND ở bài trước.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh 4 — Phần tử NAND</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Khi các đầu vào A = 1 và B = 1, ngõ ra Y của cổng NAND có giá trị bằng bao nhiêu?",
    "options": ["0", "1", "Không xác định", "Phụ thuộc xung nhịp"],
    "correct": 0,
    "explanation": "NAND là phủ định của AND: khi A = 1, B = 1 thì A·B = 1 nên Y = &lt;span class=\"over\"&gt;A·B&lt;/span&gt; = 0.",
    "verify": {"kind": "gate", "gate": "NAND", "inputs": [1, 1]}
  }'></div>
  <aside class="notes">Kiểm tra mức độ nắm chắc bảng trạng thái cổng NAND trước khi chốt nội dung phần tử cơ bản.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh 5 — Vi mạch họ 74xx</h2>
  <div data-widget="quiz" data-config='{
    "type": "tf",
    "question": "IC 7402 chứa 4 cổng NOR 2 đầu vào và có chân số 1 là ngõ ra 1Y (khác sơ đồ chân với IC 7400/7408).",
    "correct": true,
    "explanation": "Đúng. Ở IC 7402 (Quad 2-input NOR), cổng thứ nhất có chân 1 là ngõ ra 1Y và chân 2–3 là đầu vào 1A, 1B; cần chú ý khi cắm mạch thực hành để tránh chập ngõ ra."
  }'></div>
  <aside class="notes">Câu hỏi Đúng/Sai khắc sâu lưu ý thực hành về sơ đồ chân IC 7402.</aside>
</section>

<!-- ========== 10b. KIỂM TRA TRẮC NGHIỆM NHANH TỔNG HỢP (PPTX S35–37) ========== -->

<section>
  <h2>Trắc nghiệm nhanh tổng hợp — Câu 1 (Hệ đếm)</h2>
  <!-- replaced-image: slide-35-img-01.png (chuyển ảnh câu hỏi trắc nghiệm hệ đếm thành widget quiz tương tác) -->
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Câu nào sau đây mô tả <strong>không đúng</strong> về hệ đếm?",
    "options": [
      "Hệ đếm thập phân sử dụng 10 chữ số từ 0 đến 9",
      "Hệ đếm cơ số 8 sử dụng các chữ số từ 0 đến 7",
      "Hệ đếm nhị phân sử dụng hai chữ số là 0 và 1",
      "Hệ đếm thập lục phân (Hexa) sử dụng các số {0, 1, 2, …, 14, 15}"
    ],
    "correct": 3,
    "explanation": "Phát biểu D không đúng: hệ đếm thập lục phân (cơ số 16) dùng 16 ký hiệu đơn gồm 0–9 và các chữ cái A, B, C, D, E, F (đại diện cho giá trị 10–15), không dùng số hai chữ số làm ký hiệu cơ sở."
  }'></div>
  <aside class="notes">Câu 1 trắc nghiệm nhanh cuối bài theo giáo án gốc (PPTX slide 35): nhắc học viên đọc kỹ từ khóa phủ định "không đúng".</aside>
</section>

<section>
  <h2>Trắc nghiệm nhanh tổng hợp — Câu 2 (Đại số logic)</h2>
  <!-- replaced-image: slide-36-img-01.png (chuyển ảnh câu hỏi biểu thức ĐSLG thành widget quiz tương tác) -->
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Trong các biểu thức của đại số logic sau đây (X là biến logic), biểu thức nào <strong>không đúng</strong>?",
    "options": [
      "X · &lt;span class=\"over\"&gt;X&lt;/span&gt; = 0",
      "X + X = X",
      "X · X = X",
      "X + 1 = X"
    ],
    "correct": 3,
    "explanation": "Biểu thức D sai: theo luật cưỡng bức (Null) của phép OR thì X + 1 = 1 (không phải X). Luật đồng nhất của phép OR là X + 0 = X."
  }'></div>
  <aside class="notes">Câu 2 trắc nghiệm nhanh theo giáo án gốc (PPTX slide 36): khắc sâu sự phân biệt giữa X + 1 = 1 (luật cưỡng bức / Null) và X + 0 = X (luật đồng nhất).</aside>
</section>

<section>
  <h2>Trắc nghiệm nhanh tổng hợp — Câu 3 (Ký hiệu NAND)</h2>
  <div class="columns" style="max-width:1080px;margin:0 auto;align-items:center;">
    <div class="column-50" style="text-align:center;">
      <img class="diagram-img"
           src="assets/bai-2-1/slide-37-img-01.png"
           alt="Bốn ký hiệu phần tử logic chuẩn IEEE được gán nhãn A (XNOR), B (NOR), C (NAND) và D (AND)"
           style="max-height:340px;">
    </div>
    <div class="column-50">
      <div data-widget="quiz" data-config='{
        "type": "mcq",
        "question": "Quan sát hình bên, ký hiệu nào là của phần tử logic NAND?",
        "options": [
          "Ký hiệu A",
          "Ký hiệu B",
          "Ký hiệu C",
          "Ký hiệu D"
        ],
        "correct": 2,
        "explanation": "Đáp án đúng là ký hiệu C: thân phẳng dạng cổng AND kèm vòng tròn đảo ở ngõ ra tạo thành cổng NAND (A là XNOR, B là NOR, D là AND)."
      }'></div>
    </div>
  </div>
  <aside class="notes">Câu 3 trắc nghiệm nhanh theo giáo án gốc (PPTX slide 37): yêu cầu học viên gọi tên cả 4 ký hiệu A (XNOR), B (NOR), C (NAND), D (AND) để củng cố nhận dạng chuẩn IEEE.</aside>
</section>

<!-- ========== 11. TỔNG KẾT & HƯỚNG DẪN TỰ HỌC ========== -->

<section>
  <h2>TỔNG KẾT BÀI 2.1</h2>
  <div style="max-width:960px;margin:0 auto;">
    <div class="card-accent fragment fade-up">
      <p><strong class="fg-accent">1. Hệ đếm &amp; Chuyển đổi:</strong> 4 hệ cơ số (2, 8, 10, 16) theo trọng số \(N^i\); chuyển nhanh \(2 \leftrightarrow 8\) (nhóm 3 bit) và \(2 \leftrightarrow 16\) (nhóm 4 bit).</p>
    </div>
    <div class="card-box fragment fade-up">
      <p><strong class="fg-accent">2. Mã số nhị phân:</strong> BCD 8421, XS3 (tự bù 9), Gray (liền kề chỉ khác 1 bit) và mã LED 7 đoạn.</p>
    </div>
    <div class="card-accent fragment fade-up">
      <p><strong class="fg-accent">3. Đại số Boole:</strong> phân biệt luật Đồng nhất (\(X \cdot 1 = X, \; X + 0 = X\)) với luật Cưỡng bức / Null (\(X \cdot 0 = 0, \; X + 1 = 1\)) và định luật De Morgan.</p>
    </div>
    <div class="card-box fragment fade-up">
      <p><strong class="fg-accent">4. 7 phần tử logic &amp; IC 74xx:</strong> ký hiệu IEEE, bảng trạng thái, giản đồ xung, tính vạn năng NAND/NOR và sơ đồ chân DIP-14 (lưu ý <code>7402</code> chân 1 là 1Y).</p>
    </div>
  </div>
  <aside class="notes">Tổng kết 4 trụ cột kiến thức của Bài 2.1 giúp học viên hệ thống hóa mạch lạc trước khi chuyển sang phần câu hỏi ôn tập và chuẩn bị Bài 2.2.</aside>
</section>

<section>
  <h2>ÔN TẬP &amp; HƯỚNG DẪN TỰ HỌC</h2>
  <div class="columns" style="max-width:980px;margin:0 auto;">
    <div class="column-50">
      <div class="card-accent">
        <h3 class="fg-accent">Câu hỏi ôn tập</h3>
        <ol>
          <li class="fragment fade-up">Quy tắc chuyển đổi nhanh giữa các hệ đếm 2, 8, 10, 16.</li>
          <li class="fragment fade-up">Phân biệt mã BCD 8421, XS3 và ưu điểm chống nhiễu của mã Gray.</li>
          <li class="fragment fade-up">Áp dụng định luật De Morgan và nhận dạng 7 phần tử logic IEEE.</li>
          <li class="fragment fade-up">Tra cứu sơ đồ chân họ 74xx và mô phỏng trên Proteus.</li>
        </ol>
      </div>
    </div>
    <div class="column-50">
      <div class="card-box fragment fade-up">
        <h3 class="fg-accent">Phân nhóm chuẩn bị Bài 2.2</h3>
        <p><strong>Nhóm 1:</strong> Biểu diễn hàm logic bằng bảng trạng thái &amp; đại số (CTT, CTH).</p>
        <p><strong>Nhóm 2:</strong> Biểu diễn và rút gọn hàm logic bằng bìa Karnaugh.</p>
        <p class="hint" style="margin-top:0.5em;"><strong>Tài liệu:</strong> Giáo trình Kỹ thuật Xung số – Vi xử lý (HVHQ); Sổ tay IC 74xx; Proteus / CircuitJS.</p>
      </div>
    </div>
  </div>
  <aside class="notes">Giao 4 câu hỏi ôn tập củng cố Bài 2.1 và phân công hai nhóm chuẩn bị trước cho Bài 2.2 (Biểu diễn &amp; Rút gọn hàm logic) kèm thực hành thử 7400/7402 trên Proteus.</aside>
</section>
