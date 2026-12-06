# EduWidgets Catalog (v6.0 — Auto-Generated)

> Nguồn chân lý duy nhất sinh tự động bởi `node scripts/build.mjs --generate-catalog`. Không sửa tay.

## Cú pháp chuẩn duy nhất

```html
<div data-widget="<id>" data-config='{"key":"value"}'></div>
```

- Giá trị `data-config` phải là **JSON hợp lệ** (dùng dấu nháy kép cho key/string; bọc thuộc tính bằng dấu nháy đơn `'...'`).
- Tối đa **1 bài tập tương tác** (`match-order`, `branching-scenario`, `conversion-exercise`, `tt-exercise`, `td-exercise`) trên mỗi `<section>`.

## Bảng tổng hợp (23 widgets)

| ID (`data-widget`) | Nhóm | Tên hiển thị | Mô tả ngắn |
|---|---|---|---|
| `quiz` | `core` | Quiz Engine (MCQ / Đúng-Sai / Điền khuyết / Cloze) | Câu hỏi tương tác có kiểm tra ngay, giải thích chi tiết và nút làm lại (hỗ trợ nhiều ô trống cloze). |
| `random-picker` | `core` | Quay số / Chọn ngẫu nhiên (Random Picker) | Chọn ngẫu nhiên không lặp theo dãy số 1..max (mặc định 23, chỉnh sửa được) hoặc theo danh sách items tùy chọn (tên, nhóm, chủ đề). |
| `branching-scenario` | `universal` | Tình huống phân nhánh (Branching Scenario) | Cây quyết định tương tác theo từng bước với phản hồi lựa chọn, dấu vết hành trình và thẻ kết quả. |
| `diagram-hotspot` | `universal` | Điểm nóng trên hình / sơ đồ (Diagram Hotspot) | Khám phá hoặc kiểm tra vị trí trực tiếp trên ảnh/SVG đặt trong slot của widget. |
| `match-order` | `universal` | Ghép cặp & Sắp xếp thứ tự (Match / Order) | Bài tập tương tác ghép cặp hai cột (match) hoặc sắp xếp trình tự (order) cho mọi môn học. |
| `parametric-plot` | `universal` | Đồ thị tham số tương tác (Parametric Plot) | Vẽ đồ thị hàm số SVG trực tiếp từ biểu thức toán học với thanh trượt tham số, điểm đánh dấu và bảng đọc giá trị tức thời. |
| `boolean-demo` | `dtso` | Thẻ định luật Đại số Boolean | Hiển thị các định luật đại số Boolean (Giao hoán, Kết hợp, Phân bố, Hấp thụ, Nuốt, Giản ước, De Morgan), click để lật vế phải. |
| `boolean-steps` | `dtso` | Rút gọn biểu thức Boolean từng bước | Trình bày các bước biến đổi đại số kèm nhãn định luật áp dụng (có sẵn ví dụ 1–3 hoặc tự truyền steps). |
| `circuit-builder` | `dtso` | Trình dựng mạch từ biểu thức Boolean | Tự động phân tích biểu thức Boolean thành sơ đồ cổng logic SVG tương tác, hỗ trợ dấu đảo nhóm !(A*B). |
| `code-converter` | `dtso` | Chuyển đổi mã (BCD / XS3 / Gray) + LED 7 đoạn | Hiển thị đồng thời mã nhị phân, BCD 8421, Excess-3, Gray và LED 7 đoạn nhiều chữ số. |
| `combined-circuit` | `dtso` | Mạch tổ hợp mẫu Y = (A·B) + C̄ | Mô phỏng mạch kết hợp gồm cổng AND, NOT, OR với hiển thị giá trị trung gian theo thời gian thực. |
| `conversion-exercise` | `dtso` | Bài tập chuyển đổi hệ đếm & mã Gray | Bài tập tự điền hoặc kéo-thả thẻ đáp án cho bin2oct, oct2bin, bin2hex, hex2bin, bin2gray, gray2bin. |
| `counter-simulator` | `dtso` | Mô phỏng bộ đếm nhị phân / Mod-N | Mô phỏng bộ đếm lên/xuống 2–4 bit tùy chỉnh modulus hoặc dải đếm, có LED bit Q và giản đồ sóng đa kênh. |
| `ff-simulator` | `dtso` | Mô phỏng Flip-Flop (RS-NOR, RS-NAND, D, JK, T) | Mô phỏng tương tác 5 loại Flip-Flop chuẩn với nút cấp xung CLK, trạng thái Q/Q̄ và giản đồ sóng đa kênh. |
| `gate-conversion` | `dtso` | Chuyển đổi cổng vạn năng (NAND / NOR) | Minh họa sơ đồ tạo cổng NOT, AND, OR chỉ từ cổng NAND hoặc chỉ từ cổng NOR. |
| `gate-simulator` | `dtso` | Mô phỏng cổng logic (IEEE SVG) | Mô phỏng tương tác 7 cổng logic (NOT, AND, NAND, OR, NOR, XOR, XNOR) với tín hiệu màu theo thời gian thực. |
| `ic-pinout` | `dtso` | Sơ đồ chân IC số họ 74xx | Hiển thị vỏ DIP 14 chân của IC 7400/7402/7404/7408/7432/7486; rê chuột xem chức năng chân, click để tô sáng cổng. |
| `kmap` | `dtso` | Bìa Karnaugh (K-Map SOP/POS) | Bìa Karnaugh tương tác 2–4 biến, tự động nhóm tối ưu chính xác cả dạng chuẩn tắc tuyển (SOP) và hội (POS). |
| `number-converter` | `dtso` | Chuyển đổi hệ đếm (2 / 8 / 10 / 16 / BCD) | Nhập số thập phân và xem kết quả quy đổi tức thời sang nhị phân, bát phân, thập lục phân và BCD 8421. |
| `td-exercise` | `dtso` | Bài tập giản đồ xung cổng logic | Kéo thả thẻ 0/1 theo từng chu kỳ để vẽ dạng sóng ngõ ra Y của cổng logic. |
| `timing-diagram` | `dtso` | Giản đồ xung cổng logic | Hiển thị giản đồ thời gian chạy từng bước (mặc định 900ms/bước), bắt đầu ở trạng thái Đặt lại. |
| `truth-table` | `dtso` | Bảng trạng thái cổng logic | Bảng chân trị đồng bộ với gate-simulator, mặc định ẩn sau nút bật/tắt để hỗ trợ giảng dạy. |
| `tt-exercise` | `dtso` | Bài tập bảng trạng thái cổng logic | Kéo thả thẻ 0/1 hoàn thành cột ngõ ra Y của bảng chân trị cổng logic. |

