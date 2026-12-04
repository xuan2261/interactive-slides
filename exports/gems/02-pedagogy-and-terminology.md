# Sư phạm HVHQ & Chuẩn thuật ngữ Điện tử số (v5)

> Tự động đóng gói từ nguồn chuẩn Interactive Slides v5 (`scripts/export_bundles.mjs`). Không chỉnh sửa tay.
---

# Chuẩn Sư phạm Giảng đường (Học viện Hải quân — HVHQ)

Tài liệu này mã hóa các yêu cầu thực tế của giảng viên trong quá trình giảng dạy trên giảng đường (tổng hợp từ phản hồi lớp học) cùng lý do sư phạm cho từng quy tắc.

## 1. Trình tự cấu trúc bài giảng

Một bài giảng tương tác chuẩn theo tiến trình lên lớp gồm 8 chặng rõ ràng:

1. **Slide Tiêu đề (Bìa):** ghi rõ đơn vị (*Học viện Hải quân — Khoa Kỹ thuật Cơ sở — Bộ môn Kỹ thuật Xung số - Vi xử lý*), tên học phần/bài và hướng dẫn phím tắt cơ bản.
2. **Slide Quay số chọn học viên:** đặt ngay sau bìa để gọi học viên kiểm tra bài cũ công bằng; dùng `random-picker` với sĩ số mặc định `23` (cho phép sửa nhanh ngay trên slide) và lưu tập số đã chọn để không lặp lại học viên trong cùng buổi học.
3. **Kiểm tra bài cũ (KTBC):**
   - Mỗi câu hỏi đặt trên đúng **1 slide riêng** để câu hỏi, phương án và hình vẽ đủ lớn cho học viên ngồi cuối giảng đường đọc rõ.
   - Câu hỏi có sơ đồ mạch dùng đúng ảnh trích xuất từ giáo án gốc (ví dụ hình mạch hạn biên), kết hợp thêm các câu hỏi lý thuyết không cần hình.
   - Dạng trắc nghiệm tương tác bấm trực tiếp biết đúng/sai ngay, hiển thị giải thích ngắn và có nút **Làm lại** khi chọn sai.
4. **Mục đích – Yêu cầu (CĐR1–CĐR4):** trình bày rõ chuẩn đầu ra về kiến thức, kỹ năng và thái độ; áp dụng lớp `.justify-list` căn đều hai biên kèm khoảng cách dòng thoáng (`line-height: 1.55`) giúp đoạn văn dài cân đối trên màn chiếu.
5. **Nội dung & Thời gian / Nội dung chi tiết:** các mục nhỏ ngăn cách bởi dấu chấm phẩy `;` trong giáo án gốc được tách thành từng dòng riêng biệt thay vì viết dồn một đoạn, tránh rối mắt và khoảng cách hàng bất thường.
6. **Nội dung chính (Lý thuyết + Mô phỏng):**
   - Hiển thị từng ý bằng `fragment fade-up` để giảng viên dẫn dắt nhịp giảng thay vì phơi bày toàn bộ văn bản cùng lúc.
   - Bỏ các bảng chuyển đổi tĩnh thừa khi slide kế cận đã có widget tương tác thực hiện cùng chức năng.
   - Với chuyên đề Mã số, tách rõ các slide: *Mã BCD*, *Mã Gray*, *Chuyển đổi Binary ↔ Gray* (có ví dụ minh họa từng bước) và mở rộng dải nhập của bảng mã số (tối đa ít nhất 99 kèm 2 LED 7 đoạn).
