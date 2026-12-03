# Kiểm tra giá bản đang sửa

Trong **Vé & tour → chọn sản phẩm → Lịch bán**, dùng **Kiểm tra giá bản đang sửa**. Chọn ngày, gói và suất nếu có nhiều suất, rồi bấm Kiểm tra. Dùng được cả với sản phẩm nháp, gói mới hoặc lịch giá chưa lưu.

Bảng hiện đơn giá niêm yết, đơn giá online, số tiền giảm và nguồn giá cơ bản / lịch giá đặc biệt cho từng nhóm khách đã bật. Giá online dùng ưu đãi chung hoặc ưu đãi riêng của gói, giống bộ tính giá trên website. Giữ kiểm tra ngày khóa, giới hạn ngày bán, lịch giai đoạn, độ ưu tiên, xung đột lịch giá và ngừng bán khi tới giờ bắt đầu theo Việt Nam.

Ở chế độ mặc định, đây là xem đơn giá, không phải báo giá một đơn hàng. Không cộng tổng giả từ một người mỗi nhóm, không kiểm tra số khách tối thiểu / tối đa hoặc người lớn đi cùng, không kiểm tra tồn vé, voucher, giá CTV hay giá vốn. Nội dung sản phẩm cần hợp lệ theo cấu trúc lưu; lỗi chỉ rõ trường cần hoàn thiện.

Bật **Thử báo giá theo số lượng khách** để nhập số người ở các nhóm đã cấu hình. Kết quả có tổng niêm yết, tổng online, số tiền ưu đãi và số khách. Chế độ này kiểm tra số khách tối thiểu / tối đa và người lớn đi cùng theo quy tắc tour hiện có. Mỗi nhóm tối đa 50, mỗi lần thử tối đa 150 khách. Không tự thêm nhóm khách ngoài gói. Số lượng thử tách theo gói và không ghi vào sản phẩm.

Báo giá theo số lượng vẫn chưa kiểm tra tồn vé, voucher, giá CTV, giá vốn hoặc điều kiện tặng quà; không phải xác nhận đặt chỗ. Kết quả chỉ có tổng tiền khi đã bật chế độ số lượng và dữ liệu hợp lệ, không cộng các đơn giá giả định ở chế độ mặc định.

Sau khi kiểm tra báo giá theo số lượng thành công, dùng **Sao chép báo giá** để lấy văn bản và tự dán vào Zalo/email, hoặc **In báo giá / PDF** để mở mẫu in riêng. Bản in có tên JinMemo, vé/gói, ngày/suất, từng nhóm khách, đơn giá online, thành tiền và các tổng. Chọn Lưu PDF trong hộp thoại in của trình duyệt nếu cần. Trình duyệt cần cho phép cửa sổ bật lên; nếu không sao chép tự động được sẽ có vùng văn bản để chọn sao chép thủ công. Không tự gửi tin nhắn/email, không tạo mã đặt chỗ, không đưa URL admin vào báo giá. Nội dung ghi rõ tham khảo, chưa giữ chỗ và giá cần xác nhận khi đặt. Khi đổi dữ liệu, các nút dùng báo giá cũ được ẩn cùng kết quả.

Thao tác không lưu sản phẩm, không tạo đơn, không giữ tồn và không tạo audit lưu sản phẩm. Giá đang bán trên website và các đơn cũ giữ nguyên cho đến khi bạn chủ động Lưu thay đổi. Kết quả cũ được ẩn khi đổi dữ liệu, ngày, gói hoặc suất; yêu cầu cũ được hủy để tránh hiển thị lẫn kết quả.

Endpoint POST `/api/v1/admin/products/price-preview` chỉ cho quản trị đã đăng nhập, kiểm tra header / origin như thao tác admin và trả `private, no-store`. Toàn bộ dữ liệu bản đang sửa được gửi trong body, không đưa vào URL công khai.
