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
