# Gợi ý xe, yêu thích, đánh giá và vé bán tốt

## Quản trị

Vé & tour → **Gợi ý xe & đánh giá**:

- Chọn sản phẩm vé rồi tích tối đa 6 tuyến, bật hiển thị và lưu riêng. Giá, tên xe và hình lấy từ bảng tuyến hiện tại. Tuyến bị xóa, tắt dịch vụ hoặc mất giá tự ẩn; khách sang trang đặt xe để chọn ngày giờ và kiểm tra giá cuối. Không tự thêm xe hoặc áp dụng giảm giá combo.
- Tab Đánh giá có danh sách chờ duyệt / đã công khai / đã ẩn. Admin được duyệt hoặc ẩn, không sửa sao hay nội dung của khách. Mỗi thao tác ghi audit và kiểm tra phiên bản. Danh sách có tìm theo mã đơn / tên khách, lọc vé và trạng thái, phân trang 20 dòng; tổng chờ duyệt tính trên toàn bộ dữ liệu. Có lọc từng số sao hoặc nhóm 1–2 sao, kết hợp trạng thái / vé / từ khóa. Sắp xếp mới nhất (ưu tiên chờ duyệt), cũ nhất hoặc số sao thấp trước; đổi bộ lọc trở về trang đầu. Nút Đặt lại bộ lọc trở về danh sách chờ duyệt mặc định. Nhãn 1–2 sao được nhấn màu để nhận biết, không tự từ chối hay thay đổi nội dung / điểm của khách. Không giới hạn truy cập ở 200 đánh giá gần đây.

Có thể mở **Lấy gợi ý từ vé khác**, chọn vé làm mẫu và xem số tuyến còn hợp lệ trước khi lấy. Thao tác chỉ điền vào bản đang chỉnh, không ghi ngay, không sao chép phiên bản của vé nguồn và không đổi giá tuyến. Bấm **Lưu gợi ý xe** để cập nhật cho vé đích. Nếu đang sửa dở sẽ có xác nhận trước khi thay bằng mẫu. **Bỏ thay đổi chưa lưu** trở về cấu hình đã tải. Tìm tuyến hỗ trợ không dấu, nhiều từ theo thứ tự bất kỳ và lọc Chỉ tuyến đã chọn.

## Đánh giá khách đã mua

Mở liên kết riêng trong email đơn vé, vào tra cứu đơn, giỏ vé đã đặt hoặc trang nhận vé từ CTV. Khi đã thanh toán PAID, xác nhận CONFIRMED, tới ngày sử dụng và chưa hủy / lưu trữ / ghi hoàn tiền, có nút Viết đánh giá. Mã đơn hay email riêng lẻ không cấp quyền đánh giá; công nợ CTV chưa được tính là đã thanh toán.

Biểu mẫu giữ bản nháp riêng cho từng phần đơn trong bộ nhớ của trang. Chuyển gói hoặc bấm **Đóng** rồi mở lại vẫn giữ tên, số sao và nội dung; không ghi bản nháp hay khóa truy cập vào localStorage. Tải lại / rời trang sẽ mất bản nháp. Đổi liên kết đơn tạo phiên biểu mẫu mới, không mang bản nháp hoặc phản hồi cũ sang. Khi đang gửi, khóa thao tác chuyển gói và gửi thêm; gửi lỗi giữ nguyên nội dung để thử lại, gửi thành công chỉ xóa bản nháp của gói vừa gửi và hiển thị trạng thái do máy chủ trả về.

