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
| Quy mô truy cập lớn đến đâu? | Tổng lượt xem, tổng Users và số trang đích được truy cập |
| Lưu lượng đang tăng hay giảm? | Biểu đồ cột theo ngày và đường xu hướng |
| Người ta truy cập vào ngày nào trong tuần? | Biểu đồ cột theo thứ |
| Nội dung nào được quan tâm nhất? | Thanh ngang xếp hạng chủ đề |
| Khách truy cập đến từ đâu? | Bản đồ điểm |

Dashboard gốc trả lời câu hỏi **"chuyện gì đang xảy ra"**. Ba giới hạn của bản gốc gồm:
- **Như vậy là tốt hay chưa?** Không có mục tiêu hay kỳ trước để so sánh.
- **Vì sao lại thế?** Các đỉnh đột biến không có chú thích, cũng không có nguồn truy cập.
- **Nên làm gì tiếp?** Bạn chỉ có thể tự suy ra một phần, ví dụ chủ đề nào đang được quan tâm.

| Quyết định thiết kế | Tác dụng |
| :--- | :--- |
| Chỉ vài chỉ số chính | Người xem tập trung, không quá tải |
| Mã hóa bằng độ dài cột | So sánh nhanh và chính xác (thuộc tính tiền chú ý) |
| Một màu nhấn trên nền xám | Làm nổi dữ liệu, màu không gây hiểu nhầm |
| Ít nhãn, dùng tooltip | Giao diện sạch, chi tiết xem khi cần |

### Nguồn dữ liệu và kiểm tra toàn kỳ

Nhóm đã thay dữ liệu minh họa bằng bảng `Extract.Extract` trong `federated.hyper`. Bảng có 10 thuộc tính và 350 ngày quan sát liên tục, từ 01/08/2015 đến 15/07/2016. Script Python sử dụng Tableau Hyper API để đọc dữ liệu, xuất CSV và tổng hợp theo ngày cho dashboard. Bản đồ và các bảng xếp hạng sử dụng cùng kỳ với các thẻ KPI.

| Chỉ tiêu | Trước xử lý | Sau xử lý |
| --- | ---: | ---: |
| Bản ghi | 71.892 | 71.892 |
| Dòng trùng hoàn toàn dôi ra | 0 | 0 |
| Tổng Pageviews | 174.828 | 174.828 |
| Tổng Users | 81.938 | 81.938 |
| Lượt xem vào thứ Năm | 31.996 | 31.996 |
| Trang đích có tên và có lượt xem | 565 | 565 |

CSV giữ đủ 10 cột và mọi dòng, kể cả 15 dòng thiếu trang đích có 0 Pageviews và tổng Users bằng 15. Có 287 dòng thiếu quốc gia (747 lượt) được gộp vào “Không xác định”. Có 2.492 dòng thiếu thành phố (5.510 lượt), được thống kê riêng dưới bảng thành phố. Mẫu số tỷ trọng địa lý vẫn bao gồm những lượt này. Bước kiểm tra xét giá trị hữu hạn, miền ±90°/±180° và cặp (0,0). Extract có 2.499 dòng thiếu tọa độ và không có cặp ngoài miền. [Thống kê trước và sau](data/audit.json).

