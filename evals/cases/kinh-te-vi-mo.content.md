@@META@@
{"lang":"vi","profile":"general","packs":["auto"],"logo":"none"}
@@TITLE@@
Kinh tế Vi mô — Cung, Cầu, Co giãn & Hiệu quả Thị trường
@@THEME_OVERRIDE@@
.reveal .columns {
  flex-wrap: wrap;
}
.reveal .column,
.reveal .column-50 {
  min-width: 0;
  flex: 1 1 340px;
}
.reveal .column-40 {
  min-width: 0;
  flex: 1 1 280px;
}
.reveal .column-60 {
  min-width: 0;
  flex: 1.4 1 380px;
}
.reveal .katex-display {
  font-size: 0.86em;
  overflow-x: auto;
  max-width: 100%;
  margin: 0.3em 0;
}
@@SLIDES@@
<section class="slide-center">
  <p class="fg-accent" style="font-weight:600;letter-spacing:0.06em;">KINH TẾ VI MÔ &bull; CHƯƠNG 2 &amp; 3</p>
  <h1>CUNG, CẦU, CO GIÃN &amp; HIỆU QUẢ THỊ TRƯỜNG</h1>
  <p class="subtitle">Cơ chế hình thành giá cân bằng, độ nhạy doanh thu và phân tích phúc lợi xã hội</p>
  <p class="hint">Phím mũi tên chuyển slide &bull; M mục lục &bull; B bảng đen &bull; C bút vẽ &bull; S ghi chú &bull; R hiện đáp án</p>
  <aside class="notes">Chào lớp và dẫn nhập bằng một ví dụ thời sự về biến động giá nông sản hoặc giá thuê nhà đô thị để học viên thấy quy luật cung – cầu vận hành ngay trong đời sống hàng ngày.</aside>
</section>

<section>
  <h2>Mục tiêu bài học</h2>
  <div class="justify-list" style="max-width:980px;margin:0 auto;">
    <p class="fragment fade-up"><strong class="fg-accent">Sau buổi học, sinh viên có khả năng:</strong></p>
    <ul>
      <li class="fragment fade-up"><strong>Phân biệt</strong> sự di chuyển dọc đường cung/cầu do giá với sự dịch chuyển cả đường do yếu tố ngoại sinh.</li>
      <li class="fragment fade-up"><strong>Xác định</strong> giá cân bằng \(P^*\), sản lượng cân bằng \(Q^*\) và tác động của các cú sốc thị trường qua 4 bước chuẩn.</li>
      <li class="fragment fade-up"><strong>Tính toán</strong> hệ số co giãn cầu theo giá \(E_d\) và dự báo biến động tổng doanh thu \(TR = P \cdot Q\).</li>
      <li class="fragment fade-up"><strong>Đánh giá</strong> thặng dư tiêu dùng, thặng dư sản xuất và tổn thất vô ích (DWL) khi Nhà nước áp dụng giá trần hoặc thuế.</li>
    </ul>
  </div>
  <aside class="notes">Giới thiệu lộ trình 4 phần gắn liền với 4 chuẩn đầu ra từ hiểu khái niệm đến mô phỏng tham số và phân tích chính sách công.</aside>
</section>

<section>
  <h2>Phần 1: Cầu (Demand) &amp; Quy luật Cầu</h2>
  <div class="card-accent fragment fade-up">
    <p><strong class="fg-accent">Quy luật cầu:</strong> Trong điều kiện các yếu tố khác không đổi (<em>ceteris paribus</em>), khi giá hàng hóa \(P\) tăng thì lượng cầu \(Q_d\) giảm, và ngược lại.</p>
  </div>
  <ul>
    <li class="fragment fade-up"><strong>Hàm cầu tuyến tính điển hình:</strong> \(Q_d = \alpha - \beta P\) hoặc dạng hàm ngược \(P = a - bQ_d\) với độ dốc âm.</li>
    <li class="fragment fade-up"><strong>Di chuyển dọc đường cầu:</strong> chỉ xảy ra khi <em>giá của chính hàng hóa đó</em> thay đổi, làm thay đổi lượng cầu \(Q_d\).</li>
    <li class="fragment fade-up"><strong>Dịch chuyển đường cầu:</strong> xảy ra khi các yếu tố ngoài giá thay đổi (thu nhập, giá hàng liên quan, thị hiếu, kỳ vọng, số người mua).</li>
  </ul>
  <aside class="notes">Nhấn mạnh bẫy kinh điển mà sinh viên hay nhầm: phân biệt thật rạch ròi giữa "lượng cầu thay đổi" (trượt dọc đường D) và "cầu thay đổi" (dịch chuyển toàn bộ đường D sang trái hoặc phải).</aside>
</section>

