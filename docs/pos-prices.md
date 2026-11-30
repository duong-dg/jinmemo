# Giá bán linh hoạt tại quầy

Quản trị mở Bán vé tại quầy, chọn sản phẩm/gói/ngày rồi tăng số vé. Dưới nhóm khách đã chọn có ô **Giá bán / vé**. Ví dụ niêm yết 600.000đ, nhập 540.000đ rồi bấm ra ngoài ô; giỏ cập nhật và server kiểm tra lại trước khi cho thanh toán. Nhập lại giá niêm yết để bỏ giá riêng cho nhóm đó. Mỗi nhóm và mỗi gói/ngày có thể có giá khác nhau.

Chỉ tài khoản quản trị có ô này và được API cho phép. Nhân viên thường, CTV và khách website không được tự gửi giá khác bảng để đặt đơn. Quyền SELL hiện có không bao gồm quyền sửa giá. Không mở thêm quyền cho nhân viên trong bản này.

Giá là số nguyên VND từ 0 đến 100.000.000 mỗi vé. Có thể thấp hoặc cao hơn giá niêm yết. Giá 0 là miễn phí, cần kiểm tra trước khi chốt. Bản này không chặn giá dưới vốn; quản trị tự quyết định mức bán. Chọn số lượng trước để sửa giá cho nhóm đang mua.

Tổng giỏ, số tiền thu thủ công và số tiền gửi cổng thanh toán dùng giá thực bán. Đơn chốt lưu originalUnitPrice là giá theo lịch tại thời điểm bán, unitPrice là giá thực bán, số lượng và thành tiền. Thao tác có nhật ký pos.price-override kèm quản trị tạo đơn. Không đổi bảng giá sản phẩm, giá vốn, số vé hay lịch bán; đơn cũ không được tính lại.

Giá riêng được giữ khi tăng/giảm số lượng trong cùng dòng giỏ. Khi bỏ hết một nhóm, không gửi giá nhóm đó trong yêu cầu đặt; xóa dòng giỏ sẽ bỏ giá riêng của dòng. Trước khi chốt luôn kiểm tra tổng tiền mới và chỉ xác nhận đã thu khi đã thực nhận đủ tiền. Giỏ nhiều gói dùng cùng kiểm tra giá phía server và chống tạo trùng như trước.
