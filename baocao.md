# Báo cáo phân tích bộ biểu đồ Web Analytics (Chương 13)

*Dec 10, 2026 · @hung*

Bộ biểu đồ cho thấy một dashboard tối ưu cần ít chỉ số, đúng loại biểu đồ, màu tiết chế và bố cục gọn. Báo cáo phân tích cách thiết kế của các biểu đồ trong Chương 13 “Phân tích web”.

---

## 1. Đặt vấn đề và bối cảnh

- **Mục tiêu:** giúp theo dõi nhanh hoạt động của blog hoặc trang web, và minh họa rằng thiết kế đơn giản vẫn so sánh được dễ dàng, chính xác.
- **Đối tượng:** chủ blog hoặc trang web, xem theo tháng, quý hoặc khi cần.
- **Câu hỏi chính của dashboard:** *"Website/blog của tôi đang hoạt động thế nào trong giai đoạn 1/8/2015 – 15/7/2016?"*

Dashboard gồm các câu hỏi nhỏ, mỗi câu do một thành phần trả lời:

| Câu hỏi | Thành phần trả lời |
| :--- | :--- |
| Quy mô truy cập lớn đến đâu? | Ba số lớn: lượt xem trang, người dùng, số bài blog |
| Lưu lượng đang tăng hay giảm? | Biểu đồ cột theo ngày và đường xu hướng |
| Người ta truy cập vào ngày nào trong tuần? | Biểu đồ cột theo thứ |
| Nội dung nào được quan tâm nhất? | Thanh ngang xếp hạng chủ đề |
| Khách truy cập đến từ đâu? | Bản đồ điểm |

Dashboard trả lời tốt câu hỏi **"chuyện gì đang xảy ra"**. Nó chưa trả lời được:
- **Như vậy là tốt hay chưa?** Không có mục tiêu hay kỳ trước để so sánh.
- **Vì sao lại thế?** Các đỉnh đột biến không có chú thích, cũng không có nguồn truy cập.
- **Nên làm gì tiếp?** Bạn chỉ có thể tự suy ra một phần, ví dụ chủ đề nào đang được quan tâm.

| Quyết định thiết kế | Tác dụng |
| :--- | :--- |
| Chỉ vài chỉ số chính | Người xem tập trung, không quá tải |
| Mã hóa bằng độ dài cột | So sánh nhanh và chính xác (thuộc tính tiền chú ý) |
| Một màu nhấn trên nền xám | Làm nổi dữ liệu, màu không gây hiểu nhầm |
| Ít nhãn, dùng tooltip | Giao diện sạch, chi tiết xem khi cần |

> **Phạm vi và dữ liệu:** Nhóm không có dữ liệu gốc của dashboard; báo cáo chỉ nhận xét và chỉnh sửa thiết kế. Các số lấy từ sách gồm: tổng 174,828 lượt xem, 81,938 người dùng, 32 bài, Thứ Năm 31,996, 11 chủ đề, 20 quốc gia và các thành phố có ghi số trong treemap. Các số còn lại trong bản cải tiến (lượt xem theo ngày và theo tuần, các thứ khác, số liệu cùng kỳ năm trước, các điểm trên bản đồ, nhãn ở các đỉnh) là số minh họa để thể hiện thiết kế.

---

## 2. Phân tích chi tiết từng biểu đồ

> Mã trong ngoặc vuông nối mỗi hạn chế với cách khắc phục và được ghi lại ở các mục “Bản cải tiến”.

### Dashboard tổng

![Dashboard tổng](img/image9.png)

- **Thông điệp:** toàn cảnh trang web trên một màn hình.
- **Ưu điểm:** phân cấp rõ (tiêu đề, số lớn, biểu đồ); màu thống nhất.
- **Hạn chế:**
  - `[D1]` Các số lớn đứng một mình, không có mốc so sánh.
- **Cách khắc phục:**
  - `[D1]` So mỗi số lớn với **cùng kỳ năm trước**, có mũi tên ▲ (tăng) hoặc ▼ (giảm). Ví dụ đang xem 1/8/2015 – 15/7/2016 thì so với 1/8/2014 – 15/7/2015. Khi đổi kỳ xem bằng thanh trượt, số lớn và kỳ đối chiếu tự đổi theo. Chỉ hiển thị % thay đổi, không ghi số liệu cụ thể của cùng kỳ để giữ thẻ gọn. So cùng kỳ năm trước giúp loại bỏ yếu tố mùa vụ (ví dụ kỳ nghỉ lễ cuối năm).

![Bản cải tiến D1: số lớn so với cùng kỳ năm trước](img/p3_kpi.png)

### Hình 13.1: Cột theo ngày, đường xu hướng và cột theo thứ

