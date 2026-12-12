# Tóm tắt Chương 13: Phân tích web (Web Analytics)

- **Nguồn:** *The Big Book of Dashboards* — Chương 13 (*Chap13BigBook_tiengViet.pdf*)
- **Người thiết kế dashboard:** Jeffrey Shaffer
- **Tổ chức:** Data Plus Science, LLC (`DATAPLUSSCIENCE.COM`)
- **Phạm vi dữ liệu minh họa:** 01/08/2015 – 15/07/2016

---

## 1. Bối cảnh & Yêu cầu (Tình huống)

### Bức tranh tổng thể
Người quản lý blog hoặc trang web cần một bảng điều khiển (dashboard) kết nối với Google Analytics (hoặc cơ sở dữ liệu khác) để theo dõi định kỳ (hằng tháng, hằng quý, hoặc khi có nhu cầu) các chỉ số hoạt động chính của trang web.

### Yêu cầu cụ thể
- Theo dõi lượng khách truy cập theo thời gian.
- Xem các chỉ số tổng hợp trong giai đoạn: tổng số lượt xem trang (*pageview*), tổng số người dùng (khách truy cập) và số bài blog.
- Xác định những bài blog hoặc trang web có lượt xem nhiều nhất.
- Xem vị trí địa lý của khách truy cập.
- Xem phân bố lượt truy cập theo ngày trong tuần.

### Các tình huống áp dụng tương tự
Mẫu dashboard này phù hợp với mọi bài toán cần theo dõi **một đại lượng theo thời gian, ở dạng tổng hợp, kèm `n` mục dẫn đầu và vị trí địa lý**, chẳng hạn:
- Nhà xuất bản theo dõi tổng số sách đã bán, các đầu sách bán chạy nhất và địa điểm bán hàng.
- Doanh nghiệp theo dõi số khách hàng mới theo thời gian và các dòng sản phẩm dẫn đầu.
- Dịch vụ theo dõi số lượng người đăng ký mới.

---

## 2. Cấu trúc Dashboard & Cách sử dụng

Dashboard chính (dữ liệu của `DATAPLUSSCIENCE.COM`) gồm các thành phần:

1. **Các chỉ số tổng quát (bên trái):**
   - **174,828** lượt xem trang
   - **81,938** người dùng
   - **32** bài blog
2. **Biểu đồ cột theo thời gian:** Thể hiện lượt xem trang hằng ngày kèm đường xu hướng, giúp nhận diện xu hướng tăng/giảm trong cả giai đoạn.
3. **Histogram phân bố theo ngày trong tuần (T2 – CN):** Hoạt động như một biểu đồ cột thu nhỏ (*sparkbar*) để nhìn nhanh phân bố chung. Kết quả cho thấy lượt xem trong tuần làm việc cao hơn hẳn cuối tuần, cao nhất vào **thứ Ba** và **thứ Năm** (ví dụ qua tooltip: Thứ Năm đạt `31,996` lượt xem).
4. **Biểu đồ cột xếp hạng chủ đề/bài blog xem nhiều nhất:** Sắp xếp giảm dần (dẫn đầu là *Sankey* với `32,977` lượt xem, tiếp theo là *Hướng dẫn tra cứu Tableau* `19,240`, *Tableau với Reveal.js và Deck.js* `11,381`,...). Có thể cấu hình hiển thị top 5, top 10 hoặc cho phép người dùng tự chọn số `n` mục đầu bảng, đồng thời gắn hành động nhấp chuột để xem danh sách bài viết và đi tới bài gốc.
5. **Bản đồ vị trí khách truy cập:** Bản đồ thế giới tối giản chỉ gồm các chấm điểm vị trí (không hiển thị nhãn quốc gia/thành phố), hỗ trợ phóng to, di chuyển và tìm kiếm thành phố.

---

## 3. Lý do Dashboard này hiệu quả

- **Tập trung vào ít chỉ số chính:** Lượt xem trang là chỉ số trung tâm và được thể hiện nhất quán qua 3 góc nhìn (theo thời gian, theo ngày trong tuần, theo bài viết), bổ sung bằng 2 con số tổng hợp (người dùng, bài blog) và 1 bản đồ vị trí.
- **Sử dụng màu sắc đơn giản:** Ngoài chữ trắng, dashboard chỉ dùng **một màu duy nhất** cho tất cả biểu đồ và **không dùng màu để mã hóa dữ liệu**. Thiết kế vẫn giữ nguyên hiệu quả ngay cả khi chuyển sang đen trắng/xám trên nền trắng (Hình 13.5).
- **Chọn đúng loại biểu đồ để so sánh:** Dữ liệu chủ yếu được mã hóa bằng **thuộc tính tiền chú ý** (*preattentive attribute*) là **độ dài/chiều cao của cột** (trừ đường xu hướng và bản đồ dùng vị trí). Nhờ vậy, người xem dễ dàng so sánh chính xác kể cả khi các giá trị chênh lệch nhỏ (ví dụ: thứ Hai thấp hơn nhẹ so với thứ Ba, thứ Tư và thứ Năm). Việc **xếp hạng các cột** theo thứ tự tăng/giảm dần cũng bổ sung ngữ cảnh và giúp đối chiếu nhanh hơn.
- **Thiết kế gọn gàng, không rối mắt:** Số lượng biểu đồ ít, lược bỏ tối đa nhãn trục và nhãn dữ liệu (histogram không có trục y và nhãn số; biểu đồ theo thời gian chỉ giữ 1 đường lưới ở mốc `1K`; biểu đồ cột chỉ giữ nhãn giá trị). Thông tin chi tiết được đưa vào **tooltip** khi di chuột.

---

## 4. Bình luận của tác giả (Steve) & Đề xuất cải tiến

- **Đánh giá chung:** Dashboard gọn gàng, rõ ràng, trực quan. Dù tác giả thường ưu tiên nền sáng, việc đọc chữ và giải mã biểu đồ trên nền tối ở đây vẫn hoàn toàn dễ dàng.
- **Gợi ý mở rộng cho phiên bản sau:**
  - **Bổ sung biểu đồ cột theo quốc gia (Hình 13.7):** Giúp so sánh nhanh tỷ trọng lưu lượng giữa trong nước Mỹ (ví dụ: Hoa Kỳ `38%` – `3,418`) và quốc tế (Các nước khác `13%`, Nga `11%`, Vương quốc Anh `7%`,...).
  - **Phân tích theo thành phố (Hình 13.8):** Dùng biểu đồ cây (*treemap*) cho thấy **London** (`241`) là thành phố đóng góp nhiều lượt xem trang nhất chứ không phải một thành phố tại Mỹ (tuy nhiên tác giả lưu ý dùng treemap cho việc này hơi quá mức cần thiết).
  - **Tăng tính tương tác theo chủ đề:** Cho phép người dùng từ biểu đồ top chủ đề (Hình 13.3) xem toàn bộ các bài viết liên quan đến chủ đề quan tâm và chuyển thẳng tới các bài đó.
