# Bộ lọc danh sách vé / tour

Danh sách sản phẩm trong admin có trạng thái Đang dùng, Đang xuất bản, Bản nháp và Đã lưu trữ. Mở **Điểm đến, loại & sắp xếp** để lọc thêm hoặc đổi thứ tự.

- Điểm đến cha bao gồm các điểm con. Sản phẩm cũ chưa gắn ID điểm đến được đối chiếu tên chính xác với các điểm trong nhánh, không suy đoán theo một phần tên.
- Tìm kiếm hỗ trợ không dấu, nhiều từ theo thứ tự bất kỳ, gồm tên vé, URL và nhánh điểm đến.
- Sắp xếp giữ thứ tự hiện tại, theo thứ tự hiển thị website hoặc tên A–Z. Số 0 được coi là thứ tự hợp lệ; dòng chưa điền thứ tự nằm sau dòng có số khi chọn sắp theo hiển thị.
- Có số sản phẩm khớp bộ lọc và Đặt lại bộ lọc. Nếu sản phẩm đang sửa không còn nằm trong bộ lọc, trình sửa vẫn giữ nguyên và có thông báo.

Bộ lọc áp dụng trên danh sách đã tải, không gọi API sau mỗi ký tự, không thay đổi thứ tự lưu hoặc cấu hình bán. Phân hệ vé/tour và xe cũ vẫn tách theo dữ liệu hiện có. Giá, tồn vé và đơn hàng giữ nguyên.