![Hình 13.1](img/image4.png)
- **Thông điệp:** xu hướng dài hạn đi lên và nhịp lặp theo tuần.
- **Ưu điểm:** hai góc nhìn thời gian đặt cạnh nhau; đường xu hướng dẫn mắt qua dữ liệu nhiễu.
- **Hạn chế:**
  - `[1a]` Cột quá dày, tạo cảm giác rối.
  - `[1b]` Chỉ có một mốc 1K nên khó đọc giá trị của từng thời điểm.
  - `[1c]` Đỉnh đột biến không được chú thích.
- **Cách khắc phục:**
  - `[1a]` Chỉ giữ đường xu hướng và biểu đồ đường theo tuần, bỏ chế độ xem theo ngày; thêm thanh trượt chọn kỳ xem. *Đánh đổi:* gộp theo tuần làm mờ những đỉnh chỉ kéo dài một ngày; nhóm chấp nhận vì mục đích của biểu đồ là thể hiện xu hướng.
  - `[1b]` Bỏ trục tung. Mỗi tuần là một chấm đỏ, di chuột vào để xem số lượt (cùng cách với biểu đồ theo thứ); ghi nhãn cố định cho tuần cao nhất và thấp nhất để vẫn đọc được khi in.
  - `[1c]` Chú thích ngắn ngay tại các đỉnh lớn, nếu biết nguyên nhân.
- **Bản cải tiến (`[D1]`, `[1a–1c]`, `[2a–2b]`, `[6a–6b]`):**

![Bản cải tiến: số lớn so với cùng kỳ, cột theo thứ và biểu đồ đường theo tuần có thanh trượt](img/p3_thoi_gian_thu.png)

### Hình 13.2: Tooltip

![Hình 13.2](img/image3.png)
- **Thông điệp:** chi tiết xuất hiện theo yêu cầu.
- **Ưu điểm:** giảm nhãn cố định; ô đang chọn được viền sáng.
- **Hạn chế:**
  - `[2a]` Hộp tooltip che các cột bên cạnh.
  - `[2b]` Bản in không xem được chi tiết.
- **Cách khắc phục:**
  - `[2a]` Đặt tooltip trong một dải phía trên tất cả các cột, căn theo cột đang chọn, để không che cột nào.
  - `[2b]` Ghi nhãn cố định cho ngày cao nhất và thấp nhất.

### Hình 13.3: Thanh ngang xếp hạng chủ đề

![Hình 13.3](img/image1.png)
- **Thông điệp:** một vài chủ đề dẫn đầu vượt trội.
- **Ưu điểm:** lựa chọn rất phù hợp: xếp giảm dần, tên dài vẫn đọc ngang, có nhãn giá trị.
- **Hạn chế:**
  - `[3a]` Không cho thấy tỷ trọng trên tổng thể.
  - `[3b]` Mọi thanh cùng độ nổi, không dẫn mắt vào ý chính.
- **Cách khắc phục:**
  - `[3a]` Thêm phần trăm và một thanh “Còn lại”.
  - `[3b]` Tô đậm các chủ đề dẫn đầu, để xám phần còn lại.
- **Bản cải tiến (`[3a, 3b]` — Top 3 nổi bật, `%`, thanh “Còn lại”, lọc Top 5 / Top 10 / Tất cả):**

![Bản cải tiến: Xếp hạng chủ đề và bản đồ bong bóng](img/p3_chude_bando.png)

### Hình 13.4: Bản đồ điểm

![Hình 13.4](img/image6.png)
- **Thông điệp:** khách truy cập phân bố ở đâu.
- **Ưu điểm:** nền bản đồ tối giản làm nổi điểm dữ liệu; có phóng to, di chuyển, tìm kiếm.
- **Hạn chế:**
  - `[4a]` Điểm chồng lấp, không thể hiện mức độ nhiều ít.
  - `[4b]` Đường biên mờ, không nhãn địa danh, khó định vị.
  - `[4c]` Khung phóng to bỏ mất một phần thế giới.
- **Cách khắc phục:**
  - `[4a]` Dùng bong bóng theo lượt xem hoặc bản đồ mật độ.
  - `[4b]` Tăng nhẹ tương phản đường biên, gắn nhãn vài điểm dẫn đầu.
  - `[4c]` Mặc định hiển thị toàn thế giới, kèm nút phóng theo khu vực.
- **Bản cải tiến (`[4a–4c]`):** Xem nửa phải hình trên — bản đồ bong bóng / mật độ hiển thị toàn cầu mặc định, gắn nhãn thành phố dẫn đầu và nút phóng khu vực.

### Hình 13.5: Phiên bản không màu