<section>
  <h2>Các yếu tố làm dịch chuyển đường cầu</h2>
  <div class="columns">
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-accent">Nhân tố Thu nhập &amp; Hàng liên quan</h3>
        <ul>
          <li><strong>Hàng thông thường:</strong> Thu nhập tăng \(\Rightarrow\) Cầu tăng (dịch phải).</li>
          <li><strong>Hàng thứ cấp:</strong> Thu nhập tăng \(\Rightarrow\) Cầu giảm (dịch trái).</li>
          <li><strong>Hàng thay thế:</strong> Giá trà tăng \(\Rightarrow\) Cầu cà phê tăng.</li>
          <li><strong>Hàng bổ sung:</strong> Giá xăng tăng \(\Rightarrow\) Cầu ô tô giảm.</li>
        </ul>
      </div>
    </div>
    <div class="column-50">
      <div class="card-box fragment fade-up">
        <h3 class="fg-accent">Nhân tố Phi giá khác</h3>
        <ul>
          <li><strong>Thị hiếu &amp; xu hướng:</strong> Quảng cáo, trào lưu tiêu dùng làm tăng mức sẵn lòng trả.</li>
          <li><strong>Kỳ vọng tương lai:</strong> Dự báo giá tháng sau tăng khiến cầu hiện tại tăng.</li>
          <li><strong>Quy mô thị trường:</strong> Số lượng người mua tăng đẩy đường cầu thị trường dịch sang phải.</li>
        </ul>
      </div>
    </div>
  </div>
  <aside class="notes">Yêu cầu sinh viên tự lấy thêm một ví dụ về hàng hóa thứ cấp và một cặp hàng hóa bổ sung tại Việt Nam.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh — Quy luật Cầu (Điền khuyết)</h2>
  <div data-widget="quiz" data-config='{
    "type": "cloze",
    "question": "Trong điều kiện các yếu tố khác không đổi, khi giá hàng hóa {{blank}}, lượng cầu thường {{blank}} theo quy luật cầu.",
    "blanks": [
      {"answers": ["tăng", "tang"]},
      {"answers": ["giảm", "giam"]}
    ],
    "explanation": "Quy luật cầu phản ánh mối quan hệ nghịch biến giữa giá (P) và lượng cầu (Qd): giá tăng làm giảm sức mua tương đối và thúc đẩy người tiêu dùng chuyển sang hàng thay thế."
  }'></div>
  <aside class="notes">Cho sinh viên điền trực tiếp hoặc gọi nhanh 1 bạn trả lời. Lưu ý cả cặp từ ngược (giảm/tăng) chỉ đúng nếu vế đầu là giảm.</aside>
</section>

<section>
  <h2>Phần 2: Cung (Supply) &amp; Trạng thái Cân bằng</h2>
  <div class="columns">
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <p><strong class="fg-accent">Quy luật cung:</strong> Giá tăng thúc đẩy doanh nghiệp mở rộng sản lượng \(Q_s\) để tối đa hóa lợi nhuận (<em>ceteris paribus</em>).</p>
      </div>
      <ul>
        <li class="fragment fade-up"><strong>Nhân tố dịch chuyển cung:</strong> Giá đầu vào, công nghệ, thuế/trợ cấp, kỳ vọng, số người bán.</li>
        <li class="fragment fade-up"><strong>Cân bằng thị trường:</strong> Tại \(P^*\) sao cho \(Q_d(P^*) = Q_s(P^*)\), thị trường tự giải tỏa hết hàng hóa.</li>
      </ul>
    </div>
    <div class="column-50">
      <div class="card-box fragment fade-up">
        <h3 class="fg-accent">Mất cân bằng tạm thời</h3>
        <ul>
          <li><strong>Dư thừa (\(P &gt; P^*\)):</strong> \(Q_s &gt; Q_d\) tạo áp lực giảm giá về \(P^*\).</li>
          <li><strong>Thiếu hụt (\(P &lt; P^*\)):</strong> \(Q_d &gt; Q_s\) tạo áp lực đẩy giá tăng lên \(P^*\).</li>
        </ul>
      </div>
    </div>
  </div>
  <aside class="notes">Nhấn mạnh cơ chế "bàn tay vô hình" tự điều chỉnh giá khi xảy ra dư thừa hoặc thiếu hụt nếu không có rào cản giá từ bên ngoài.</aside>
</section>

<section class="slide-center">
  <h2>Thảo luận nhóm — Chọn đội phản biện thị trường</h2>
  <div class="card-accent" style="max-width:860px;text-align:left;">
    <p><strong class="fg-accent">Tình huống gợi mở:</strong> Khi chi phí phân bón tăng mạnh nhưng đồng thời nhu cầu lương thực xuất khẩu cũng tăng, điều gì chắc chắn xảy ra với giá cân bằng \(P^*\) và sản lượng \(Q^*\)?</p>
  </div>
  <div data-widget="random-picker" data-config='{"items": ["Nhóm Cầu (Người tiêu dùng)", "Nhóm Cung (Doanh nghiệp)", "Nhóm Điều tiết (Nhà nước)", "Nhóm Phản biện (Kinh tế học)"], "label": "Chọn nhóm trình bày phân tích"}'></div>
  <aside class="notes">Cho các nhóm thảo luận 90 giây trước khi quay chọn. Gợi ý đáp án: cung giảm (trái) và cầu tăng (phải) cùng đẩy giá P* tăng chắc chắn, còn sản lượng Q* là bất định tùy độ lớn hai cú sốc.</aside>
</section>

<section>
  <h2>Mô phỏng tương tác — Dịch chuyển Cân bằng Cung – Cầu</h2>
  <div data-widget="parametric-plot" data-config='{
    "title": "Thị trường cạnh tranh: P_D = a - 4Q và P_S = b + 2Q",
    "xRange": [0, 20],
    "yRange": [0, 125],
    "xLabel": "Q (nghìn sp)",
    "yLabel": "P (nghìn đ)",
    "params": [
      {"name": "a", "label": "Sức cầu (a)", "min": 60, "max": 120, "step": 6, "value": 90, "unit": ""},
      {"name": "b", "label": "Chi phí cung (b)", "min": 12, "max": 36, "step": 6, "value": 18, "unit": ""}
    ],
    "curves": [
      {"expr": "max(0, a - 4*x)", "label": "Đường cầu (D)", "color": "accent"},
      {"expr": "b + 2*x", "label": "Đường cung (S)", "color": "accent2"}
    ],
    "markers": [
      {"xExpr": "(a - b)/6", "yExpr": "b + 2*((a - b)/6)", "label": "E*", "color": "signal1"}
    ],
    "readout": [
      {"label": "Q*", "expr": "(a - b)/6", "decimals": 1},
      {"label": "P*", "expr": "b + 2*((a - b)/6)", "decimals": 1},
      {"label": "Thặng dư CS", "expr": "2 * ((a - b)/6)^2", "decimals": 0}
    ]
  }'></div>
  <aside class="notes">Kéo thanh trượt Sức cầu (a) lên 108 và giữ b = 18 để chứng minh cả Q* và P* đều tăng; sau đó kéo Chi phí cung (b) lên 36 để quan sát trạng thái lạm phát chi phí đẩy (P* tăng, Q* giảm).</aside>
