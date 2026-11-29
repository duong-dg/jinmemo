# Booking phòng và phân hệ tùy chọn

## Bật và thiết lập

Cài đặt → Phân hệ website điều khiển Quà lưu niệm và Booking phòng. Tắt ẩn menu, dừng nhận đơn mới nhưng giữ dữ liệu và tra cứu đơn cũ. Booking mặc định tắt; quà lưu niệm giữ trạng thái cũ khi nâng cấp.

Booking phòng → Cơ sở & loại phòng: tạo cơ sở Việt/Anh, địa chỉ, Maps, ảnh, chính sách, giờ nhận/trả; tạo phòng với sức chứa, giá và tồn mỗi đêm. Xuất bản sau khi nhập đủ thông tin.

Lịch giá cho phép áp dụng cùng lúc nhiều phòng theo khoảng ngày và thứ. Từng trường giá/tồn/khóa/ưu đãi lấy quy tắc ưu tiên cao nhất; hòa thì khoảng ngắn hơn rồi dòng mới hơn. Đêm trả phòng không tính tiền. Giới hạn bán để trống không giới hạn năm. Lịch tồn dưới form phản ánh dữ liệu đã lưu.

Voucher phòng độc lập với voucher vé: giảm phần trăm hoặc số tiền, giới hạn cơ sở, ngày đặt/ngày nhận, số đêm, số lượt và cộng dồn ưu đãi.

## Luồng đơn và tiền

Khách chọn phòng/ngày/số khách → báo tổng từng đêm → điền liên hệ và chọn phương thức → tạo đơn JH. Tồn được khóa và kiểm tra toàn bộ kỳ ở khi tạo, yêu cầu lặp không tạo hai đơn. Online chưa trả giữ 30 phút; đơn trả sau giữ đến khi admin xử lý. Đơn xác nhận hoặc đã thu tiền không tự hết hạn. Không nhận đơn thì hủy để trả tồn.

Tiếp nhận, xác nhận phòng và thanh toán là ba việc riêng. Chỉ nhận phòng sau khi đã ghi thu. Chuyển khoản/cash ghi thu tại admin hoặc dùng các cổng LIVE đang bật; callback kiểm tra số tiền và ghi nhận một lần. Tiền về sau hết giữ phòng vào đối soát, không tự hồi sinh đơn. Hủy không tự gửi tiền hoàn; sổ Hoàn tiền dùng ghi nhận khoản hoàn thực tế.

Email đi qua hàng đợi SMTP; thất bại thử lại tối đa 5 lần. Chi tiết đơn có lịch sử và gửi lại. Link khách chứa khóa riêng, không chia sẻ công khai. Tắt phân hệ không chặn tra cứu hoặc xử lý khoản tiền đã phát sinh.

## Giá vốn và lãi gộp dự kiến

Tại **Cơ sở & loại phòng → Loại phòng & giá**, nhập giá vốn cho một phòng/một đêm khi đã có giá từ đối tác. Để trống nghĩa là chưa có giá vốn; chỉ nhập 0 khi thực sự không có chi phí mua phòng. Trong **Lịch giá & tồn**, chọn nhiều phòng và nhập giá vốn riêng theo khoảng ngày/thứ. Các quy tắc ưu tiên giống giá bán; chọn “Chưa có giá vốn” để đánh dấu một giai đoạn chưa được đối tác báo giá.

Mỗi đơn mới lưu giá vốn từng đêm ngay lúc tạo. Đổi giá vốn phòng/lịch sau đó không tính lại đơn đã có. Đơn cũ chưa lưu giá vốn vẫn hiện “Chưa đủ giá vốn”; không lấy giá hiện tại để suy ngược.