![Hình 13.5](img/image2.png)
- **Thông điệp:** thiết kế vẫn đứng vững khi bỏ màu.
- **Ưu điểm:** in đen trắng tốt, không phụ thuộc khả năng phân biệt màu.
- **Hạn chế:**
  - `[5a]` Đường xu hướng chìm vào các cột xám.
- **Cách khắc phục:**
  - `[5a]` Vẽ cột xám nhạt, đường xu hướng đen đậm.
- **Bản cải tiến (`[5a]` — Nền xám nhạt, đường xu hướng đen đậm):**

![Bản cải tiến: Phiên bản không màu](img/p3_khong_mau.png)

### Hình 13.6: Cột theo ngày trong tuần

![Hình 13.6](img/image5.png)
- **Thông điệp:** ngày làm việc cao hơn hẳn cuối tuần.
- **Ưu điểm:** nhỏ gọn, thứ tự ngày tự nhiên, đọc được trong vài giây.
- **Hạn chế:**
  - `[6a]` Không trục, không nhãn, khó biết chênh lệch bao nhiêu.
  - `[6b]` Cột chỉ có viền mảnh, trọng lượng thị giác yếu.
- **Cách khắc phục:**
  - `[6a]` Ghi nhãn giá trị cho ngày cao nhất và thấp nhất.
  - `[6b]` Tô đặc cột bằng một màu vàng duy nhất. Không tách màu ngày làm việc và cuối tuần vì độ cao cột đã cho thấy khác biệt, không cần dùng màu để mã hóa thêm.

### Hình 13.7: Thanh ngang theo quốc gia

![Hình 13.7](img/image8.png)
- **Thông điệp:** một quốc gia chiếm ưu thế rõ rệt.
- **Ưu điểm:** xếp hạng rõ; kết hợp số tuyệt đối và phần trăm.
- **Hạn chế:**
  - `[7a]` Danh sách dài, phần đuôi gần như không phân biệt được.
  - `[7b]` Thiếu tiêu đề nêu đại lượng đang đo.
- **Cách khắc phục:**
  - `[7a]` Hiện top 10, gộp phần còn lại và cho phép mở rộng.
  - `[7b]` Đặt tiêu đề đầy đủ, ví dụ “Lượt xem trang theo quốc gia”.
- **Bản cải tiến (`[7a, 7b]` — Top 10 quốc gia kèm nút mở rộng 21 nước, tiêu đề rõ đại lượng):**

![Bản cải tiến: Quốc gia Top 10 và Thành phố Top 10](img/p3_quocgia_thanhpho.png)

### Hình 13.8: Treemap thành phố

![Hình 13.8](img/image10.png)
- **Thông điệp:** cấu trúc thành phố trong từng quốc gia.
- **Ưu điểm:** chứa được rất nhiều mục, thể hiện quan hệ phân cấp.
- **Hạn chế:**
  - `[8a]` Quá nhiều ô nhỏ; so sánh diện tích kém chính xác hơn độ dài.
  - `[8b]` Không nhãn quốc gia, tên thành phố bị cắt.
  - `[8c]` Sắc độ màu không có chú giải.
- **Cách khắc phục:**
  - `[8a]` Thay bằng thanh ngang top thành phố; giữ treemap để khám phá.
  - `[8b]` Ghi tên quốc gia trên mỗi khối, gộp ô nhỏ thành “Khác”.
  - `[8c]` Dùng một màu, hoặc thêm chú giải nếu màu mã hóa dữ liệu.
- **Bản cải tiến (`[8a–8c]`):** Xem nửa phải hình trên — dùng thanh ngang Top 10 thành phố làm mặc định để so sánh độ dài chính xác, giữ **Treemap** ở tab phụ để khám phá.

---

## 3. Tổng quan trước và sau khi sửa

### Trước khi sửa (Bản gốc)

![Dashboard gốc](img/image9.png)

### Sau khi sửa (Bản cải tiến của Nhóm — [dashboard_phan_tich_web.html](dashboard_phan_tich_web.html))

![Dashboard sau khi sửa](img/p3_tong_quan.png)

---

## 4. Kết luận: Nguyên tắc thiết kế tối ưu rút ra

1. Bắt đầu từ câu hỏi của người xem, chỉ giữ chỉ số trả lời câu hỏi đó.
2. Chọn biểu đồ theo mục đích: xu hướng theo thời gian, xếp hạng bằng thanh ngang, vị trí bằng bản đồ.
3. Ưu tiên độ dài và vị trí hơn diện tích và sắc độ.
4. Dùng màu để nhấn điều cần chú ý.
5. Bỏ chi tiết thừa nhưng giữ đủ mốc để đọc đúng.
6. Dùng tương tác để bổ sung, không giấu thông tin thiết yếu.