## Schema thuộc tính (`data-config`)

| ID (`data-widget`) | Thuộc tính (`meta.schema`) |
|---|---|
| `quiz` | `type`: "mcq"\|"tf"\|"fill"\|"cloze" = "mcq" — Loại câu hỏi: trắc nghiệm (mcq), đúng/sai (tf), điền khuyết (fill), hoặc điền nhiều chỗ trống (cloze).; `question`*: string — Nội dung câu hỏi (hỗ trợ HTML an toàn, KaTeX, và các placeholder {{blank}}/{{1}} cho cloze).; `template`: string — Mẫu câu hỏi chứa {{blank}} / {{1}} tuỳ chọn cho loại cloze (nếu question làm tiêu đề riêng).; `options`: array — Danh sách phương án cho mcq/tf (tf mặc định ["Đúng", "Sai"] theo ngôn ngữ trang).; `correct`: number\|boolean\|string — Chỉ số đáp án đúng (0-based cho mcq/tf), boolean cho tf (true=0, false=1), hoặc đáp án chuỗi/số cho fill.; `answers`: array — Danh sách đáp án cho fill hoặc mảng đáp án theo từng ô trống cho cloze (hỗ trợ mảng con các đáp án thay thế).; `blanks`: array — Cấu hình từng ô trống cho cloze: [{ answers: [...], tolerance?, placeholder? }].; `tolerance`: number — Sai số số học cho phép (>= 0) đối với câu hỏi fill/cloze có đáp án dạng số (\|user - expected\| <= tolerance).; `placeholder`: string = "Nhập đáp án..." — Văn bản gợi ý trong ô nhập liệu cho loại fill.; `explanation`: string = "" — Giải thích chi tiết hiển thị sau khi trả lời hoặc khi giáo viên nhấn phím R.; `verify`: object — Metadata tuỳ chọn cho bộ kiểm chứng tự động (ví dụ universal: verify.kind="formula"; dtso: kind="gate"\|"radix"\|"expr"\|"kmap"\|"ff"). |
| `random-picker` | `max`: number = 23 — Số tối đa ở chế độ quay số ngẫu nhiên không lặp từ 1 đến max (dùng khi không truyền items).; `items`: array — Danh sách tùy chọn (tên học viên, nhóm, chủ đề...) để chọn ngẫu nhiên không lặp thay cho dãy số 1..max.; `label`: string — Nhãn hiển thị tùy chỉnh cho hàng cấu hình (mặc định tự động theo ngôn ngữ trang).; `unit`: string — Đơn vị hiển thị khi đã chọn hết danh sách (mặc định "học viên" ở chế độ số hoặc "mục" ở chế độ items). |
| `branching-scenario` | `title`: string — Tiêu đề tình huống (tuỳ chọn).; `start`*: string — ID của nút khởi đầu trong object nodes.; `nodes`*: object — Bản đồ nút { [id]: { text, badge?, choices?: [{ label, next, feedback? }], outcome?: "optimal"\|"acceptable"\|"risk"\|"end" } }. |
| `diagram-hotspot` | `mode`: "explore"\|"quiz" = "explore" — Chế độ khám phá chi tiết (explore) hoặc đố tìm vị trí trên sơ đồ (quiz).; `title`: string — Tiêu đề sơ đồ (tuỳ chọn).; `image`: string — Đường dẫn ảnh dự phòng chỉ dùng khi slot bên trong widget không có <img> hoặc <svg>.; `hotspots`*: array — Danh sách điểm đánh dấu: [{ id?, x, y, label, detail? }] với toạ độ x, y trong [0..100] (%). |
| `match-order` | `mode`: "match"\|"order" = "match" — Chế độ bài tập: ghép cặp (match) hoặc sắp xếp thứ tự (order).; `title`: string — Tiêu đề ngắn gọn cho bài tập (tuỳ chọn).; `pairs`: array — Danh sách 2–8 cặp { left, right } khi mode="match".; `items`: array — Danh sách 2–8 mục theo thứ tự chuẩn khi mode="order".; `explanation`: string = "" — Giải thích hiển thị khi hoàn thành đúng hoặc nhấn Xem đáp án (R). |
| `parametric-plot` | `title`: string — Tiêu đề đồ thị (tuỳ chọn).; `xRange`: array = [-5,5] — Khoảng trục hoành [xmin, xmax].; `yRange`: array = [-5,5] — Khoảng trục tung [ymin, ymax].; `xLabel`: string — Nhãn trục X.; `yLabel`: string — Nhãn trục Y.; `params`: array — Danh sách thanh trượt tham số: [{ name, label?, min, max, step, value, unit? }].; `curves`*: array — Danh sách đường cong: [{ expr, label?, color?: "accent"\|"accent2"\|"signal1"\|"signal0", dashed?: boolean }].; `markers`: array — Điểm đánh dấu động: [{ xExpr, yExpr, label?, color? }].; `readout`: array — Thẻ đọc giá trị tức thời: [{ label, expr, unit?, decimals? }]. |
| `boolean-demo` | `law`: "all"\|"commutative"\|"associative"\|"distributive"\|"absorption"\|"domination"\|"simplification"\|"demorgan" = "all" — Nhóm định luật Boolean cần hiển thị (hoặc "all" để hiện tất cả) |
| `boolean-steps` | `example`: "1"\|"2"\|"3" = "1" — Mã ví dụ rút gọn có sẵn (1, 2 hoặc 3); `title`: string — Tiêu đề biểu thức tùy chỉnh (hỗ trợ <span class="over">); `steps`: array — Danh sách bước rút gọn tùy chỉnh { expr, law } |
| `circuit-builder` | `expr`: string = "AB" — Biểu thức Boolean (hỗ trợ !, ~, ', *, +, ^, (), hằng 0/1); `inputs`: array — Danh sách tên biến đầu vào tùy chọn (tự trích xuất thêm từ AST) |
| `code-converter` | `max`: integer = 99 — Giá trị thập phân tối đa (quyết định số LED 7 đoạn); `initial`: integer = 0 — Giá trị thập phân khởi tạo ban đầu |
| `combined-circuit` | — (không cần tham số) |
| `conversion-exercise` | `type`: "bin2oct"\|"bin2hex"\|"oct2bin"\|"hex2bin"\|"bin2gray"\|"gray2bin" = "bin2oct" — Chiều chuyển đổi hệ đếm / mã Gray; `value`*: string — Giá trị nguồn hợp lệ theo hệ đếm (khoảng trắng và dấu _ được tự động loại bỏ); `mode`: "input"\|"drag" = "input" — Chế độ tự điền (input) hoặc kéo-thả thẻ (drag) |
| `counter-simulator` | `bits`: 2\|3\|4 = 3 — Số bit của bộ đếm (tự suy ra từ modulus nếu bỏ qua); `modulus`: integer — Hệ số đếm Mod-N; `direction`: "up"\|"down" = "up" — Chiều đếm (tự suy ra down nếu start > end); `start`: integer — Giá trị bắt đầu chu trình; `end`: integer — Giá trị kết thúc chu trình; `initial`: integer — Giá trị khởi tạo ban đầu; `title`: string — Tiêu đề hiển thị tùy chỉnh; `speedMs`: number = 650 — Chu kỳ tự chạy (ms) |
| `ff-simulator` | `type`: "RS-NOR"\|"RS-NAND"\|"D"\|"JK"\|"T" = "JK" — Loại Flip-Flop; `initialQ`: 0\|1 = 0 — Trạng thái ban đầu Q (0 hoặc 1); `title`: string — Tiêu đề hiển thị tùy chỉnh |
| `gate-conversion` | `from`: "NAND"\|"NOR" = "NAND" — Cổng vạn năng dùng để xây dựng NOT, AND, OR |
| `gate-simulator` | `gate`: "NOT"\|"AND"\|"NAND"\|"OR"\|"NOR"\|"XOR"\|"XNOR" = "AND" — Loại cổng logic; `inputs`: integer — Số ngõ vào (1 với NOT; 2–4 với cổng khác) |
| `ic-pinout` | `ic`: "7400"\|"7402"\|"7404"\|"7408"\|"7432"\|"7486" = "7400" — Mã IC số họ 74xx cần hiển thị sơ đồ chân |
| `kmap` | `vars`: 2\|3\|4 = 4 — Số biến (2, 3 hoặc 4); `mode`: "sop"\|"pos" = "sop" — Chế độ rút gọn SOP (tuyển) hoặc POS (hội); `minterms`: array\|string — Danh sách chỉ số minterm (giá trị 1); `maxterms`: array\|string — Danh sách chỉ số maxterm (giá trị 0); `dontCares`: array\|string — Danh sách chỉ số tùy định don't-care (ô x); `varNames`: array — Tên các biến hiển thị (mặc định A, B, C, D); `indexing`: "gray"\|"binary" = "gray" — Thứ tự chỉ số hàng/cột: gray (00,01,11,10) hoặc binary (00,01,10,11); `autoSolve`: boolean = false — Tự động giải ngay cả khi chưa truyền minterms/maxterms; `expected`: string — Biểu thức Boolean kỳ vọng để công cụ kiểm định đối chiếu |
| `number-converter` | `max`: integer = 255 — Giá trị thập phân tối đa cho phép nhập; `initial`: integer = 0 — Giá trị thập phân khởi tạo ban đầu |
| `td-exercise` | `gate`: "NOT"\|"AND"\|"NAND"\|"OR"\|"NOR"\|"XOR"\|"XNOR" = "AND" — Loại cổng logic cần vẽ dạng sóng ngõ ra |
| `timing-diagram` | `gate`: "NOT"\|"AND"\|"NAND"\|"OR"\|"NOR"\|"XOR"\|"XNOR" = "AND" — Loại cổng logic; `speedMs`: number = 900 — Thời gian mỗi bước (ms); `patternA`: array — Chuỗi bit ngõ vào A; `patternB`: array — Chuỗi bit ngõ vào B (bỏ qua với cổng NOT) |
| `truth-table` | `gate`: "NOT"\|"AND"\|"NAND"\|"OR"\|"NOR"\|"XOR"\|"XNOR" = "AND" — Loại cổng logic; `inputs`: integer — Số ngõ vào (1 với NOT; 2–4 với cổng khác); `hidden`: boolean = true — Ẩn bảng ban đầu sau nút bật/tắt (đặt false để hiện sẵn) |
| `tt-exercise` | `gate`: "NOT"\|"AND"\|"NAND"\|"OR"\|"NOR"\|"XOR"\|"XNOR" = "AND" — Loại cổng logic cần điền bảng chân trị |

## Ví dụ cấu hình JSON (`data-config`)

### Nhóm `core`

- **`quiz`** — `<div data-widget="quiz" data-config='{"type":"mcq","question":"Cổng NAND cho ngõ ra Y = 0 khi nào?","options":["A = 0, B = 0","A = 0, B = 1","A = 1, B = 0","A = 1, B = 1"],"correct":3,"explanation":"NAND là đảo của AND nên chỉ bằng 0 khi mọi đầu vào bằng 1."}'></div>`
- **`random-picker`** — `<div data-widget="random-picker" data-config='{"max":23}'></div>`

### Nhóm `universal`

- **`branching-scenario`** — `<div data-widget="branching-scenario" data-config='{"title":"Xử lý sự cố máy chủ web","start":"s1","nodes":{"s1":{"badge":"Triệu chứng","text":"API trả về lỗi 502 Bad Gateway sau khi triển khai bản mới.","choices":[{"label":"Kiểm tra log container & healthcheck","next":"s2_ok","feedback":"Phát hiện cổng lắng nghe bị sai cấu hình."},{"label":"Khởi động lại toàn bộ database","next":"s2_risk","feedback":"Gây gián đoạn thêm cho các dịch vụ khác."}]},"s2_ok":{"badge":"Kết thúc","text":"Sửa cổng healthcheck và khôi phục 100% lưu lượng.","outcome":"optimal"},"s2_risk":{"badge":"Kết thúc","text":"Downtime kéo dài vì khởi động lại nhầm thành phần.","outcome":"risk"}}}'></div>`
- **`diagram-hotspot`** — `<div data-widget="diagram-hotspot" data-config='{"mode":"explore","title":"Cấu trúc tế bào","hotspots":[{"id":"nucleus","x":50,"y":48,"label":"Nhân tế bào","detail":"Chứa vật chất di truyền DNA."},{"id":"mito","x":72,"y":65,"label":"Ti thể","detail":"Nhà máy tạo năng lượng ATP."}]}'></div>`
- **`match-order`** — `<div data-widget="match-order" data-config='{"mode":"match","title":"Ghép đại lượng với đơn vị SI","pairs":[{"left":"Lực","right":"Newton (N)"},{"left":"Công suất","right":"Watt (W)"},{"left":"Điện trở","right":"Ohm (Ω)"}],"explanation":"1 N = 1 kg·m/s², 1 W = 1 J/s, 1 Ω = 1 V/A."}'></div>`
- **`parametric-plot`** — `<div data-widget="parametric-plot" data-config='{"title":"Sóng điều hoà y = A·sin(ωx)","xRange":[0,6.28],"yRange":[-3,3],"xLabel":"x (rad)","yLabel":"y","params":[{"name":"A","label":"Biên độ A","min":0.5,"max":2.5,"step":0.1,"value":1.5},{"name":"w","label":"Tần số ω","min":1,"max":4,"step":0.5,"value":2}],"curves":[{"expr":"A*sin(w*x)","label":"A·sin(ωx)","color":"accent"}],"readout":[{"label":"Đỉnh","expr":"A","decimals":2}]}'></div>`

### Nhóm `dtso`

- **`boolean-demo`** — `<div data-widget="boolean-demo" data-config='{"law":"all"}'></div>`
- **`boolean-steps`** — `<div data-widget="boolean-steps" data-config='{"example":1}'></div>`
- **`circuit-builder`** — `<div data-widget="circuit-builder" data-config='{"expr":"!(A*B)","inputs":["A","B"]}'></div>`
- **`code-converter`** — `<div data-widget="code-converter" data-config='{"max":99,"initial":25}'></div>`
- **`combined-circuit`** — `<div data-widget="combined-circuit" data-config='{}'></div>`
- **`conversion-exercise`** — `<div data-widget="conversion-exercise" data-config='{"type":"bin2hex","value":"101111001010","mode":"drag"}'></div>`
- **`counter-simulator`** — `<div data-widget="counter-simulator" data-config='{"bits":3,"direction":"up","modulus":8}'></div>`
- **`ff-simulator`** — `<div data-widget="ff-simulator" data-config='{"type":"JK"}'></div>`
- **`gate-conversion`** — `<div data-widget="gate-conversion" data-config='{"from":"NAND"}'></div>`
- **`gate-simulator`** — `<div data-widget="gate-simulator" data-config='{"gate":"NAND","inputs":2}'></div>`
- **`ic-pinout`** — `<div data-widget="ic-pinout" data-config='{"ic":"7400"}'></div>`
- **`kmap`** — `<div data-widget="kmap" data-config='{"vars":3,"mode":"pos","maxterms":[3,6],"dontCares":[1]}'></div>`
- **`number-converter`** — `<div data-widget="number-converter" data-config='{"max":255,"initial":42}'></div>`
- **`td-exercise`** — `<div data-widget="td-exercise" data-config='{"gate":"OR"}'></div>`
- **`timing-diagram`** — `<div data-widget="timing-diagram" data-config='{"gate":"AND","speedMs":900}'></div>`
- **`truth-table`** — `<div data-widget="truth-table" data-config='{"gate":"NAND","inputs":2}'></div>`
- **`tt-exercise`** — `<div data-widget="tt-exercise" data-config='{"gate":"NAND"}'></div>`