Tại **Đơn đặt phòng → Giá vốn & lãi gộp phòng**, chọn khoảng ngày tạo đơn (giờ Việt Nam, tối đa 366 ngày). Báo cáo tính trên tất cả đơn trong kỳ, độc lập với bộ lọc và phân trang danh sách. Lãi gộp dự kiến = giá trị đơn sau ưu đãi − giá vốn đã chốt. Loại đơn hủy/hết hạn và đơn chưa đủ giá vốn khỏi phép tính lãi; báo riêng số đơn thiếu giá vốn. Đây không phải lợi nhuận đã thu: chưa trừ hoàn tiền, phí cổng thanh toán và chi phí vận hành. Mở chi tiết đơn để xem giá vốn từng đêm. Giá vốn và báo cáo chỉ dành cho admin, không xuất hiện trong báo giá, tra cứu hay email của khách.

## Nhắc lịch nhận phòng qua email

Mở **Booking phòng → Đơn đặt phòng → Email nhắc lịch nhận phòng**. Mặc định tắt; chọn nhắc trước 1–7 ngày, giờ gửi 06:00–20:00 theo Việt Nam và bấm Lưu nhắc lịch. Cần bật và kiểm tra SMTP. Thiết lập này độc lập với việc tắt nhận đơn mới của phân hệ.

API kiểm tra khoảng mỗi phút khi SMTP đang bật. Sau giờ đã chọn, xếp email cho các đơn **đã xác nhận phòng** có ngày nhận đủ điều kiện trong ngày đó. Mỗi đơn/ngày nhận có một mục nhắc; không tạo thêm khi quét lại hoặc khởi động lại. Không gửi bù cho ngày nhắc đã qua. Khách đặt hoặc được xác nhận sau ngày nhắc sẽ không tự nhận nhắc muộn.

Trước mỗi lần gửi/thử lại, kiểm tra trạng thái và ngày nhận hiện tại. Đơn hủy, hết hạn, đã nhận/hoàn tất hoặc đã đến ngày nhận được đánh dấu Bỏ qua. Nếu tắt nhắc khi email đang chờ, giữ chờ để kiểm tra lại sau 5 phút; chỉ gửi khi bật lại và vẫn còn trước ngày nhận. Đổi lịch sang giờ/ngày muộn hơn sẽ dời lần thử tiếp theo, không tiêu hao số lần thử SMTP. SMTP lỗi thử lại tối đa 5 lần; nếu đến ngày nhận trước lúc thành công thì bỏ qua.

Email dùng Việt/Anh theo ngôn ngữ đơn, có địa chỉ, giờ nhận/trả, thông tin phòng và link tra cứu riêng; không kèm giá vốn hay ghi chú nội bộ. Email nhắc gửi cho người đặt, không gửi bản sao đến danh sách thông báo booking. Xem tại **Xử lý đơn → Lịch sử email**, sự kiện Nhắc nhận phòng. Nút Gửi lại email cho khách hiện gửi thông tin trạng thái hiện tại, không tạo thêm email nhắc tự động.

Chống trùng bằng khóa hàng đợi; trường hợp máy chủ dừng sau khi SMTP đã nhận nhưng trước khi lưu kết quả vẫn có thể được thử gửi lại. Không cam kết giao email chính xác một lần từ đầu đến cuối.

## Phạm vi

Tồn nhập thủ công, không đồng bộ Booking.com/Airbnb. Booking dùng checkout riêng; giỏ vé/xe/quà hiện tại giữ nguyên. Chưa có POS/CTV bán phòng hay chính sách hủy tự động. Kiểm tra SMTP và một giao dịch thật trên môi trường triển khai trước khi mở bán.

## Cập nhật Ubuntu

Sao lưu trước, rồi trong thư mục JinMemo:

```sh
git pull --ff-only
docker compose up -d --build
docker compose ps
```

Schema bổ sung tự tạo khi API khởi động, không xóa cơ sở dữ liệu cũ. Vào Cài đặt → Phân hệ website bật module, tạo cơ sở thử và kiểm tra trên cả điện thoại/máy tính.