</section>

<section>
  <h2>Thực hành — Quy trình 4 bước phân tích cú sốc thị trường</h2>
  <div data-widget="match-order" data-config='{
    "mode": "order",
    "title": "Sắp xếp đúng thứ tự 4 bước phân tích sự thay đổi trạng thái cân bằng:",
    "items": [
      "Xác định sự kiện tác động trực tiếp đến đường Cầu, đường Cung hay cả hai đường",
      "Xác định hướng dịch chuyển của đường bị tác động (sang phải hay sang trái)",
      "Đối chiếu trạng thái dư thừa hoặc thiếu hụt phát sinh tại mức giá cũ",
      "Xác định mức giá cân bằng P* và sản lượng cân bằng Q* mới tại giao điểm mới"
    ],
    "explanation": "Quy trình 4 bước chuẩn giúp tách bạch nhân tố ngoại sinh làm dịch chuyển đường với cơ chế điều chỉnh giá nội sinh trên đồ thị."
  }'></div>
  <aside class="notes">Cho sinh viên lên bảng sắp xếp thứ tự 4 bước chuẩn trước khi giải các bài tập tình huống cuối chương.</aside>
</section>

<section>
  <h2>Bài tập tính toán — Cân bằng Thị trường</h2>
  <div data-widget="quiz" data-config='{
    "type": "fill",
    "question": "Cho hàm cầu ngược \\(P = 100 - 2Q\\) và hàm cung ngược \\(P = 20 + 2Q\\). Hãy tính sản lượng cân bằng \\(Q^*\\) của thị trường:",
    "correct": "20",
    "answers": ["20", "20.0"],
    "tolerance": 0.1,
    "placeholder": "Nhập giá trị Q* (VD: 20)",
    "verify": {"kind": "formula", "expr": "(a - b)/(c + d)", "vars": {"a": 100, "b": 20, "c": 2, "d": 2}, "tolerance": 0.1},
    "explanation": "Tại cân bằng: \\(100 - 2Q^* = 20 + 2Q^* \\Rightarrow 4Q^* = 80 \\Rightarrow Q^* = 20\\). Thay lại được \\(P^* = 60\\)."
  }'></div>
  <aside class="notes">Nhấn mạnh bước kiểm tra lại: thay Q* = 20 vào cả hai hàm đều thu được cùng mức giá P* = 60.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh — Di chuyển hay Dịch chuyển?</h2>
  <div data-widget="quiz" data-config='{
    "type": "tf",
    "question": "Khi giá nguyên liệu đầu vào sản xuất bánh mì tăng lên làm giảm cung bánh mì, cả đường cung lẫn đường cầu bánh mì đều đồng thời dịch chuyển sang trái.",
    "correct": false,
    "explanation": "Sai. Giá nguyên liệu chỉ làm chi phí biên tăng nên đường Cung (S) dịch chuyển sang trái; đường Cầu (D) giữ nguyên vị trí, thị trường chỉ trượt dọc trên đường Cầu lên mức giá cân bằng cao hơn."
  }'></div>
  <aside class="notes">Nhấn mạnh lại lỗi phổ biến nhất ở chương Cung – Cầu: giá thay đổi không làm đường cầu dịch chuyển mà chỉ gây ra di chuyển dọc theo đường cầu cố định.</aside>
</section>

<section>
  <h2>Phần 3: Độ co giãn của Cầu theo Giá (\(E_d\))</h2>
  <div class="card-box fragment fade-up" style="text-align:center;">
    $$E_d = \frac{\%\Delta Q_d}{\%\Delta P} \approx \frac{Q_2 - Q_1}{(Q_2 + Q_1)/2} \div \frac{P_2 - P_1}{(P_2 + P_1)/2}$$
  </div>
  <div class="columns">
    <div class="column-50">
      <ul>
        <li class="fragment fade-up"><strong>\(|E_d| &gt; 1\) (Co giãn nhiều):</strong> Người mua nhạy cảm với giá; có nhiều hàng thay thế gần.</li>
        <li class="fragment fade-up"><strong>\(|E_d| &lt; 1\) (Ít co giãn):</strong> Hàng thiết yếu, ít lựa chọn thay thế hoặc chi phí chiếm tỷ trọng nhỏ.</li>
      </ul>
    </div>
    <div class="column-50">
      <ul>
        <li class="fragment fade-up"><strong>\(|E_d| = 1\) (Co giãn đơn vị):</strong> \(\%\Delta Q_d\) bằng đúng độ lớn \(\%\Delta P\), tổng doanh thu \(TR\) đạt cực đại.</li>
        <li class="fragment fade-up"><strong>Công thức trung điểm:</strong> Bảo đảm hệ số \(E_d\) đồng nhất dù tính theo chiều giá tăng hay giảm.</li>
      </ul>
    </div>
  </div>
  <aside class="notes">Giải thích vì sao công thức trung điểm lại cần thiết khi tính hệ số co giãn giữa hai điểm rời rạc (A → B vs B → A).</aside>
</section>

