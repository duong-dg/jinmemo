# Quản lý yêu cầu liên hệ

Hộp thư trong admin có các trạng thái Chưa xử lý, Đã xử lý và Thùng rác. Tìm theo tên, email, điện thoại, tiêu đề hoặc nội dung; lọc thêm Tiếng Việt / English. Nhập từ khóa rồi bấm Tìm kiếm để truy vấn, không tự gọi API sau mỗi ký tự. Tìm kiếm không phân biệt hoa thường, giữ nguyên dấu tiếng Việt; các ký tự % và _ được hiểu là chữ bình thường.

Danh sách phân trang 20 yêu cầu, truy cập được các yêu cầu cũ hơn 100 dòng. Tổng yêu cầu phù hợp áp dụng bộ lọc; số chưa xử lý là tổng toàn hệ thống. Đổi trạng thái, ngôn ngữ hoặc tìm từ khóa mới sẽ trở về trang đầu. Đặt lại bộ lọc trở về mục Chưa xử lý, mọi ngôn ngữ.

Mở Trả lời qua email để soạn thư trong ứng dụng email của bạn, sau đó chủ động đánh dấu đã xử lý; website không tự gửi thư trả lời. Có thể chuyển yêu cầu về chưa xử lý, đưa vào thùng rác hoặc khôi phục. Sau thao tác, danh sách và tổng số được tải lại; khi trang cuối không còn dòng sẽ trở về trang hợp lệ gần nhất.

Mỗi yêu cầu có **Ghi chú nội bộ**, tối đa 2000 ký tự, sửa trong hộp thoại riêng. Ghi chú chỉ lưu khi bấm Lưu ghi chú; đóng hoặc nhấn Escape lúc đang sửa sẽ hỏi trước khi bỏ thay đổi. Ghi chú dùng phiên bản riêng để chặn ghi đè từ cửa sổ khác; gặp xung đột thì giữ nội dung cần dùng, đóng, cập nhật danh sách rồi mở lại. Xóa nội dung và lưu để làm trống ghi chú, vẫn giữ phiên bản chống ghi đè. Ghi chú nằm cùng bản ghi liên hệ nên được backup cùng database, không cần thay đổi schema. Mỗi lần lưu có audit người thao tác, không ghi nội dung ghi chú vào audit.

Ghi chú không đổi trạng thái xử lý hoặc lời nhắn gốc, không được gửi email cho khách và không có trong phản hồi gửi liên hệ công khai. Thao tác đổi trạng thái / đưa vào thùng rác / khôi phục giữ nguyên ghi chú.

Có thể chọn **Ngày hẹn liên hệ lại** trong hộp thoại ghi chú, hoặc Bỏ ngày hẹn rồi lưu. Chỉ đổi ngày cũng lưu được; dùng cùng phiên bản chống ghi đè với nội dung ghi chú. Ngày hẹn được giữ khi đổi trạng thái. Yêu cầu chưa xử lý có ngày hẹn hôm nay hoặc trước đó được đánh dấu đến hạn. Bộ lọc hỗ trợ mọi ngày / đến hạn / hôm nay / quá hạn / sắp tới / chưa có ngày hẹn; có thể kết hợp trạng thái, ngôn ngữ và từ khóa. Tổng đến hạn chỉ đếm yêu cầu Chưa xử lý trên toàn hệ thống. Tất cả mốc ngày tính theo Việt Nam (UTC+7), không tự gửi email, không chạy lịch nhắc bên ngoài. Sau khi lưu ghi chú hoặc ngày hẹn, danh sách được tải lại để áp dụng bộ lọc và tổng mới.

Chỉ quản trị đã đăng nhập được đọc/tìm và cập nhật; phản hồi danh sách dùng private, no-store. Không tạo endpoint công khai để tìm thông tin khách. Luồng gửi liên hệ, kiểm tra email/điện thoại, hạn chế spam và chống gửi trùng được giữ nguyên.