Một phần đơn / gói vé chỉ có một đánh giá. Gửi lại cùng nội dung không tạo bản trùng, gửi nội dung khác bị từ chối. Đánh giá mới luôn chờ duyệt. Công khai chỉ có tên hiển thị khách tự điền, số sao, nội dung, ngôn ngữ và ngày gửi, không có mã đơn, mã QR, email, điện thoại hay khóa tra cứu. Admin cần từ chối nội dung khách tự ghi thông tin cá nhân. Trang vé tải 20 đánh giá mới nhất đã duyệt; có nút **Xem thêm đánh giá** để đọc các trang tiếp theo, không tự tải hết. Số lượng và điểm trung bình tính trên tất cả đánh giá còn hợp lệ. Nếu lỗi mạng, giữ các đánh giá đã tải và hiện **Thử lại**; không hiển thị nhầm thành chưa có đánh giá. Hỗ trợ tiếng Việt / Anh, hủy yêu cầu cũ khi rời trang và gộp theo ID để tránh lặp đánh giá khi tải thêm. Endpoint công khai chỉ nhận số trang hợp lệ, giới hạn 20 dòng mỗi lần, không cache và vẫn kiểm tra thanh toán / hoàn tiền trên từng trang.

Ghi hoàn tiền cho đơn, giỏ hoặc thanh toán chung (kể cả hoàn một phần) làm ngừng điều kiện đánh giá và ẩn đánh giá đã duyệt thuộc phần đó. Bản này triển khai đánh giá vé / tour; chưa áp dụng đánh giá xe, quà hoặc phòng. Không tự gửi thêm email mời đánh giá.

POST giới hạn theo IP, kiểm tra origin và header riêng; bí mật gửi trong body, không làm endpoint tra cứu công khai bằng GET. Tra cứu giỏ bằng email không được trả khóa riêng của phần đơn hoặc khóa thanh toán chung.

## Vé yêu thích

Bấm trái tim ở thẻ hoặc chi tiết vé. Xem tại **Vé yêu thích** trong menu mobile hoặc **Vé đã lưu** cạnh bộ tìm vé. Lưu tối đa 100 ID vé trong trình duyệt, không bắt đăng nhập và không đồng bộ qua thiết bị. Giá và trạng thái lấy lại từ danh mục hiện tại, không cố định giá cũ. Vé ngừng bán hoặc chưa có bản dịch được ẩn khỏi danh sách và có thông báo. Trái tim không thêm vé vào giỏ. Trang yêu thích có tìm tên vé / điểm đến không dấu, sắp xếp theo thời điểm lưu hoặc giá người lớn hiện tại (vé liên hệ ở cuối); bỏ lưu tất cả phải xác nhận. Khi lỗi tải danh mục sẽ có nút thử lại, không coi đó là vé ngừng bán và không tự xóa ID đã lưu.

## Báo cáo

Mục **Báo cáo** riêng trên thanh quản trị → **Vé / gói bán tốt**. Dùng bộ lọc ngày tạo đơn / kênh / quầy hiện có, xếp theo số vé, giá trị đơn đã thanh toán hoặc lợi nhuận gộp. CSV gồm phần báo cáo mới và số vé người cao tuổi. Bảng bán tốt có chế độ từng gói / gộp theo sản phẩm, tìm không dấu và lọc thiếu / đủ vốn. Khi gộp sản phẩm, nếu có bất kỳ gói nào thiếu vốn thì lợi nhuận sản phẩm để trống. Các tổng ngay trên bảng và nút Tải bảng đang xem chỉ tính dòng đang lọc; CSV toàn báo cáo vẫn chứa tất cả gói trong kỳ.

Chỉ tính đơn vé CONFIRMED + PAID, bỏ xe dạng sản phẩm cũ, đơn hủy, chưa thu, công nợ và đơn có ghi hoàn tiền. Tính trên giá thực bán đã lưu trong snapshot, không lấy bảng giá hiện tại. Vốn lấy từ phân bổ nguồn vé chưa bị giải phóng; nếu còn đơn thiếu đủ số lượng phân bổ thì lợi nhuận để trống (Chưa đủ giá vốn), không coi vốn thiếu là 0. Lợi nhuận gộp chưa trừ phí thanh toán hoặc chi phí vận hành. Đơn lưu trữ vẫn thuộc báo cáo lịch sử khi đủ điều kiện tài chính.

## Triển khai

Schema bổ sung bảng `jinmemo_ticket_ride_suggestions` và `jinmemo_product_reviews`, không sửa giá hoặc trạng thái đơn cũ. Backup PostgreSQL hiện có bao gồm bảng mới. Kiểm tra backup trước khi cập nhật bản đang bán thật.