<section>
  <h2>Độ co giãn Chéo (\(E_{xy}\)) &amp; Độ co giãn Thu nhập (\(E_I\))</h2>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Chỉ tiêu</th>
          <th>Công thức</th>
          <th>Dấu hệ số</th>
          <th>Phân loại hàng hóa</th>
        </tr>
      </thead>
      <tbody>
        <tr class="fragment fade-up">
          <td><strong>Co giãn chéo</strong></td>
          <td>\(E_{xy} = \dfrac{\%\Delta Q_x}{\%\Delta P_y}\)</td>
          <td>\(E_{xy} &gt; 0\)</td>
          <td>Hai hàng hóa <strong>thay thế</strong> (VD: gạo tẻ – bún phở)</td>
        </tr>
        <tr class="fragment fade-up">
          <td><strong>Co giãn chéo</strong></td>
          <td>\(E_{xy} = \dfrac{\%\Delta Q_x}{\%\Delta P_y}\)</td>
          <td>\(E_{xy} &lt; 0\)</td>
          <td>Hai hàng hóa <strong>bổ sung</strong> (VD: máy in – hộp mực)</td>
        </tr>
        <tr class="fragment fade-up">
          <td><strong>Co giãn thu nhập</strong></td>
          <td>\(E_I = \dfrac{\%\Delta Q}{\%\Delta I}\)</td>
          <td>\(0 &lt; E_I \le 1\) / \(E_I &gt; 1\)</td>
          <td>Hàng <strong>thiết yếu</strong> / Hàng <strong>xa xỉ</strong> (bình thường)</td>
        </tr>
        <tr class="fragment fade-up">
          <td><strong>Co giãn thu nhập</strong></td>
          <td>\(E_I = \dfrac{\%\Delta Q}{\%\Delta I}\)</td>
          <td>\(E_I &lt; 0\)</td>
          <td>Hàng <strong>thứ cấp</strong> (VD: mì gói bình dân khi thu nhập cao)</td>
        </tr>
      </tbody>
    </table>
  </div>
  <aside class="notes">Nhấn mạnh rằng khác với Ed luôn âm (nên hay lấy trị tuyệt đối), dấu đại số của Exy và EI lại mang ý nghĩa phân loại bản chất hàng hóa.</aside>
</section>

<section>
  <h2>Mô phỏng tương tác — Đường Tổng doanh thu \(TR = P \cdot Q\)</h2>
  <div data-widget="parametric-plot" data-config='{
    "title": "Quan hệ giữa Co giãn cầu và Tổng doanh thu TR(Q) = (a - bQ)·Q",
    "xRange": [0, 30],
    "yRange": [0, 500],
    "xLabel": "Q (sản lượng)",
    "yLabel": "TR (nghìn đ)",
    "params": [
      {"name": "a", "label": "Giá chặn (a)", "min": 40, "max": 60, "step": 4, "value": 48, "unit": ""},
      {"name": "b", "label": "Độ dốc (b)", "min": 2, "max": 3, "step": 0.5, "value": 2, "unit": ""}
    ],
    "curves": [
      {"expr": "max(0, (a - b*x)*x)", "label": "Tổng doanh thu TR(Q)", "color": "accent"},
      {"expr": "a^2 / (4*b)", "label": "Ngưỡng cực đại TR_max", "color": "accent2"}
    ],
    "markers": [
      {"xExpr": "a / (2*b)", "yExpr": "a^2 / (4*b)", "label": "|Ed|=1", "color": "signal1"}
    ],
    "readout": [
      {"label": "Q tại |Ed|=1", "expr": "a / (2*b)", "decimals": 1},
      {"label": "Giá tối ưu P*", "expr": "a / 2", "decimals": 1},
      {"label": "TR cực đại", "expr": "a^2 / (4*b)", "decimals": 1}
    ]
  }'></div>
  <aside class="notes">Chỉ cho lớp thấy nửa bên trái đỉnh parabol tương ứng vùng cầu co giãn (|Ed| &gt; 1): giảm giá giúp tăng Q mạnh hơn nên TR tăng; nửa bên phải đỉnh là vùng ít co giãn (|Ed| &lt; 1): phải tăng giá mới tăng được TR.</aside>
</section>

<section>
  <h2>Thực hành — Ghép cặp Độ co giãn &amp; Chiến lược Giá</h2>
  <div data-widget="match-order" data-config='{
    "mode": "match",
    "title": "Ghép mỗi hệ số co giãn với nhận định kinh tế chính xác tương ứng:",
    "pairs": [
      {"left": "|Ed| > 1 (Cầu co giãn)", "right": "Giảm giá bán làm tăng tổng doanh thu TR"},
      {"left": "|Ed| < 1 (Cầu kém co giãn)", "right": "Tăng giá bán làm tăng tổng doanh thu TR"},
      {"left": "Exy > 0 (Co giãn chéo dương)", "right": "Hai hàng hóa có quan hệ thay thế cho nhau"},
      {"left": "EI < 0 (Co giãn thu nhập âm)", "right": "Hàng hóa thứ cấp khi thu nhập tăng thì cầu giảm"}
    ],
    "explanation": "Quy tắc doanh thu: giá và TR biến thiên ngược chiều ở miền |Ed| > 1 và cùng chiều ở miền |Ed| < 1; Exy > 0 chỉ hàng thay thế và EI < 0 chỉ hàng thứ cấp."
  }'></div>
  <aside class="notes">Gọi nhanh 1–2 sinh viên thao tác ghép cặp trực tiếp trên màn chiếu và giải thích từng cặp.</aside>
</section>