Trong 7 dòng thiếu tọa độ còn đủ tên và quốc gia, có 6 dòng trùng đúng địa danh đã có một cặp tọa độ nhất quán trong workbook. Đối chiếu Schiphol với GeoNames và Cayuga với cơ sở địa danh Canada cho phép dùng lại điểm đã quan sát trong Hyper cho 4 lượt ở Schiphol và 10 lượt ở Cayuga. Dòng Villanova, United States có 2 lượt, thiếu bang và không có điểm cùng địa danh trong extract để đối chứng. Bản đồ sau xử lý có 169.316 lượt định vị được, còn 2.493 dòng với 5.512 lượt thiếu vị trí. [Schiphol](https://www.geonames.org/6296680/) · [Cayuga](https://geonames.nrcan.gc.ca/search-place-names/unique?id=FDKBT).

### Đối chiếu workbook Tableau

| Thành phần | Quy tắc trong workbook và cách thể hiện trên web |
| --- | --- |
| Pageviews Over Time | Tác giả dùng SUM(Pageviews) theo ngày và đường xu hướng tuyến tính. Phần 3 bổ sung tổng theo tuần từ thứ Hai đến Chủ nhật, tính đúng phần tuần nằm trong khoảng lọc. |
| Weekday | Tác giả nhóm SUM(Pageviews) theo thứ, dùng INDEX() từ 1 đến 7 để gắn tên Monday đến Sunday. Web xác định thứ từ ngày UTC và giữ cùng thứ tự. |
| Topic Areas | Bộ lọc của worksheet liệt kê 11 nhóm trên 172 nhóm có tên. Web đọc danh sách từ TWB và sắp theo SUM(Pageviews). Trong Tableau, chọn chủ đề kích hoạt hành động lọc lên dashboard, gồm biểu đồ thời gian và thứ. Trong các phần tương tác của nhóm, phần 2 mở danh sách khi chọn chủ đề, còn phần 3 lọc toàn dashboard và cung cấp nút mở danh sách. |
| Map | Worksheet giới hạn ngày từ 01/08/2015 đến 15/07/2016, ẩn City NULL và dùng địa lý do Tableau tạo. Web vẽ theo Latitude và Longitude sẵn có trong Hyper. |
| Thẻ số và biểu đồ địa lý mở rộng | Ba số trên workbook là văn bản định dạng sẵn. Web tính tổng Pageviews, tổng Users và số trang đích phân biệt có lượt xem. Hai biểu đồ quốc gia, thành phố trong phần bình luận của Steve được tính lại từ toàn bộ bản ghi thuộc kỳ. |

Trong toàn kỳ, Sankey có 32.977 lượt trong bảng chủ đề, Hoa Kỳ có 102.060 lượt trong bảng quốc gia. Số 32 bài blog trên hình gốc của sách mô tả chỉ tiêu xuất bản. Dữ liệu Hyper không có ngày đăng hoặc mã người dùng để đếm số người duy nhất. Các hình mang số 13.x trích từ sách. Ảnh trong mục 2 ghi lại thiết kế nhóm trước đợt hiệu chỉnh này. Mục 3 đặt ảnh đó cạnh kết quả hiện tại.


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
  - `[D1]` Khi đổi kỳ, cả ba thẻ tính lại và so với khoảng liền trước dài bằng kỳ chọn. Mũi tên và phần trăm xuất hiện khi hai kỳ đủ ngày và mẫu số dương. Kỳ bằng nhau hiển thị = 0%. Dòng chú thích nêu ngày đầu và cuối kỳ so sánh kể cả khi dữ liệu thiếu.

![Bản cải tiến D1: KPI tính từ Hyper](img/p3_kpi.png)

### Hình 13.1: Cột theo ngày, đường xu hướng và cột theo thứ

![Hình 13.1](img/image4.png)
- **Thông điệp:** xu hướng dài hạn đi lên và nhịp lặp theo tuần.
- **Ưu điểm:** hai góc nhìn thời gian đặt cạnh nhau; đường xu hướng dẫn mắt qua dữ liệu nhiễu.
- **Hạn chế:**
  - `[1a]` Cột quá dày, tạo cảm giác rối.
  - `[1b]` Chỉ có một mốc 1K nên khó đọc giá trị của từng thời điểm.
  - `[1c]` Đỉnh đột biến không được chú thích.
- **Cách khắc phục:**
  - `[1a]` Hiển thị tổng theo tuần. Thanh trượt điều chỉnh khoảng phân tích trong phần 3.
  - `[1b]` Thêm mốc trục Y và lưới ngang mờ. Mỗi tuần là một chấm đỏ, di chuột vào để xem số lượt (cùng cách với biểu đồ theo thứ); ghi nhãn cố định cho tuần cao nhất và thấp nhất để vẫn đọc được khi in.
  - `[1c]` Đánh dấu tối đa ba cực đại lân cận cao nhất vượt Q3 + 1,5 × (Q3 − Q1). Tứ phân vị nội suy theo thứ hạng của chuỗi đang xem, cần ít nhất bốn điểm so sánh được. Khi xem tuần, chỉ xét tuần đủ bảy ngày để tìm đỉnh; đường xu hướng dùng các tuần đủ bảy ngày quan sát. Bên dưới biểu đồ ghi ngày, lượt và chủ đề dẫn đầu trong 11 nhóm của workbook ngay tại đỉnh. Dữ liệu mô tả mức đóng góp, chưa xác định được nguyên nhân.
- **Bản cải tiến (`[D1]`, `[1a–1c]`, `[2a–2b]`, `[6a–6b]`):**

![Bản cải tiến: KPI, cột theo thứ và biểu đồ đường theo tuần có thanh trượt](img/p3_thoi_gian_thu.png)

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
- **Bản cải tiến (`[7a, 7b]` — Top 10 quốc gia kèm nút mở rộng toàn bộ danh sách trong kỳ, tiêu đề rõ đại lượng):**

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

Ảnh tham chiếu trước đợt hiệu chỉnh dữ liệu và ảnh chụp lại sau hiệu chỉnh có cùng bố cục. Hàng đầu bố trí KPI cạnh biểu đồ theo thứ và chuỗi thời gian, hàng hai gồm chủ đề và bản đồ, hàng cuối gồm quốc gia và thành phố. Các thay đổi thấy được là nút Trung bình/ngày, chú thích kỳ so sánh, đỉnh và tuần thiếu ngày, cùng độ lớn các điểm theo diện tích.

[Ảnh tham chiếu của nhóm](img/p3_tong_quan.png) · [Toàn cảnh sau hiệu chỉnh](img/p3_toan_ky.png)

![KPI quý I và chú thích đỉnh theo ngày sau hiệu chỉnh](img/p3_doi_chieu_q1.png)

### Lọc chéo từ biểu đồ đến trang đích

Trong quý I/2016, người xem có thể nhấn **United States**, **Sankey**, rồi cột **T5** để trả lời câu hỏi “Độc giả tại Hoa Kỳ xem những trang Sankey nào vào thứ Năm?”. Với cùng khoảng ngày, KPI, bảng thành phố, bản đồ và danh sách URL thu hẹp qua từng lựa chọn.

| Phạm vi trong quý I/2016 | Lượt xem | Tổng Users | Trang đích có lượt xem |
| --- | ---: | ---: | ---: |
| Mọi bản ghi | 46.018 | 22.216 | 153 |
| Hoa Kỳ và Sankey | 4.171 | 1.925 | 6 |
| Hoa Kỳ, Sankey và thứ Năm | 822 | 382 | 6 |

![Ba điều kiện lọc ở quý I, KPI và các URL Sankey tương ứng](img/p3_loc_cheo.png)

Trước đây, JSON tách số lượt theo vị trí và theo nội dung thành hai bảng tổng theo ngày. Hai bảng đó thiếu khóa để xác định trang nào được xem ở từng thành phố. JSON mới lưu mỗi tổ hợp ngày, vị trí và nội dung cùng hai số đo Pageviews và Users. Mảng chỉ số trỏ đến danh mục dùng chung giúp gói 71.892 bản ghi vào 1.196.922 byte. Trình duyệt tái sử dụng chuỗi đã lọc khi đổi khoảng ngày. Tổng Users cộng theo dòng. KPI trang đích đếm các URL gốc phân biệt có lượt xem dương.

Mỗi thẻ lọc ở đầu phần 3 đại diện cho một điều kiện. Bỏ thẻ **Thứ Năm** sẽ mở rộng phân tích ra các ngày khác trong tuần và giữ lựa chọn Hoa Kỳ, Sankey. Cặp tên thành phố và quốc gia phân biệt London ở Canada với London ở Anh. Quốc gia thiếu tên có mục “Không xác định”. Lượt thiếu tên thành phố hoặc tọa độ vẫn góp vào KPI khi thỏa các điều kiện đang chọn. Hai kỳ dùng cùng bộ lọc, và khi lọc theo thứ, thẻ KPI ghi số ngày tương ứng của từng kỳ để đọc phần trăm trong bối cảnh.

### Biểu đồ tuần, độ phủ bản đồ và chi tiết theo yêu cầu

![Dashboard quý I/2016 khi lọc Hoa Kỳ và Sankey](img/p3_weekly_quality.png)

Trong hình, tuần đầu quý có 3 ngày và tuần cuối có 4 ngày. Chấm rỗng và chú thích ghi rõ phạm vi của hai tổng này. Hồi quy chỉ chạy từ tuần đủ đầu tiên đến tuần đủ cuối cùng. Khi lọc theo thứ, mỗi tổng chỉ lấy lượt của thứ đã chọn, còn độ đầy đủ của tuần vẫn xét trên bảy ngày quan sát trong nguồn. Các mốc trục Y cho phép đọc mức lượt xem ngay trên biểu đồ.

Ở cùng phạm vi, New York có 236 lượt. Chú giải bên dưới bản đồ dùng ba mốc 15, 59 và 236 lượt. Bán kính theo pixel bằng 14 nhân căn bậc hai của tỷ số giữa lượt tại điểm và lượt tại điểm lớn nhất sau lọc. Phóng to chỉ thay đổi khoảng cách giữa các điểm. Nhãn được ưu tiên theo lượt, thử bốn vị trí và ẩn nếu thiếu chỗ. Có 61 lượt thiếu vị trí, tương ứng 1,5% trong 4.171 lượt đang chọn.

Mục **Chất lượng dữ liệu** đọc thống kê toàn kỳ từ nhật ký xử lý. Đối chiếu từng khóa ngày, vị trí, URL và chủ đề cùng hai số đo xác nhận JSON khớp toàn bộ 71.892 dòng CSV sau các hiệu chỉnh tọa độ đã ghi nhận. Có 169.316 lượt vẽ được trên bản đồ, đạt 96,85%. Nhóm thiếu tên thành phố vẫn xuất hiện trong thống kê địa lý. Trong danh mục vị trí sau đối chiếu có 351 cặp thành phố–quốc gia mang nhiều vị trí, được phân biệt bằng tọa độ trong phần 3.

Cả 565 URL có tên đều bắt đầu bằng dấu gạch chéo, đã ở dạng Unicode NFC và không có khoảng trắng ở hai đầu. Có 395 URL chứa tham số truy vấn, được giữ nguyên khi đếm trang đích. Tên quốc gia và thành phố không có biến thể chỉ khác hoa/thường trong CSV. Thời lượng phiên trung bình lớn nhất là 70.134 giây. Có 15 dòng Users vượt Pageviews. Các dòng này được giữ lại. Người xem mở **Xem trang đích** khi cần đối chiếu URL cụ thể. Danh sách cuộn riêng và cập nhật theo bộ lọc đang áp dụng.

### Đối chiếu bản đồ Bắc Mỹ trên dữ liệu toàn kỳ

![Lưới vuông trước cải tiến](img/p3_mat_do_vuong.png)

![Lưới lục giác cùng vùng nhìn và kỳ dữ liệu](img/p3_hexbin.png)

Ở cùng vùng Bắc Mỹ, lưới lục giác ghi nhận **105.432 lượt trong khung nhìn**. Lưới vuông cũ dùng cạnh cố định và đổi độ trong theo ô lớn nhất. Lưới mới thu nhỏ bán kính theo phạm vi địa lý khi phóng to, giúp tách các cụm ven biển. Sáu mức sáng có ngưỡng cố định để cùng một màu mang cùng một khoảng lượt qua các lần lọc. Đường biên được vẽ trên các ô để có thể theo dõi bờ biển qua cụm đông điểm.

Mỗi điểm quan sát trong khung nhìn được gán đúng một lần cho tâm lục giác gần nhất trên bản đồ chiếu. Ô có thể trải qua bờ biển hoặc biên giới. Tooltip liệt kê các thành phố thực sự đóng góp vào ô. Đơn vị là lượt xem/ô. Diện tích mặt đất của ô phụ thuộc vĩ độ và mức zoom, vì vậy không thể đọc màu thành lượt/km². Khi kéo xong hoặc đổi zoom, tổng được tính lại từ các điểm thuộc khung nhìn mới.

## 4. Kết luận: Nguyên tắc thiết kế tối ưu rút ra

1. Bắt đầu từ câu hỏi của người xem, chỉ giữ chỉ số trả lời câu hỏi đó.
2. Chọn biểu đồ theo mục đích: xu hướng theo thời gian, xếp hạng bằng thanh ngang, vị trí bằng bản đồ.
3. Ưu tiên độ dài và vị trí hơn diện tích và sắc độ.
4. Dùng màu để nhấn điều cần chú ý.
5. Bỏ chi tiết thừa nhưng giữ đủ mốc để đọc đúng.
6. Dùng tương tác để bổ sung, không giấu thông tin thiết yếu.

## 5. Kết quả kiểm thử

Phép đối chiếu cho lọc chéo đọc lại CSV độc lập và kiểm tra hai kỳ, số lượt theo ngày/tuần/thứ, nhóm chủ đề, từng URL, thành phố, tọa độ và lượt thiếu vị trí. Các lần nhấn trên bảng, treemap, bong bóng và biểu đồ thời gian kiểm tra cả trạng thái hiển thị lẫn số liệu. Kiểm thử đối chiếu hồi quy với các tuần đủ ngày, đo bán kính bong bóng và kiểm tra nhãn ở ba vùng nhìn. Các trường hợp giao diện bao gồm mở/đóng chi tiết, trạng thái rỗng, xóa từng thẻ, đặt lại, hai chế độ đối chiếu và bố cục màn hình rộng 390 px.

Chrome 159 và Edge 159 đều vượt qua bài kiểm thử giao diện so với CSV trên toàn kỳ, quý I/2016, 3 tháng cuối, 6 tháng cuối và từng ngày ở hai biên. Quý I/2016 có 46.018 lượt xem, tổng Users 22.216 và 153 trang đích. Kỳ 02/10–31/12/2015 lần lượt có 38.761, 16.668 và 124, nên ba mức tăng là 18,7%, 33,3% và 23,4%. Toàn kỳ hiển thị trạng thái thiếu kỳ trước.

Đã kiểm tra chuỗi ngày và tuần, số ngày trong tooltip, trung bình theo thứ, chủ đề tại đỉnh, Top N và phần còn lại, chi tiết trang đích, xếp hạng địa lý, treemap, tìm kiếm, thu phóng, diện tích bong bóng, mật độ và chế độ không màu. Phép chia trung bình dùng số ngày của từng thứ trong kỳ. Các thứ vắng mặt có nhãn “—”. [Bài kiểm thử](tests/check_dashboard.py) · [Hướng dẫn chạy lại](README.md).

## 6. Nguồn bổ sung và giới hạn

Trang tải chính thức của sách cung cấp workbook Chapter 13. Bài tổng kết năm 2016 của tác giả công bố các số tổng cấp năm. Trong những nguồn công khai đã kiểm tra, chưa tìm thấy chuỗi Pageviews, Users và Landing Page theo ngày của kỳ trước 01/08/2015 để ghép tương thích. [Workbook của sách](https://www.bigbookofdashboards.com/dashboards.html) · [Tổng kết năm của tác giả](https://www.dataplusscience.com/2016Review.html).

Website có danh mục bài viết. Khi chạy bộ thu thập, robots.txt trả HTTP 500 nên script dừng trước yêu cầu tải bài. Mẫu bàn giao đối chiếu từ trang tác giả đã được lập chỉ mục. Trong 565 URL đích có lượt xem, 23 URL gốc ghép với 10 bài sau khi chuẩn hóa đường dẫn, 40 URL thuộc các trang chức năng đã nhận diện, 502 URL chưa phân loại. URL có tham số có thể cùng chỉ một bài. Mẫu 10 bài được chọn từ các trang đích để kiểm tra nên tỷ lệ ghép 10/10 chỉ áp dụng cho mẫu này. Độ phủ trên toàn bộ URL đích là 23/565 (4,1%). [Danh mục của tác giả](https://www.dataplusscience.com/insights.html) · [Kết quả cho từng URL](data/blog_matches.json).

Trong 10 bài đã ghép, 7 có ngày phù hợp (70%). Với Sankey Polygon, dòng ngày đầu bài và ngày ghi “posted” trùng nhau; sáu bài khác chỉ có bằng chứng ngày ở tiêu đề trong mẫu đối chiếu. Hai bài Jitter và Map Control có ngày ở đầu bài khác ngày ghi “posted”. Bài More Custom Map Tips ghi 08/05/2016, trong khi extract đã ghi lượt vào 07/05/2016. Ba trường hợp này giữ cả bằng chứng và ngày xuất bản bỏ trống. KPI vẫn là số trang đích có lượt xem. Dữ liệu truy cập cũng không thể chứng minh đã liệt kê đủ các bài xuất bản nhưng chưa có lượt truy cập. [Bảng ngày và nguồn](data/blog_review.csv) · [Sankey Polygon](https://dataplusscience.com/SankeyPolygon.html) · [Map Control](https://www.dataplusscience.com/MapControlTips.html).