7. **Bài tập vận dụng & Quiz củng cố:**
   - **Mỗi slide chứa tối đa 1 bài tập** (đặt 2 bài trên cùng slide làm bài thứ hai bị tụt xuống mép dưới khi chiếu hoặc phóng cỡ chữ).
   - Với bài tập chuyển đổi hệ đếm và mã Gray, ưu tiên bổ sung **dạng kéo-thả có sẵn chip đáp án** để học viên thao tác nhanh trên bảng/máy chiếu, đồng thời **giữ nguyên dạng điền trực tiếp** để rèn kỹ năng tự tính toán.
   - Với bài tập hoàn thành bảng trạng thái sau phần các cổng cơ bản, tập trung vào 2 cổng đại diện có tính phân loại cao (NAND và XOR).
   - Xen kẽ **tối thiểu 3 câu Quiz củng cố** theo thang Bloom (Nhớ/Hiểu → Vận dụng → Phân tích), đều có phản hồi tức thì, giải thích và nút Làm lại.
8. **Tổng kết & Hướng dẫn nghiên cứu:** câu hỏi ôn tập cuối bài, phân nhóm tự nghiên cứu cho tiết sau, danh mục giáo trình và phần mềm thực hành (Proteus, CircuitJS).

## 2. Quy chuẩn mô phỏng mạch số & cổng logic

| Hạng mục | Quy tắc triển khai | Lý do sư phạm trên giảng đường |
|---|---|---|
| Ký hiệu cổng logic | Vẽ kích thước lớn, dây nối kín khít vào đầu vào/ra; **không ghi chữ** `NOT`, `AND`, `NAND` bên trong thân cổng | Buộc học viên ghi nhớ hình dạng chuẩn của cổng thay vì đọc chữ, đồng thời tránh đứt nét trên máy chiếu |
| Bảng trạng thái cổng | **Ẩn mặc định**, kèm nút bấm **Hiện/Ẩn bảng trạng thái** | Giảng viên gọi học viên bấm chuyển từng tổ hợp đầu vào và tự lập bảng trên lớp trước khi đối chiếu đáp án |
| Giản đồ xung cổng | Khởi tạo ở trạng thái **Đặt lại (trống)**; khi bấm phát, vẽ chậm từng mức logic và từng mốc thời gian | Giúp cả lớp theo dõi kịp quan hệ thời gian giữa xung vào và xung ra thay vì chạy quá nhanh khó quan sát |
| Chuyển đổi từ NAND/NOR | Có hình sơ đồ đấu nối cụ thể từng cổng tạo NOT, AND, OR | Trực quan hóa ứng dụng định luật De Morgan trong lắp ráp thực tế bằng một loại IC duy nhất |
| Mạch phức hợp | Hiển thị rõ hình dạng các cổng kết nối nhau kèm tương tác đầu vào | Học viên thấy được luồng tín hiệu đi qua từng tầng cổng thay vì chỉ nhìn biểu thức đại số |
| Xác thực kiến thức | Chạy `scripts/check_logic.mjs` kiểm tra toàn bộ biểu thức, bảng chân lý, bìa Karnaugh và đáp án quiz | Loại bỏ sai lệch toán học hoặc đáp án nhầm trước khi lên lớp |

## 3. Cỡ chữ, bố cục & công cụ hỗ trợ giảng viên

- **Khung hiển thị rộng 16:9 (`1280×720`) và thanh công cụ:** cung cấp nút đổi giao diện **Sáng/Tối**, **Toàn màn hình** và nút **A+ / A−** chỉnh cỡ chữ trong dải **20px – 56px** phù hợp từ màn hình nhỏ tới hội trường lớn.
- **Xử lý tràn nội dung khi tăng cỡ chữ:** cho phép cuộn dọc mượt trong slide kèm vệt mờ nhẹ ở đáy (`.slide-overflow`), tránh tràn ngang và không hiển thị dòng chữ chỉ báo `"▼ cuộn xuống"` che lấp nội dung.
- **Nhận diện học viện:** logo HVHQ đặt cố định góc trên bên trái (`.hvhq-logo`, cao 52px), kích thước gọn gàng không che tiêu đề `<h2>`.
- **Khoảng cách dòng có dấu phủ định Boolean:** mọi dòng chứa `<span class="over">` giữ khoảng cách dòng thoáng (`line-height: 1.35`–`1.45`) để gạch đảo không dính vào hàng chữ phía trên.
- **Tiện ích tương tác trực tiếp:**
  - Phím `M`: mở thanh Menu mục lục nhảy nhanh tới bất kỳ slide nào.
  - Phím `B` / `C`: bật Bảng đen (Chalkboard) hoặc Bút ghi chú trực tiếp trên slide khi chữa bài.
  - Phím `S`: mở Speaker View đọc `<aside class="notes">` (soạn đầy đủ cho mọi `<section>`).
  - Phím `R`: mở nhanh đáp án câu hỏi quiz đang chiếu.