<section>
  <h2>Bài tập tính toán — Độ co giãn theo Phương pháp Trung điểm</h2>
  <div data-widget="quiz" data-config='{
    "type": "fill",
    "question": "Khi giá vé xem phim tăng từ \\(P_1 = 40\\) lên \\(P_2 = 60\\) nghìn đồng, lượng vé bán ra giảm từ \\(Q_1 = 120\\) xuống \\(Q_2 = 80\\). Tính độ lớn độ co giãn cầu theo giá \\(|E_d|\\) theo công thức trung điểm:",
    "correct": "1",
    "answers": ["1", "1.0", "1.00"],
    "tolerance": 0.02,
    "placeholder": "Nhập |Ed| (VD: 1.0)",
    "verify": {"kind": "formula", "expr": "abs(((q2-q1)/((q2+q1)/2)) / ((p2-p1)/((p2+p1)/2)))", "vars": {"p1": 40, "p2": 60, "q1": 120, "q2": 80}, "tolerance": 0.02},
    "explanation": "Ta có \\(\\%\\Delta Q = (80 - 120)/100 = -40\\%\\) và \\(\\%\\Delta P = (60 - 40)/50 = +40\\%\\). Suy ra \\(|E_d| = |-40\\% / 40\\%| = 1.0\\) (co giãn đơn vị)."
  }'></div>
  <aside class="notes">Kiểm tra cách lấy trung bình cộng (Q1+Q2)/2 = 100 và (P1+P2)/2 = 50. Bấm R nếu cần mở đáp án sau 90 giây.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh — Chiến lược Giá &amp; Doanh thu</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Một hãng có độ co giãn cầu theo giá \\(|E_d| = 1.6\\). Để tăng tổng doanh thu \\(TR\\), hãng nên làm gì?",
    "options": [
      "Giảm giá nhẹ (vì cầu co giãn nhiều)",
      "Tăng giá mạnh để thu thêm mỗi đơn vị",
      "Giữ nguyên giá vì doanh thu không đổi",
      "Cắt giảm sản lượng để tạo khan hiếm"
    ],
    "correct": 0,
    "explanation": "Vì |Ed| = 1.6 > 1 (cầu co giãn nhiều), giảm giá 1% sẽ kéo lượng cầu tăng khoảng 1.6%, làm tổng doanh thu TR = P·Q tăng lên."
  }'></div>
  <aside class="notes">Lưu ý thêm cho sinh viên: tối đa hóa doanh thu (TR) khác với tối đa hóa lợi nhuận (TR - TC), nhưng quy tắc co giãn luôn là bước định hướng giá đầu tiên.</aside>
</section>

<section>
  <h2>Phần 4: Thặng dư Thị trường &amp; Tổn thất Vô ích (DWL)</h2>
  <div class="columns">
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-accent">Thặng dư Tiêu dùng (CS)</h3>
        <p>Khoản chênh lệch giữa mức giá tối đa người mua sẵn lòng trả và mức giá thị trường thực trả.</p>
        <p>\(CS = \text{Diện tích dưới đường } D \text{ và trên } P\)</p>
      </div>
    </div>
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-accent">Thặng dư Sản xuất (PS)</h3>
        <p>Khoản chênh lệch giữa giá thị trường thực nhận và chi phí biên của người bán.</p>
        <p>\(PS = \text{Diện tích trên đường } S \text{ và dưới } P\)</p>
      </div>
    </div>
  </div>
  <div class="card-box fragment fade-up" style="text-align:center;">
    <strong>Tổng thặng dư xã hội:</strong> \(TS = CS + PS\) đạt cực đại tại trạng thái cân bằng cạnh tranh \((Q^*, P^*)\). Khi giao dịch bị bóp méo dưới \(Q^*\), phần phúc lợi bị mất gọi là <strong>Tổn thất vô ích (DWL)</strong>.
  </div>
  <aside class="notes">Nhấn mạnh ý nghĩa kinh tế học chuẩn tắc của cân bằng cạnh tranh: không một phân bổ nào khác có thể làm tăng tổng thặng dư xã hội khi không có ngoại tác.</aside>
</section>

<section>
  <h2>Khám phá đồ thị — CS, PS &amp; DWL dưới Giá trần \(P_c\)</h2>
  <div data-widget="diagram-hotspot" data-config='{
    "mode": "explore",
    "title": "Bấm vào 5 điểm nóng trên đồ thị để xem giải thích phúc lợi khi áp dụng giá trần Pc < P*",
    "hotspots": [
      {"id": "cs", "x": 20, "y": 43, "label": "CS (Thặng dư tiêu dùng)", "detail": "Thặng dư tiêu dùng sau khi có giá trần Pc: người mua được hàng ở mức giá thấp Pc nhưng số lượng giao dịch giảm xuống Qc."},
      {"id": "ps", "x": 18, "y": 71, "label": "PS (Thặng dư sản xuất)", "detail": "Thặng dư sản xuất bị thu hẹp mạnh do người bán chỉ nhận mức giá trần Pc và cung ứng ít hơn."},
      {"id": "dwl", "x": 36, "y": 50, "label": "DWL (Tổn thất vô ích)", "detail": "Phần tổng thặng dư xã hội bị mất vĩnh viễn do các giao dịch có ích trong đoạn [Qc, Q*] không thể diễn ra."},
      {"id": "eq", "x": 47, "y": 50, "label": "E* (Cân bằng tự do)", "detail": "Điểm cân bằng cạnh tranh (Q*, P*) giúp tối đa hóa tổng thặng dư CS + PS (DWL = 0)."},
      {"id": "short", "x": 46, "y": 65, "label": "Thiếu hụt (Qd - Qs)", "detail": "Tại mức giá trần Pc < P*, lượng cầu Qd vượt xa lượng cung Qs tạo ra cảnh xếp hàng, khan hiếm."}
    ]
  }'>
    <svg viewBox="0 0 640 300" role="img" aria-label="Đồ thị Cung Cầu minh họa Thặng dư tiêu dùng CS, Thặng dư sản xuất PS, Tổn thất vô ích DWL và Thiếu hụt khi đặt giá trần Pc thấp hơn P sao" style="width:100%;max-height:290px;display:block">
      <polygon points="70,40 197,101 197,195 70,195" fill="var(--accent)" fill-opacity="0.2" />
      <polygon points="70,195 197,195 70,250" fill="var(--signal-1)" fill-opacity="0.22" />
      <polygon points="197,101 300,150 197,195" fill="var(--accent2)" fill-opacity="0.32" />
      <line x1="70" y1="260" x2="590" y2="260" stroke="var(--text-secondary)" stroke-width="2" />
      <line x1="70" y1="25" x2="70" y2="260" stroke="var(--text-secondary)" stroke-width="2" />
      <line x1="70" y1="40" x2="530" y2="260" stroke="var(--accent)" stroke-width="3" />
      <line x1="70" y1="250" x2="530" y2="50" stroke="var(--signal-1)" stroke-width="3" />
      <line x1="70" y1="195" x2="430" y2="195" stroke="var(--accent2)" stroke-width="2.5" stroke-dasharray="6 4" />
      <line x1="197" y1="101" x2="197" y2="260" stroke="var(--text-secondary)" stroke-width="1.5" stroke-dasharray="4 4" />
      <line x1="300" y1="150" x2="300" y2="260" stroke="var(--text-secondary)" stroke-width="1.5" stroke-dasharray="4 4" />
      <line x1="394" y1="195" x2="394" y2="260" stroke="var(--text-secondary)" stroke-width="1.5" stroke-dasharray="4 4" />
      <circle cx="300" cy="150" r="5" fill="var(--text-primary)" />
      <text x="58" y="34" text-anchor="end" fill="var(--text-primary)" font-size="14" font-weight="700">P</text>
      <text x="598" y="264" fill="var(--text-primary)" font-size="14" font-weight="700">Q</text>
      <text x="536" y="255" fill="var(--accent)" font-size="15" font-weight="700">D</text>
      <text x="536" y="55" fill="var(--signal-1)" font-size="15" font-weight="700">S</text>
      <text x="58" y="200" text-anchor="end" fill="var(--accent2)" font-size="14" font-weight="700">Pc</text>
      <text x="197" y="278" text-anchor="middle" fill="var(--text-primary)" font-size="13">Qc</text>
      <text x="300" y="278" text-anchor="middle" fill="var(--text-primary)" font-size="13">Q*</text>
      <text x="394" y="278" text-anchor="middle" fill="var(--text-primary)" font-size="13">Qd</text>
      <text x="118" y="135" fill="var(--accent)" font-size="15" font-weight="700">CS</text>
      <text x="108" y="224" fill="var(--signal-1)" font-size="15" font-weight="700">PS</text>
      <text x="228" y="154" fill="var(--accent2)" font-size="14" font-weight="700">DWL</text>
      <text x="312" y="142" fill="var(--text-primary)" font-size="14" font-weight="700">E*</text>
      <text x="296" y="212" text-anchor="middle" fill="var(--accent2)" font-size="13" font-weight="600">Thiếu hụt</text>
    </svg>
  </div>
  <aside class="notes">Hướng dẫn sinh viên bấm lần lượt qua 5 điểm nóng CS, PS, DWL, E* và Thiếu hụt. Lưu ý: phần diện tích chuyển giao từ người bán sang người mua nằm giữa P* và Pc không làm giảm TS, chỉ có tam giác DWL mới là mất mát ròng của xã hội.</aside>
