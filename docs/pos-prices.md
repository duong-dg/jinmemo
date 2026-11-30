# Giá bán linh hoạt tại quầy

Quản trị mở Bán vé tại quầy, chọn sản phẩm/gói/ngày rồi tăng số vé. Dưới nhóm khách đã chọn có ô **Giá bán / vé**. Ví dụ niêm yết 600.000đ, nhập 540.000đ rồi bấm ra ngoài ô; giỏ cập nhật và server kiểm tra lại trước khi cho thanh toán. Nhập lại giá niêm yết để bỏ giá riêng cho nhóm đó. Mỗi nhóm và mỗi gói/ngày có thể có giá khác nhau.

Quản trị luôn có quyền sửa giá. Để cấp cho nhân viên, mở Bán hàng → Nhân viên & phân quyền, chọn **Điều chỉnh giá bán** cùng quyền **Tạo đơn / bán vé**, rồi lưu. Nhân viên đăng nhập lại để thấy ô sửa giá. Quyền này không tự cấp cho tài khoản hiện có; thu hồi quyền được kiểm tra lại ở máy chủ trước khi báo giá và tạo đơn. CTV và khách website không được tự gửi giá khác bảng để đặt đơn.

Giá là số nguyên VND từ 0 đến 100.000.000 mỗi vé. Có thể thấp hoặc cao hơn giá niêm yết. Giá 0 là miễn phí, cần kiểm tra trước khi chốt. Bản này không chặn giá dưới vốn; người được cấp quyền tự quyết định mức bán. Chọn số lượng trước để sửa giá cho nhóm đang mua.

Tổng giỏ, số tiền thu thủ công và số tiền gửi cổng thanh toán dùng giá thực bán. Đơn chốt lưu originalUnitPrice là giá theo lịch tại thời điểm bán, unitPrice là giá thực bán, số lượng và thành tiền. Thao tác có nhật ký pos.price-override kèm tài khoản tạo đơn. Không đổi bảng giá sản phẩm, giá vốn, số vé hay lịch bán; đơn cũ không được tính lại.

Trong Đơn hàng → chi tiết đơn tại quầy, mục **Điều chỉnh giá tại quầy** đối chiếu giá niêm yết và thực bán theo nhóm khách, số lượng và tổng chênh lệch. Chỉ hiện khi đơn có giá được chỉnh; bấm để mở bảng. Giá lấy từ dữ liệu đã lưu lúc tạo đơn, không tra bảng giá mới. Đây là chênh lệch giá bán, không phải lợi nhuận sau giá vốn. Đơn cũ thiếu giá niêm yết đã lưu không bị suy đoán hoặc tính lại.

Giá riêng được giữ khi tăng/giảm số lượng trong cùng dòng giỏ. Khi bỏ hết một nhóm, không gửi giá nhóm đó trong yêu cầu đặt; xóa dòng giỏ sẽ bỏ giá riêng của dòng. Trước khi chốt luôn kiểm tra tổng tiền mới và chỉ xác nhận đã thu khi đã thực nhận đủ tiền. Giỏ nhiều gói dùng cùng kiểm tra giá phía server và chống tạo trùng như trước.