---

# Chuẩn Thuật ngữ Tiếng Việt — Môn Điện tử số

Tài liệu chuẩn hóa thuật ngữ chuyên ngành Điện tử số (giáo trình Học viện Hải quân), khung chuẩn đầu ra CĐR1–CĐR4 và các điểm kiến thức dễ nhầm cần đối chiếu khi biên soạn bài giảng.

## 1. Bảng thuật ngữ chuẩn hóa

| Thuật ngữ tiếng Anh | Cách dùng chuẩn tiếng Việt | Lưu ý & cách gọi cần tránh |
|---|---|---|
| Logic gate | **Phần tử logic** / **cổng logic** | Thống nhất thuật ngữ trong cùng một chương; không dịch thành "cửa logic" |
| Number system | **Hệ đếm** (nhị phân, bát phân, thập phân, thập lục phân) | Dùng riêng cho hệ cơ số biểu diễn số |
| Counter | **Bộ đếm** (đồng bộ, không đồng bộ, modulo \(M\)) | Không gọi là *"hệ đếm"* vì gây nhầm với hệ cơ số |
| Karnaugh map | **Bìa Karnaugh** / **bảng Karnaugh** | Khoanh nhóm **\(2^k\) ô** kề nhau (\(k = 0,1,2,\dots\)); không viết \(2^n\) khi \(n\) là số biến của hàm |
| Latch | **Mạch chốt** / **chốt** (nhạy mức tín hiệu) | Phân biệt rõ với flip-flop nhạy sườn xung nhịp |
| Flip-Flop | **Flip-flop** (FF-RS, FF-D, FF-JK, FF-T) | Phần tử nhớ đồng bộ theo sườn xung nhịp CLK |
| Truth table | **Bảng trạng thái** / **bảng chân lý** | Mô tả quan hệ đầu vào → đầu ra của phần tử hoặc hàm logic |
| Excitation table | **Bảng kích thích** | Bảng xác định tín hiệu điều khiển cần đặt để chuyển từ \(Q_n\) sang \(Q_{n+1}\) |
| Canonical SOP | **Dạng tuyển chính tắc** (tổng các tích, minterm \(m_i\)) | Tổng logic (OR) của các tích chuẩn ứng với tổ hợp làm hàm bằng 1 |
| Canonical POS | **Dạng hội chính tắc** (tích các tổng, maxterm \(M_i\)) | Tích logic (AND) của các tổng chuẩn ứng với tổ hợp làm hàm bằng 0 |
| Don't-care condition | **Trạng thái tùy định** (ký hiệu `X` hoặc `d`) | Cho phép chọn `0` hoặc `1` sao cho vòng nhóm bìa Karnaugh lớn nhất |
| Active-low / Active-high | **Tích cực mức thấp** / **tích cực mức cao** | Chân tích cực mức thấp có dấu gạch đảo (ví dụ \(\overline{\text{CLR}}\), \(\overline{\text{LOAD}}\)) |
| Rising / Falling edge | **Sườn dương** (`↑`) / **sườn âm** (`↓`) | Chỉ thời điểm chuyển mức `0→1` hoặc `1→0` của xung nhịp CLK |
| Combinational / Sequential | **Mạch tổ hợp** / **mạch tuần tự** (hệ tuần tự) | Mạch tuần tự có phần tử nhớ, ngõ ra phụ thuộc cả trạng thái hiện tại |

## 2. Khung Chuẩn đầu ra học phần (CĐR1–CĐR4)

