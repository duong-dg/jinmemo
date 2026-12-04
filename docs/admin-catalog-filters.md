# Bộ lọc danh sách vé / tour

Danh sách sản phẩm trong admin có trạng thái Đang dùng, Đang xuất bản, Bản nháp và Đã lưu trữ. Mở **Điểm đến, loại & sắp xếp** để lọc thêm hoặc đổi thứ tự.

- Điểm đến cha bao gồm các điểm con. Sản phẩm cũ chưa gắn ID điểm đến được đối chiếu tên chính xác với các điểm trong nhánh, không suy đoán theo một phần tên.
- Tìm kiếm hỗ trợ không dấu, nhiều từ theo thứ tự bất kỳ, gồm tên vé, URL và nhánh điểm đến.
- Sắp xếp giữ thứ tự hiện tại, theo thứ tự hiển thị website hoặc tên A–Z. Số 0 được coi là thứ tự hợp lệ; dòng chưa điền thứ tự nằm sau dòng có số khi chọn sắp theo hiển thị.
- Có số sản phẩm khớp bộ lọc và Đặt lại bộ lọc. Nếu sản phẩm đang sửa không còn nằm trong bộ lọc, trình sửa vẫn giữ nguyên và có thông báo.

Bộ lọc **Thời hạn gói** tìm sản phẩm có ít nhất một gói sắp hết giới hạn ngày sử dụng trong 30 ngày (kể cả hôm nay), hoặc có gói đã hết hạn. Danh sách hiện số gói cần rà; trong Gói & giá có thông báo cụ thể ngày kết thúc và số ngày còn lại. Tính ngày theo Việt Nam, không phụ thuộc giờ máy chủ. Chỉ dùng saleWindow của từng gói; không suy ra hết hạn từ lịch giá đặc biệt, không tính gói chỉ có ngày bắt đầu hoặc không nhập ngày kết thúc. Một sản phẩm có thể có cả gói hết hạn và gói còn bán; không coi toàn bộ sản phẩm đã hết hạn. Cảnh báo không tự đổi giá, gia hạn hoặc cập nhật trạng thái. Chỉ sửa giới hạn sau khi kiểm tra giá và điều kiện nhà cung cấp.

Bộ lọc áp dụng trên danh sách đã tải, không gọi API sau mỗi ký tự, không thay đổi thứ tự lưu hoặc cấu hình bán. Phân hệ vé/tour và xe cũ vẫn tách theo dữ liệu hiện có. Giá, tồn vé và đơn hàng giữ nguyên.