</section>

<section>
  <h2>So sánh chính sách kiểm soát giá: Giá trần vs Giá sàn</h2>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Tiêu chí so sánh</th>
          <th>Giá trần (\(P_{\text{trần}}\))</th>
          <th>Giá sàn (\(P_{\text{sàn}}\))</th>
        </tr>
      </thead>
      <tbody>
        <tr class="fragment fade-up">
          <td><strong>Bản chất pháp lý</strong></td>
          <td>Mức giá <strong>tối đa</strong> hợp pháp được phép bán</td>
          <td>Mức giá <strong>tối thiểu</strong> hợp pháp được phép trả</td>
        </tr>
        <tr class="fragment fade-up">
          <td><strong>Điều kiện có hiệu lực</strong></td>
          <td>Đặt <strong>dưới</strong> giá cân bằng (\(P_{\text{trần}} &lt; P^*\))</td>
          <td>Đặt <strong>trên</strong> giá cân bằng (\(P_{\text{sàn}} &gt; P^*\))</td>
        </tr>
        <tr class="fragment fade-up">
          <td><strong>Hệ quả thị trường</strong></td>
          <td><strong>Thiếu hụt</strong> (\(Q_d &gt; Q_s\)), chợ đen, giảm chất lượng</td>
          <td><strong>Dư thừa</strong> (\(Q_s &gt; Q_d\)), thất nghiệp (nếu là lương tối thiểu)</td>
        </tr>
        <tr class="fragment fade-up">
          <td><strong>Ví dụ điển hình</strong></td>
          <td>Trần giá thuê nhà, giá xăng dầu bán lẻ</td>
          <td>Lương tối thiểu vùng, giá thu mua lúa sàn</td>
        </tr>
      </tbody>
    </table>
  </div>
  <aside class="notes">Hỏi sinh viên điều gì xảy ra nếu Nhà nước đặt giá trần cao hơn P* (VD giá cân bằng 20.000 đ nhưng trần là 30.000 đ): khi đó giá trần KHÔNG có hiệu lực ràng buộc.</aside>
</section>