| Mã | Nhóm năng lực | Mô tả áp dụng vào slide Mục đích – Yêu cầu |
|---|---|---|
| **CĐR1** | Kiến thức cơ sở | Trình bày hệ đếm, mã số (BCD, XS3, Gray, LED 7 đoạn), định luật đại số logic, 7 phần tử logic cơ bản và các loại flip-flop |
| **CĐR2** | Phân tích & tối ưu | Biểu diễn và rút gọn hàm logic (đại số, bìa Karnaugh); phân tích nguyên lý hoạt động của mạch tổ hợp và mạch tuần tự |
| **CĐR3** | Thiết kế & thực hành | Thiết kế mạch tổ hợp, bộ đếm cơ bản; mô phỏng trên phần mềm (Proteus, CircuitJS) và khảo sát vi mạch họ 74xx trong phòng thực hành |
| **CĐR4** | Thái độ & kỹ năng làm việc | Chủ động học tập, thảo luận nhóm, giải bài tập và liên hệ khai thác thiết bị số thực tế |

## 3. Các lỗi kiến thức từng gặp cần đối chiếu kỹ

Kiểm tra các điểm dưới đây bằng mắt và bằng `scripts/check_logic.mjs` trước khi xuất bản:

1. **Phương trình đặc trưng Flip-Flop RS:**
   - Đúng: \(Q_{n+1} = S + \bar{R}Q_n\) với điều kiện ràng buộc \(S \cdot R = 0\).
   - Trạng thái \(S = 1, R = 1\) ở mạch chốt NOR là trạng thái cấm (không xác định khi nhả đồng thời về 0).
2. **Quan hệ chuyển đổi giữa FF-JK và FF-T:**
   - Lắp FF-T từ FF-JK: nối chung \(J = K = T \Rightarrow Q_{n+1} = T\bar{Q}_n + \bar{T}Q_n = T \oplus Q_n\).
   - Biểu diễn ngõ vào kích thích \(T\) theo \(J, K\): \(T = J\bar{Q} + KQ\) (khi \(Q=0\) cần đổi trạng thái nếu \(J=1\); khi \(Q=1\) cần đổi trạng thái nếu \(K=1\)).
3. **Chốt RS dùng cổng NAND (\(\bar{S}\text{-}\bar{R}\)):**
   - Hai ngõ vào **tích cực mức thấp**: \((\bar{S}=1, \bar{R}=1)\) giữ nguyên trạng thái; \((0,1)\) đặt \(Q=1\); \((1,0)\) xóa \(Q=0\); \((0,0)\) là trạng thái cấm — ngược với chốt RS cổng NOR tích cực mức cao.
4. **Thông số vi mạch bộ đếm `74LS191`:**
   - `74LS191` là bộ đếm nhị phân 4 bit đồng bộ tiến/lùi có chân nạp song song \(\overline{\text{LOAD}}\), cho phép đếm \(\overline{\text{CTEN}}\) và chọn chiều \(\text{D}/\overline{\text{U}}\); **không có chân Clear (xóa bất đồng bộ)** (khác với `74LS161` hoặc `74LS193`).
5. **Tra cứu họ IC số 74xx cơ bản:**
   - `7400`: 4 cổng NAND (2 ngõ vào); `7402`: **4 cổng NOR** (thứ tự chân ngõ ra đặt tại chân 1, ngõ vào tại chân 2–3, khác sơ đồ chân của `7400`/`7408`).
   - `7404`: 6 cổng NOT; `7408`: 4 cổng AND; `7432`: 4 cổng OR; `7486`: 4 cổng XOR.
6. **Quy tắc khoanh nhóm bìa Karnaugh:**
   - Số ô trong mỗi vòng nhóm là \(2^k \in \{1, 2, 4, 8, 16\}\) (không gọi là \(2^n\)).
   - Các cạnh đối diện (cột đầu–cột cuối, hàng đầu–hàng cuối) và 4 ô góc của bìa 4 biến liền kề nhau về mặt mã Gray nên được phép gộp thành một vòng nhóm hợp lệ.
