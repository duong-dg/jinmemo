# Kiểm tra thông tin liên hệ

Các form đặt vé, giỏ chung, xe, quà và phòng dùng ô số điện thoại có mã quốc gia. Việt Nam +84 được chọn mặc định; nhận số nội địa như 0901234567, số quốc tế có dấu + hoặc tiền tố 00. Khi dán số quốc tế hợp lệ, ô mã nước tự cập nhật. Bấm mã nước để tìm theo tên Việt/Anh, tên không dấu, mã ISO (VN, US…) hoặc đầu số (+84, 84…). Danh sách hỗ trợ phím lên/xuống và Enter; Escape đóng bảng chọn. Bảng chọn mở riêng để không bị cắt bởi form thanh toán, đóng bảng chọn không đóng form đang nhập. Chọn quốc gia khác để nhập số nội địa của nước đó. Chấp nhận cả số bàn theo quy hoạch số, không bắt buộc điện thoại di động.

Giao diện kiểm tra bằng libphonenumber-js với metadata max và gửi số hợp lệ dưới dạng quốc tế E.164. API kiểm tra lại độc lập; API vẫn nhận số Việt Nam dạng nội địa để tương thích khách hiện tại. Không viết lại số hoặc dữ liệu của đơn đã lưu. Khi số chưa hợp lệ, hiện lỗi dưới ô và không gửi form.

Email được kiểm tra định dạng ở trình duyệt và API, bỏ khoảng trắng ở hai đầu. Một số tên miền gõ nhầm phổ biến có gợi ý để khách bấm sửa; không tự thay địa chỉ. Không tra DNS hoặc gửi email xác minh trong bước này.

Trang liên hệ bắt buộc email, điện thoại để trống được; nếu điền phải hợp lệ. Giữ ô bẫy bot, kiểm tra nguồn yêu cầu, chống trùng và giới hạn cũ theo email. Bổ sung ngân sách 20 lần gửi trong 15 phút theo IP (kể cả yêu cầu sai đầu vào), phản hồi 429 có Retry-After. IP chỉ tin header do proxy xác thực bằng secret; header X-Forwarded-For tự gửi không thay đổi hạn mức. Bộ giới hạn chạy trong một tiến trình API, khởi động lại sẽ đặt lại hạn mức; khi mở rộng nhiều API cần dùng bộ đếm chia sẻ.

Kiểm tra định dạng không chứng minh số/email đang hoạt động hoặc thuộc người đặt, và không loại bỏ mọi spam. Chưa thêm OTP hay CAPTCHA. Dữ liệu điện thoại không được gửi tới dịch vụ xác minh bên ngoài.
