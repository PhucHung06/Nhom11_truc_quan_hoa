# Dashboard phân tích website · Nhóm 11

Ba chế độ xem tái hiện bố cục Chương 13, phần bình luận của Steve và bản cải tiến của nhóm. Cả ba dùng chung dữ liệu trích xuất từ Tableau. Phần 1 và 2 trình bày toàn kỳ để đối chiếu với sách. Phần 3 có khoảng ngày và bộ lọc riêng. CSS, bản đồ nền và dữ liệu đều có sẵn trong thư mục dự án.

## Mở trên Windows

Cần Python 3 và Chrome hoặc Edge. Trong PowerShell, mở thư mục chứa README này và chạy

```powershell
py -m http.server 8000 --bind 127.0.0.1
```

Mở [dashboard trên máy](http://127.0.0.1:8000/dashboard_phan_tich_web.html). Giữ cửa sổ PowerShell mở trong lúc xem và nhấn Ctrl+C để dừng. Nếu Windows chỉ có lệnh `python`, dùng lệnh đó thay cho `py`. Máy chủ chỉ phục vụ tệp tĩnh. Trình duyệt cần HTTP để nạp JSON, nên mở HTML bằng cách nhấp đúp sẽ hiện hướng dẫn chạy.

Trong phần 3, chọn kỳ bằng nút, kéo hai đầu thanh trượt hoặc nhấn vào tuần trên biểu đồ. Có thể dùng phím mũi tên khi một đầu trượt đang được chọn. Trên bản đồ, gõ tên thành phố để tìm vị trí, lăn chuột để thu phóng hoặc kéo nền để di chuyển.

### Lọc chéo và đọc xu hướng trong phần 3

- Nhấn một quốc gia, thành phố, chủ đề hoặc thứ trong tuần để lọc tất cả KPI và biểu đồ. Có thể chọn thành phố ngay trên bong bóng hoặc ô treemap. Các điều kiện kết hợp bằng phép AND. Nhấn lại mục đang chọn hoặc dấu × trên thẻ để bỏ riêng điều kiện đó. **Đặt lại tất cả** trở về toàn kỳ.
- Ví dụ, chọn **Q1/16 → United States → Sankey → T5**. Phần 3 hiển thị **822 lượt xem, tổng Users 382 và 6 trang đích**. Bỏ thẻ **Thứ Năm** để xem Sankey ở Hoa Kỳ trên cả tuần, với 4.171 lượt trong quý. Chi tiết chủ đề liệt kê đúng từng URL và số lượt sau lọc.
- Biểu đồ thời gian hiển thị tổng lượt theo tuần. Chấm rỗng đánh dấu tuần thiếu ngày. Trục Y và lưới ngang giúp đọc độ lớn. Hồi quy dùng các tuần có đủ bảy ngày quan sát trong khoảng chọn và cần ít nhất hai tuần như vậy.
- Sau khi lọc chủ đề, mở **Xem trang đích** để đọc URL và lượt tương ứng. Nhấn lại để thu gọn. Khi đổi chủ đề, danh sách trở về trạng thái đóng.
- Mở **Chất lượng dữ liệu · toàn kỳ** để xem số dòng CSV, số thiếu từng cột và độ phủ vị trí sau xử lý. Dòng dưới bản đồ dùng phạm vi bộ lọc hiện tại. Chú giải bong bóng dùng cùng thang diện tích với các điểm trên bản đồ, giữ kích thước màn hình khi đổi vùng hoặc zoom. [Ảnh dashboard](img/p3_weekly_quality.png)

## Trích xuất lại dữ liệu

Đã kiểm thử trên Windows với Python 3.13 64-bit. Chỉ cần Hyper API khi tái tạo dữ liệu. Chạy từ thư mục dự án

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install tableauhyperapi==0.0.27579
.\.venv\Scripts\python.exe scripts\extract_web.py
```

Script đọc workbook `CH13_Web_Analytics_v2/CH13_Web_Analytics.twb`, theo đường dẫn kết nối đến `Data/CH13_Web_Analytics.twb Files/federated.hyper` bên trong thư mục workbook, rồi dùng Hyper API mở một bản sao tạm của bảng `Extract.Extract`.

Để chỉ cập nhật JSON phục vụ dashboard từ CSV sẵn có, chạy `py scripts/extract_web.py --from-csv`. Lệnh này dùng thư viện chuẩn Python, đọc danh sách chủ đề từ workbook và chỉ ghi `data/analytics.json`.

| Tệp | Nội dung |
| --- | --- |
| `data/web_analytics.csv` | CSV UTF-8 BOM có tiêu đề, đủ 10 cột và 71.892 dòng dữ liệu. Ô trống biểu thị NULL của bộ dữ liệu này. |
| `data/audit.json` | Kiểu Hyper, số NULL, số giá trị phân biệt, miền số và ngày, trùng toàn dòng, tổng trước/sau, các bất thường và SHA-256 nguồn. |
| `data/analytics.json` | Mỗi ngày gồm ngày ISO và một mảng số phẳng. Mỗi cụm bốn số là ID vị trí, ID nội dung, Pageviews, Users. Vị trí trỏ tới thành phố, quốc gia, vĩ/kinh độ. Nội dung trỏ tới cặp ID Landing Page và nhóm. Các chuỗi lưu một lần trong danh mục. |
| `assets/analytics.js` | Lọc các cụm số theo giao của điều kiện, tổng hợp theo kỳ, thứ, tuần và trang đích, tính hồi quy và phần còn lại của bảng xếp hạng. |
| `assets/dashboard.js`, `assets/world.js`, `assets/tailwind.css` | Hiển thị và tương tác, phép chiếu cùng hình nền SVG của nhóm, CSS Tailwind biên dịch sẵn. |

Ngày dùng ISO 8601. Tên quốc gia và thành phố được bỏ khoảng trắng ở hai đầu và chuẩn hóa Unicode NFC. CSV giữ toàn bộ dòng và tọa độ gốc. Trong JSON cho bản đồ, 4 dòng ở Schiphol và 2 dòng ở Cayuga dùng lại cặp tọa độ duy nhất đã quan sát cho đúng tên và quốc gia trong Hyper, sau khi kiểm tra địa danh. Thống kê `before`, `csv_profile`, `after` lần lượt mô tả extract, CSV và dữ liệu dùng cho dashboard. Nhật ký `coordinate_review` cho biết số dòng, số lượt và nguồn tra cứu. [Thống kê xử lý](data/audit.json).

## Đối chiếu thông tin bài viết

Chạy `py scripts/collect_blog.py` để ghép lại metadata đã đối chiếu mà không cần mạng. Chạy `py scripts/collect_blog.py --fetch --limit 30` để tra thêm tối đa 30 trang HTML ứng viên trên cùng website. Script kiểm tra robots.txt, đợi ít nhất 3 giây giữa các yêu cầu, tuân thủ Crawl-delay/Request-rate và dừng khi bị hạn chế hoặc gặp lỗi máy chủ. Lần kiểm tra này robots.txt trả HTTP 500. Mẫu bàn giao lấy từ nội dung công khai đã được lập chỉ mục của chính trang tác giả.

[Bảng nguồn](data/blog_review.csv) lưu tiêu đề, URL và riêng từng ngày ở đầu/cuối bài. [Kết quả ghép](data/blog_matches.json) liên kết từng Landing Page với metadata, ghi riêng trang chức năng, bài blog và trang chưa phân loại. Phép ghép bỏ query/fragment và giải mã đường dẫn, giữ phân biệt chữ hoa/thường. KPI vẫn đếm URL gốc. Khi có tiêu đề và ngày phù hợp, danh sách trang đích của chủ đề hiển thị thêm thông tin đó.

## Đọc số liệu

- KPI cộng Pageviews và Users trên các dòng thuộc kỳ, và đếm các giá trị Landing Page xác định, phân biệt, có lượt xem dương. URL được giữ nguyên, gồm cả tham số truy vấn. Dữ liệu không có mã định danh người hay ngày xuất bản.
- Tuần bắt đầu thứ Hai. Tuần ở hai biên chỉ cộng các ngày nằm trong kỳ. Đường nét đứt trong phần 3 là hồi quy tuyến tính theo thời gian trên tổng của các tuần đủ ngày.
- Topic Areas giới hạn 11 nhóm trong 172 giá trị nhóm có tên. Tỷ trọng chủ đề và thanh “Còn lại” chỉ tính trong các nhóm được workbook chọn. Chi tiết từng chủ đề là các giá trị Landing Page đã ghi nhận trong kỳ.
- Tỷ trọng quốc gia và thanh Top 10 thành phố dùng tổng lượt xem toàn kỳ đang chọn. Quốc gia thiếu tên có một mục riêng. Trong phần 3, tên thành phố thiếu được thống kê theo quốc gia dưới nhãn “Không xác định”. Nếu cùng tên và quốc gia nhưng khác vị trí, nhãn có thêm tọa độ. Treemap chia diện tích theo lượt xem có tên thành phố, gom từ quốc gia thứ 13 và từ thành phố thứ 15 trong từng quốc gia để giữ ô dễ đọc.
- Bản đồ đặt từng vị trí theo cặp tọa độ nguồn. Chọn **Lục giác** để cộng lượt của các điểm trong khung nhìn sau khi lọc và tìm thành phố. Di chuột lên ô để xem tổng lượt, số thành phố và tối đa ba thành phố dẫn đầu. Tên thành phố đi cùng quốc gia.
- Bộ dữ liệu dài 350 ngày, từ 01/08/2015 đến 15/07/2016. Phần 3 so sánh với số ngày lịch bằng nhau ngay trước kỳ chọn và áp dụng cùng điều kiện lọc cho cả hai kỳ. Hai kỳ phải đủ ngày quan sát. Khi lọc theo thứ, chú thích ghi số ngày của thứ đó ở mỗi kỳ. Nếu một kỳ thiếu thứ đã chọn, thẻ ẩn phần trăm. Mẫu số bằng 0 có trạng thái riêng. Tổng Users có thể tính cùng một người nhiều lần.
- Ở biểu đồ theo thứ, Trung bình/ngày chia số lượt cho số ngày quan sát của chính thứ đó. Dấu gạch biểu thị thứ vắng mặt. Tooltip ghi cả tổng và số ngày. Đỉnh trên biểu đồ đường phải là cực đại lân cận vượt Q3 + 1,5 × IQR trong kỳ; chỉ xét tuần đủ bảy ngày khi tìm đỉnh tuần. Tối đa ba đỉnh có chú thích về chủ đề đóng góp nhiều nhất trong 11 nhóm Topic Areas.
- Diện tích bong bóng tỷ lệ với lượt tại vị trí. So với lưới vuông cố định, sáu cạnh của lục giác giảm cảm giác chia khối theo hàng và cột. Khi phóng to, ô bao phủ vùng địa lý nhỏ hơn. Sáu mức màu cố định dùng ngưỡng 5, 25, 125, 625 và 3.125 lượt/ô. Ô sáng hơn có nhiều lượt hơn. Tổng mỗi ô phụ thuộc độ phóng và phạm vi nhìn. Muốn đọc vị trí ven biển chính xác hơn, hãy phóng to hoặc chuyển sang bong bóng. Toàn kỳ có 169.316 lượt có tọa độ và 5.512 lượt thiếu vị trí.

## Kiểm thử lại

Cần Chrome đã cài và Playwright cho bước kiểm thử giao diện. Bài kiểm thử tự mở máy chủ HTTP tạm, so sánh các kết quả hiển thị với phép tổng hợp độc lập từ CSV rồi đóng trình duyệt.

```powershell
.\.venv\Scripts\python.exe -m pip install playwright==1.66.1
.\.venv\Scripts\python.exe tests\check_dashboard.py
```

Nếu dùng Edge, đặt `$env:BROWSER_CHANNEL = "msedge"` trước khi chạy. Để chụp ảnh toàn kỳ, đặt `$env:DASHBOARD_SCREENSHOTS = "img"`. Đã chạy đạt trên Chrome và Edge. Các mốc kiểm tra toàn kỳ gồm 174.828 lượt xem, 81.938 tổng Users, 565 trang đích và 31.996 lượt xem thứ Năm. Quý I/2016 có 46.018 lượt xem, 22.216 tổng Users và 153 trang đích.

Đặt `$env:DASHBOARD_FILTER_SCREENSHOTS = "img"` để tái tạo ảnh dashboard tuần khi lọc Hoa Kỳ và Sankey. Kiểm thử đối chiếu toàn bộ khóa và số đo của JSON với CSV, kiểm tra đường hồi quy, chú giải kích thước, nhãn, danh sách trang đích, các bộ lọc và bản đồ lục giác.

Khi thay đổi các lớp Tailwind, có thể biên dịch lại CSS bằng Node.js

```powershell
npx.cmd --yes tailwindcss@3.4.17 --content "./dashboard_phan_tich_web.html,./assets/dashboard.js" --output assets/tailwind.css --minify
```

Phần phân tích thiết kế và kết quả kiểm tra dữ liệu nằm trong [báo cáo](baocao.md).