<section>
  <h2>Kiểm tra đồ thị — Tác động của Thuế đơn vị \(t\)</h2>
  <div data-widget="diagram-hotspot" data-config='{
    "mode": "quiz",
    "title": "Xác định vị trí các thành phần trên đồ thị khi đánh thuế t = Pb - Ps mỗi đơn vị:",
    "hotspots": [
      {"id": "pb", "x": 31, "y": 34, "label": "Giá người mua trả (Pb)", "detail": "Điểm trên đường Cầu ứng với sản lượng sau thuế Qt."},
      {"id": "ps", "x": 31, "y": 64, "label": "Giá người bán nhận (Ps)", "detail": "Điểm trên đường Cung ứng với sản lượng sau thuế Qt (Ps = Pb - t)."},
      {"id": "tax", "x": 21, "y": 49, "label": "Số thu thuế của Nhà nước", "detail": "Hình chữ nhật có diện tích bằng t × Qt = (Pb - Ps) × Qt."},
      {"id": "dwl", "x": 36, "y": 49, "label": "Tổn thất vô ích do thuế (DWL)", "detail": "Tam giác phúc lợi mất mát khi sản lượng giảm từ Q* xuống Qt."},
      {"id": "eq", "x": 47, "y": 50, "label": "Điểm cân bằng trước thuế (E*)", "detail": "Trạng thái (Q*, P*) trước khi áp dụng thuế đơn vị."}
    ]
  }'>
    <svg viewBox="0 0 640 300" role="img" aria-label="Đồ thị tác động của thuế đơn vị t gồm giá người mua Pb, giá người bán Ps, hình chữ nhật thu thuế và tam giác tổn thất vô ích DWL" style="width:100%;max-height:290px;display:block">
      <rect x="70" y="102" width="130" height="91" fill="var(--accent)" fill-opacity="0.22" />
      <polygon points="200,102 300,150 200,193" fill="var(--accent2)" fill-opacity="0.32" />
      <line x1="70" y1="260" x2="590" y2="260" stroke="var(--text-secondary)" stroke-width="2" />
      <line x1="70" y1="25" x2="70" y2="260" stroke="var(--text-secondary)" stroke-width="2" />
      <line x1="70" y1="40" x2="530" y2="260" stroke="var(--accent)" stroke-width="3" />
      <line x1="70" y1="250" x2="530" y2="50" stroke="var(--signal-1)" stroke-width="3" />
      <line x1="70" y1="102" x2="200" y2="102" stroke="var(--text-secondary)" stroke-width="1.5" stroke-dasharray="4 4" />
      <line x1="70" y1="193" x2="200" y2="193" stroke="var(--text-secondary)" stroke-width="1.5" stroke-dasharray="4 4" />
      <line x1="200" y1="102" x2="200" y2="260" stroke="var(--accent2)" stroke-width="2.5" />
      <line x1="300" y1="150" x2="300" y2="260" stroke="var(--text-secondary)" stroke-width="1.5" stroke-dasharray="4 4" />
      <circle cx="200" cy="102" r="5" fill="var(--accent)" />
      <circle cx="200" cy="193" r="5" fill="var(--signal-1)" />
      <circle cx="300" cy="150" r="5" fill="var(--text-primary)" />
      <text x="58" y="107" text-anchor="end" fill="var(--accent)" font-size="14" font-weight="700">Pb</text>
      <text x="58" y="198" text-anchor="end" fill="var(--signal-1)" font-size="14" font-weight="700">Ps</text>
      <text x="200" y="278" text-anchor="middle" fill="var(--text-primary)" font-size="13">Qt</text>
      <text x="300" y="278" text-anchor="middle" fill="var(--text-primary)" font-size="13">Q*</text>
      <text x="135" y="153" text-anchor="middle" fill="var(--accent)" font-size="14" font-weight="700">Thuế (t·Qt)</text>
      <text x="232" y="152" fill="var(--accent2)" font-size="13" font-weight="700">DWL</text>
      <text x="312" y="142" fill="var(--text-primary)" font-size="14" font-weight="700">E*</text>
    </svg>
  </div>
  <aside class="notes">Sử dụng chế độ quiz trên đồ thị để kiểm tra xem sinh viên có phân biệt được phần thu thuế (chuyển giao về ngân sách) với phần tổn thất vô ích DWL hay không.</aside>
</section>

<section>
  <h2>Kiểm tra nhanh — Cơ chế Giá trần (Điền khuyết)</h2>
  <div data-widget="quiz" data-config='{
    "type": "cloze",
    "question": "Một mức giá trần chỉ có hiệu lực ràng buộc khi được đặt {{blank}} mức giá cân bằng thị trường, dẫn tới tình trạng {{blank}} hàng hóa.",
    "blanks": [
      {"answers": ["dưới", "duoi", "thấp hơn", "thap hon"]},
      {"answers": ["thiếu hụt", "thieu hut", "khan hiếm", "khan hiem"]}
    ],
    "explanation": "Nếu giá trần đặt cao hơn P*, thị trường vẫn tự cân bằng tại P* nên chính sách không có hiệu lực; chỉ khi P_trần < P* mới phát sinh thiếu hụt (Qd > Qs)."
  }'></div>
  <aside class="notes">Củng cố mối liên hệ giữa điều kiện ràng buộc và trạng thái mất cân bằng trên đồ thị.</aside>
</section>

<section>
  <h2>Tình huống mô phỏng — Quyết định điều tiết giá nhà trọ</h2>
  <div data-widget="branching-scenario" data-config='{
    "title": "Xử lý khủng hoảng giá thuê trọ sinh viên tăng cao (P* = 4 triệu/tháng)",
    "start": "s1",
    "nodes": {
      "s1": {
        "text": "Giá thuê phòng trọ quanh khu đại học tăng lên 4 triệu đồng/tháng. Chính quyền địa phương muốn hỗ trợ sinh viên tiếp cận chỗ ở mà vẫn bảo đảm đủ phòng cho thuê dài hạn. Bạn đề xuất phương án nào?",
        "badge": "Bước 1 • Chính sách",
        "choices": [
          {"label": "Áp dụng giá trần cứng 2.5 triệu đồng/tháng", "next": "s2_ceiling", "feedback": "Giá trần thấp hơn hẳn cân bằng sẽ làm thu hẹp nguồn cung phòng trọ."},
          {"label": "Giữ giá thị trường, kết hợp trợ cấp trực tiếp cho sinh viên khó khăn và nới quy hoạch xây KTX", "next": "s2_supply", "feedback": "Vừa hỗ trợ sức mua mục tiêu vừa kích thích mở rộng nguồn cung dài hạn."}
        ]
      },
      "s2_ceiling": {
        "text": "Sau 6 tháng áp giá trần 2.5 triệu đồng, nhiều chủ nhà ngừng cho thuê hoặc đòi thu thêm phí phụ thu ngầm, sinh viên mới nhập học không tìm được phòng. Bạn điều chỉnh thế nào?",
        "badge": "Bước 2 • Hệ quả thiếu hụt",
        "choices": [
          {"label": "Giữ nguyên giá trần và siết phạt hành chính chủ nhà", "next": "out_risk", "feedback": "Không giải quyết gốc rễ thiếu cung nên thị trường ngầm càng lan rộng."},
          {"label": "Dỡ bỏ giá trần, chuyển sang hỗ trợ tiền thuê trực tiếp theo hộ nghèo", "next": "out_acceptable", "feedback": "Khôi phục lại động lực cung phòng dù giai đoạn chuyển tiếp vẫn cần thời gian."}
        ]
      },
      "s2_supply": {
        "text": "Phiếu hỗ trợ tiền thuê giúp sinh viên khó khăn giữ được chỗ ở, còn dự án ký túc xá mới kéo đường Cung (S) dịch sang phải khiến giá thuê dần hạ nhiệt một cách tự nhiên.",
        "badge": "Phân tích hiệu quả",
        "choices": [
          {"label": "Tổng kết mô hình cân bằng dài hạn", "next": "out_optimal", "feedback": "Tối đa hóa tổng thặng dư xã hội mà không tạo tổn thất vô ích DWL kéo dài."}
        ]
      },
      "out_risk": {
        "text": "Thị trường rơi vào thiếu hụt nghiêm trọng (DWL lớn), chất lượng phòng xuống cấp và phát sinh giao dịch chợ đen.",
        "outcome": "risk"
      },
      "out_acceptable": {
        "text": "Thị trường dần phục hồi về điểm cân bằng khi bỏ trần giá, nhưng đã mất một phần phúc lợi trong 6 tháng kiểm soát cứng.",
        "outcome": "acceptable"
      },
      "out_optimal": {
        "text": "Chính sách tối ưu: hỗ trợ đúng đối tượng mục tiêu và mở rộng cung để hạ giá bền vững mà không bóp méo tín hiệu giá.",
        "outcome": "optimal"
      }
    }
  }'></div>
  <aside class="notes">Dẫn lớp phân tích từng nhánh lựa chọn và nhấn mạnh bài học cốt lõi của kinh tế học vi mô: đừng kiểm soát giá khi có thể giải quyết qua trợ cấp thu nhập hoặc mở rộng nguồn cung.</aside>
