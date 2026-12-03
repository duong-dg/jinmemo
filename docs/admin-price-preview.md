# Kiểm tra giá bản đang sửa

Trong **Vé & tour → chọn sản phẩm → Lịch bán**, dùng **Kiểm tra giá bản đang sửa**. Chọn ngày, gói và suất nếu có nhiều suất, rồi bấm Kiểm tra. Dùng được cả với sản phẩm nháp, gói mới hoặc lịch giá chưa lưu.

Bảng hiện đơn giá niêm yết, đơn giá online, số tiền giảm và nguồn giá cơ bản / lịch giá đặc biệt cho từng nhóm khách đã bật. Giá online dùng ưu đãi chung hoặc ưu đãi riêng của gói, giống bộ tính giá trên website. Giữ kiểm tra ngày khóa, giới hạn ngày bán, lịch giai đoạn, độ ưu tiên, xung đột lịch giá và ngừng bán khi tới giờ bắt đầu theo Việt Nam.

Đây là xem đơn giá, không phải báo giá một đơn hàng. Không cộng tổng giả từ một người mỗi nhóm, không kiểm tra số khách tối thiểu / tối đa hoặc người lớn đi cùng, không kiểm tra tồn vé, voucher, giá CTV hay giá vốn. Nội dung sản phẩm cần hợp lệ theo cấu trúc lưu; lỗi chỉ rõ trường cần hoàn thiện.

Thao tác không lưu sản phẩm, không tạo đơn, không giữ tồn và không tạo audit lưu sản phẩm. Giá đang bán trên website và các đơn cũ giữ nguyên cho đến khi bạn chủ động Lưu thay đổi. Kết quả cũ được ẩn khi đổi dữ liệu, ngày, gói hoặc suất; yêu cầu cũ được hủy để tránh hiển thị lẫn kết quả.

Endpoint POST `/api/v1/admin/products/price-preview` chỉ cho quản trị đã đăng nhập, kiểm tra header / origin như thao tác admin và trả `private, no-store`. Toàn bộ dữ liệu bản đang sửa được gửi trong body, không đưa vào URL công khai.
