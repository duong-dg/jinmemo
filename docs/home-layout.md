# Giao diện trang chủ

Trang → Giao diện trang chủ (`/admin/trang-chu`) quản lý banner, nội dung Việt–Anh, ảnh máy tính / điện thoại, lịch ngày Việt Nam và thứ tự / trạng thái 7 khối: vé, điểm đến, xe, quà, phòng, cẩm nang, đánh giá.

Banner tĩnh không tự chạy để khách đọc và tìm vé ngay. Ảnh mặc định lấy từ vé ưu tiên đang công khai; thiếu ảnh dùng minh họa có sẵn. Tắt banner tùy chỉnh hoặc hết lịch dùng nội dung mặc định. Không dùng ảnh SEO làm ảnh banner. Nội dung SEO, canonical và URL trang chủ giữ nguyên.

Mỗi danh sách chọn tối đa 6 ID, theo thứ tự chọn. Trang chủ hiển thị tối đa 3 điểm đến / tuyến xe / cơ sở / bài viết, 4 quà và 3 đánh giá. Vé được chọn lên đầu danh mục, các vé khác vẫn tìm được. Để trống danh sách dùng dữ liệu hiện tại; bài nổi bật được ưu tiên rồi bài mới. Nếu đã chọn mục cụ thể mà mục đó bị ẩn hoặc xóa, không tự thay bằng nội dung khác. Các khối không có dữ liệu hợp lệ tự ẩn. Quà / phòng cần bật phân hệ tương ứng.

Đánh giá phải đã duyệt, đơn CONFIRMED + PAID, chưa hủy/lưu trữ/ghi hoàn tiền, vé còn xuất bản và khớp ngôn ngữ trang. Không hiển thị mã đơn, thông tin liên hệ hay khóa tra cứu. Không tạo đánh giá hoặc số liệu minh họa trên website.

Nhấn quà từ trang chủ mở đúng sản phẩm / nhóm mẫu ở cửa hàng; không tự thêm vào giỏ. Xe sang trang tìm tuyến, vé sang trang chi tiết, phòng sang trang cơ sở. Các bước đặt và thu tiền giữ nguyên.

Cấu hình lưu vào `jinmemo_settings` ID `home-layout`, có kiểm tra phiên bản và audit. Ảnh đang gắn được bảo vệ khỏi xóa như các cấu hình khác. Backup PostgreSQL và full MySQL transfer gồm cấu hình này; không có bảng mới. Endpoint công khai chỉ trả cấu hình giao diện, không trả version hay cấu hình nhạy cảm.

Các khối dùng request độc lập; một nguồn nội dung lỗi không làm mất danh sách vé. Hiệu ứng chỉ tăng cường giao diện: HTML vẫn hiện khi tắt JavaScript, giảm chuyển động theo lựa chọn thiết bị; mobile giữ ảnh banner nhỏ và các thẻ vé gọn. Ảnh banner ưu tiên tải, ảnh dưới trang tải khi cần; không có video hoặc thư viện animation mới.