</section>

<section>
  <h2>Kiểm tra tổng hợp — Phân chia gánh nặng Thuế</h2>
  <div data-widget="quiz" data-config='{
    "type": "mcq",
    "question": "Khi mặt hàng có cầu rất ít co giãn (\\(|E_d| = 0.2\\)) và cung co giãn (\\(E_s = 2.0\\)), ai chịu phần lớn gánh nặng thuế?",
    "options": [
      "Người mua chịu phần lớn qua giá mua tăng mạnh",
      "Người bán chịu toàn bộ nếu phải đi nộp thuế",
      "Người mua và người bán chia đều đúng 50% – 50%",
      "Không bên nào chịu vì giá cân bằng không đổi"
    ],
    "correct": 0,
    "explanation": "Gánh nặng thuế luôn dồn nhiều hơn về phía kém co giãn hơn của thị trường (bên ít khả năng rời bỏ giao dịch nhất), bất kể luật quy định người mua hay người bán trực tiếp nộp thuế."
  }'></div>
  <aside class="notes">Khẳng định nguyên lý phân bổ gánh nặng thuế (tax incidence): bên ít co giãn hơn chịu phần lớn thuế, không phụ thuộc việc ghi hóa đơn thuế lên người mua hay người bán.</aside>
</section>

<section>
  <h2>Hệ thống hóa công thức &amp; Tư duy Kinh tế Vi mô</h2>
  <div class="columns">
    <div class="column-50">
      <div class="card-box fragment fade-up">
        <h3 class="fg-accent">Công thức cốt lõi</h3>
        <ul>
          <li>Cân bằng thị trường: \(Q_d(P^*) = Q_s(P^*)\)</li>
          <li>Co giãn cầu theo giá: \(E_d = \%\Delta Q_d / \%\Delta P\)</li>
          <li>Tổng doanh thu: \(TR = P \cdot Q\) (cực đại tại \(|E_d| = 1\))</li>
        </ul>
      </div>
    </div>
    <div class="column-50">
      <div class="card-accent fragment fade-up">
        <h3 class="fg-accent">Nguyên tắc phân tích chính sách</h3>
        <ul>
          <li>Phúc lợi xã hội: \(TS = CS + PS\) cực đại tại \((Q^*, P^*)\)</li>
          <li>Giá trần/sàn chỉ có hiệu lực khi chặn vào miền cân bằng</li>
          <li>Độ nhạy co giãn càng lớn \(\Rightarrow\) DWL của thuế càng lớn</li>
        </ul>
      </div>
    </div>
  </div>
  <aside class="notes">Dành 2 phút chốt lại toàn bộ khung công thức và mối liên kết giữa 4 phần trong chương.</aside>
</section>

<section>
  <h2>Tổng kết &amp; Hướng dẫn tự học</h2>
  <div class="columns">
    <div class="column-50">
      <h3 class="fg-accent">Điểm cốt lõi cần nhớ</h3>
      <div class="card-accent fragment fade-up">
        <ul>
          <li>Phân biệt di chuyển dọc đường với dịch chuyển toàn bộ đường Cung/Cầu.</li>
          <li>Dùng \(|E_d|\) định hướng chiến lược giá và dự đoán phân bổ gánh nặng thuế.</li>
          <li>Đo lường hiệu quả thị trường qua \(CS\), \(PS\) và tổn thất vô ích \(DWL\).</li>
        </ul>
      </div>
    </div>
    <div class="column-50">
      <h3 class="fg-accent">Nhiệm vụ chuẩn bị tiết sau</h3>
      <div class="card-box fragment fade-up">
        <ol>
          <li>Giải bộ 5 bài tập tính cân bằng thị trường sau thuế đơn vị \(t\).</li>
          <li>Thu thập số liệu thực tế một chính sách bình ổn giá tại Việt Nam.</li>
          <li>Đọc trước chương <em>Lý thuyết hành vi người tiêu dùng &amp; Đường bàng quan</em>.</li>
        </ol>
      </div>
    </div>
  </div>
  <aside class="notes">Giao bài tập về nhà và nhắc sinh viên đọc trước phần đường ngân sách và đường bàng quan cho buổi học kế tiếp.</aside>
</section>
