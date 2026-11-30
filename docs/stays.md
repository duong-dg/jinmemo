# Booking phòng và phân hệ tùy chọn

## Bật và thiết lập

Cài đặt → Phân hệ website điều khiển Quà lưu niệm và Booking phòng. Tắt ẩn menu, dừng nhận đơn mới nhưng giữ dữ liệu và tra cứu đơn cũ. Booking mặc định tắt; quà lưu niệm giữ trạng thái cũ khi nâng cấp.

Booking phòng → Cơ sở & loại phòng: tạo cơ sở Việt/Anh, địa chỉ, Maps, ảnh, chính sách, giờ nhận/trả; tạo phòng với sức chứa, giá và tồn mỗi đêm. Xuất bản sau khi nhập đủ thông tin.

Lịch giá cho phép áp dụng cùng lúc nhiều phòng theo khoảng ngày và thứ. Từng trường giá/tồn/khóa/ưu đãi lấy quy tắc ưu tiên cao nhất; hòa thì khoảng ngắn hơn rồi dòng mới hơn. Đêm trả phòng không tính tiền. Giới hạn bán để trống không giới hạn năm. Lịch tồn dưới form phản ánh dữ liệu đã lưu.

Voucher phòng độc lập với voucher vé: giảm phần trăm hoặc số tiền, giới hạn cơ sở, ngày đặt/ngày nhận, số đêm, số lượt và cộng dồn ưu đãi.

## Dùng chung điểm đến với vé

Trong Cơ sở & loại phòng → Thông tin cơ sở, chọn Điểm đến dùng chung từ cây điểm đến của Vé & tour. Tên Việt/Anh lấy từ danh sách chung; sửa bản dịch một lần tại Điểm đến. Địa chỉ khách sạn và Google Maps vẫn nhập riêng. Cơ sở cũ có thể giữ tên nhập trước hoặc chọn liên kết khi sửa; không tự đoán điểm đến theo tên giống nhau.

Sau khi liên kết, tên điểm đến trên cơ sở và website theo danh sách mới nhất. Không sửa nội dung, địa chỉ hay giá/trạng thái của đơn đã lưu. Không lưu trữ được điểm đến còn cơ sở đang liên kết; chuyển điểm đến của cơ sở trước. Không chọn điểm đến hoặc cấp cha đã lưu trữ.

## Tìm phòng bằng nút tìm kiếm

Trang danh sách lưu trú chỉ gọi API tìm phòng khi bấm Tìm phòng hoặc nhấn Enter trong form. Vừa mở trang hiển thị danh mục và giá cơ bản, không tự truy vấn tồn phòng. Sửa tên, ngày hoặc số khách chưa gửi truy vấn; kết quả và link Xem phòng vẫn dùng bộ lọc đã tìm, có nhắc bấm tìm khi đang sửa bộ lọc. Bấm tìm lại với cùng lựa chọn sẽ kiểm tra lại tồn; Thử lại dùng yêu cầu tìm trước đó. Trong trang chi tiết, giá/tồn từng loại phòng vẫn kiểm tra khi thay đổi lịch để tránh đặt nhầm.

## Giữ bộ lọc tìm phòng trên URL

Sau khi bấm Tìm phòng, URL lưu các bộ lọc công khai: tên/điểm đến đang tìm, ngày nhận/trả, số phòng và số khách. Quay lại danh sách hoặc mở link sẽ điền lại form; bấm Tìm phòng để kiểm tra giá và tồn hiện tại. Không lưu giá cũ hay tự tạo giữ chỗ. Chữ đang gõ nhưng chưa bấm tìm không thay URL.

Link không kèm email, số điện thoại hoặc khóa tra cứu. Giá trị URL không hợp lệ được chuẩn hóa theo giới hạn form, ngày đã qua chuyển về ngày hợp lệ. Chỉ có bộ lọc được nhận diện mới điền vào form.

## So sánh giá và phòng trống theo kỳ nghỉ

Trong trang chi tiết cơ sở, từng loại phòng hiện **tổng tiền cho toàn bộ ngày và số phòng đang chọn**, đã tính ưu đãi phòng. Có giá gốc gạch ngang khi được giảm. Chưa tính voucher phòng; nếu đã áp mã, thẻ ghi rõ Chưa áp voucher. Tổng sau voucher và giá từng đêm xem ở khung Lịch nghỉ của bạn.

Đổi ngày, số phòng hoặc số khách sẽ kiểm tra lại mọi loại phòng đang mở bán. Loại không đủ sức chứa, không nhận trẻ em, có đêm khóa bán/hết phòng hoặc chưa có giá cho toàn kỳ sẽ hiện lý do và tắt nút chọn. Giữ nguyên loại khách đang chọn, không tự đổi sang loại khác hoặc tự tăng số phòng. Sửa ngày hoặc số khách trong khung đặt phòng để thử lại.

Dữ liệu tự cập nhật khoảng 60 giây khi trang đang hiển thị; có nút Cập nhật giá & phòng để lấy lại ngay. Sau mỗi lần kiểm tra các thẻ, khung báo giá loại đang chọn cũng được kiểm tra lại, gồm voucher đã áp. Khi đang gửi đơn, chờ kết quả yêu cầu trước hoặc mở form khách, tạm dừng kiểm tra nền. Kết quả của lịch cũ không được hiển thị dưới lịch mới; mất kết nối báo chưa kiểm tra được thay vì dùng giá cơ bản làm tổng kỳ nghỉ.

API lấy loại phòng và số phòng đã giữ bằng một lần đọc danh sách đặt chỗ của cơ sở, kiểm tra đủ tất cả các đêm, không trả giá vốn, ghi chú lịch hay thông tin khách. Tìm kiếm cơ sở dùng cùng quy tắc tình trạng và giá. Xem phòng trống không tạo giữ chỗ mới; chỉ tạo đơn thành công mới giữ tồn. Báo giá và tạo đơn vẫn kiểm tra lại; một loại vừa hết phòng sau lúc xem sẽ bị chặn.

## Gợi ý phòng phù hợp cho đoàn

Khi số khách vượt sức chứa, thẻ phòng có thể đề xuất số phòng tối thiểu và tổng tiền cho cả kỳ nghỉ. Server kiểm tra lại sức chứa người lớn/trẻ em, giới hạn 20 phòng, lịch giá, khóa bán và số phòng còn lại trong tất cả các đêm trước khi đưa ra gợi ý. Không đề xuất loại không nhận trẻ em khi đoàn có trẻ em hoặc số phòng đề xuất không đủ tồn.

Bấm Chọn N phòng mới cập nhật loại phòng và số phòng; giữ nguyên ngày, số người lớn/trẻ em rồi báo giá lại. Không tự đặt đơn, tự thêm khách hay thanh toán. Tổng gợi ý chưa áp voucher; khung báo giá bên cạnh tiếp tục kiểm tra voucher hiện tại. Trong các loại đã phù hợp với số phòng đang chọn, một loại có tổng tiền thấp nhất được đánh dấu Giá thấp nhất phù hợp; đây là so sánh giá tại cơ sở đang xem, chưa tính voucher, không phải xếp hạng chất lượng hay giá thấp nhất thị trường.

## Luồng đơn và tiền

Khách chọn phòng/ngày/số khách → báo tổng từng đêm → điền liên hệ và chọn phương thức → tạo đơn JH. Tồn được khóa và kiểm tra toàn bộ kỳ ở khi tạo, yêu cầu lặp không tạo hai đơn. Online chưa trả giữ 30 phút; đơn trả sau giữ đến khi admin xử lý. Đơn xác nhận hoặc đã thu tiền không tự hết hạn. Không nhận đơn thì hủy để trả tồn.

Tiếp nhận, xác nhận phòng và thanh toán là ba việc riêng. Chỉ nhận phòng sau khi đã ghi thu. Chuyển khoản/cash ghi thu tại admin hoặc dùng các cổng LIVE đang bật; callback kiểm tra số tiền và ghi nhận một lần. Tiền về sau hết giữ phòng vào đối soát, không tự hồi sinh đơn. Hủy không tự gửi tiền hoàn; sổ Hoàn tiền dùng ghi nhận khoản hoàn thực tế.

Email đi qua hàng đợi SMTP; thất bại thử lại tối đa 5 lần. Chi tiết đơn có lịch sử và gửi lại. Link khách chứa khóa riêng, không chia sẻ công khai. Tắt phân hệ không chặn tra cứu hoặc xử lý khoản tiền đã phát sinh.

## Tạo đặt phòng thủ công trong admin

Trong Booking phòng → Đơn đặt phòng, bấm **Tạo đặt phòng**. Chọn cơ sở đang xuất bản, loại phòng, ngày nhận/trả, số phòng và số khách. Có thể chọn ngôn ngữ email Việt/Anh và voucher phòng. Bấm **Kiểm tra giá & phòng trống**, rồi điền người đặt, email, điện thoại, yêu cầu và phương thức thanh toán đang bật. Đổi lịch, loại phòng, số khách hoặc voucher sẽ yêu cầu báo giá lại.

Tạo thành công nhận mã JH và danh sách lọc theo mã mới. Đơn ở trạng thái Chờ xác nhận; email tiếp nhận qua cùng hàng đợi SMTP như website. Mở Xử lý để nhập mã khách sạn/hướng dẫn và chuyển Đã xác nhận, hệ thống mới xếp email xác nhận phòng. Ghi thu tiền và in phiếu dùng các nút hiện có. Chọn tiền mặt hoặc chuyển khoản khi tạo không tự ghi nhận đã trả tiền.

Admin dùng cùng bảng giá, sức chứa, lịch khóa, voucher và kiểm tra tồn mọi đêm như website. Booking phải đang bật; bản này không tạo phòng ngoài tồn hay đổi giá khách sạn tùy ý. Đơn ghi nhật ký người tạo; không ảnh hưởng các đơn đã có. Nhân viên POS/CTV không được truy cập endpoint tạo booking admin.

Khi lỗi mạng/chưa rõ kết quả, giữ form và dùng Kiểm tra yêu cầu vừa gửi để gửi đúng mã yêu cầu, không tạo thêm. Form bị khóa sửa cho đến khi biết kết quả; không tải lại hoặc rời trang lúc chưa rõ đơn đã được tạo chưa. Nếu đã rời trang, kiểm tra danh sách đơn trước khi tạo lại. Yêu cầu cũ chỉ được phát lại trong cùng nguồn admin/người tạo, không dùng để tạo lại từ website.

## Mã xác nhận khách sạn và hướng dẫn nhận phòng

Mở **Đơn đặt phòng → Xử lý → Xác nhận của khách sạn**. Nhập **Mã xác nhận khách sạn** khi đối tác có mã riêng (tùy chọn), hướng dẫn nhận phòng Việt/Anh, rồi chọn trạng thái Đã xác nhận và lưu. Ghi chú nội bộ có ô riêng; không nhập thông tin muốn gửi khách vào ô này.

Có thể lưu mã/hướng dẫn khi đơn còn chờ để chuẩn bị, nhưng khách chưa thấy các nội dung này. Sau khi xác nhận, mã và hướng dẫn xuất hiện trong tra cứu riêng và email trạng thái/nhắc nhận phòng. Trang tra cứu chọn Việt/Anh theo ngôn ngữ trang; email theo ngôn ngữ đơn, thiếu bản Anh sẽ dùng hướng dẫn Việt. Lưu thời điểm xác nhận đầu tiên; sửa mã/hướng dẫn sau đó không đổi mốc này. Đơn hủy/hết hạn không hiện lại thông tin nhận phòng trong tra cứu/email. Lịch sử admin vẫn giữ mã đã nhập.

Sửa riêng ghi chú nội bộ không gửi email khách. Lưu hoàn toàn giống dữ liệu hiện tại không tăng phiên bản hoặc tạo email. Thay đổi trạng thái hoặc nội dung nhận phòng đã công bố sẽ xếp email cập nhật vào hàng đợi. Gửi lại email vẫn theo trạng thái mới nhất; một thư chờ xác nhận cũ không gửi hướng dẫn nhận phòng sau khi đơn đã hủy.

Không tự sao chép mã cũ từ ghi chú nội bộ sang ô khách nhìn thấy. Nếu trước đây nhập mã trong ghi chú, bạn cần kiểm tra và điền lại vào ô riêng. Yêu cầu từ bản giao diện cũ không có các ô mới sẽ giữ dữ liệu mới đã lưu. Mã xác nhận không tự ghi nhận thu tiền, đổi giá hay thay trạng thái thanh toán.

## Tra cứu riêng và đổi đơn

Trang tra cứu kiểm tra định dạng mã JH và khóa/link riêng trước khi khôi phục thông tin từ trình duyệt. Link riêng bị thiếu hoặc sai khóa không tự chuyển sang đơn khác đã lưu trong phiên thanh toán. Kết quả tra cứu được gắn với cả mã đơn và thông tin xác thực, không chỉ mã đơn.

Khi đổi link hoặc thông tin tra cứu, bỏ kết quả cũ trong lúc tải. Nếu server từ chối quyền hoặc không còn tìm được đơn, ẩn thông tin đơn, nút in và phần thanh toán cũ. Lỗi mạng tạm thời vẫn báo để khách thử lại. Form tra cứu nhận mã viết thường, chuẩn hóa mã/email trước khi gửi. Các thay đổi này không sửa đơn hoặc trạng thái thanh toán.

## Nhật ký xử lý đơn phòng

Mở **Đơn đặt phòng → Xử lý → Nhật ký xử lý**. Bảng có thời gian theo Việt Nam, thao tác và email quản trị viên; giao dịch tự động hiện tên cổng thanh toán. Dùng Mới hơn / Cũ hơn để xem 20 thao tác mỗi trang, hoặc Làm mới nhật ký để lấy dữ liệu hiện tại. Chỉ tải khi mở mục này, không tải toàn bộ lịch sử cùng danh sách đơn.

Các thay đổi mới ghi riêng xác nhận phòng, nhận phòng, hoàn tất, hủy, sửa mã/hướng dẫn nhận phòng và sửa ghi chú nội bộ. Một lần lưu đổi nhiều phần sẽ có từng dòng tương ứng. Ghi thu, đối soát và yêu cầu gửi lại email dùng nhật ký hiện có. Lưu không đổi gì, yêu cầu lỗi/xung đột, ghi thu hoặc gửi lại cùng mã yêu cầu không tạo thêm dòng trùng.

Thời điểm tiếp nhận hiển thị riêng từ dữ liệu đơn. Thao tác cũ chỉ có nhãn Cập nhật đơn (nhật ký cũ); không suy ngược trạng thái hoặc bịa người xử lý. Tài khoản cũ không còn tra được và hệ thống không xác định hiện nhãn chung. Nhật ký này không phải lịch giao email thành công hay lịch sử hoàn tiền; xem các mục chuyên biệt tương ứng. Hết hạn giữ phòng tự động không có mốc thao tác quản trị trong bảng này.

Chỉ admin được đọc. Bảng không kèm nội dung ghi chú, mã giao dịch, thông tin khách, khóa tra cứu hoặc mã định danh nội bộ của người xử lý. Xem nhật ký không cập nhật trạng thái, tính lại giá, ghi thu hay gửi email. Các giá trị đơn cũ giữ nguyên.

## In phiếu xác nhận / lưu PDF

Trong **Đơn đặt phòng → Xử lý**, bấm **Xem / in xác nhận phòng**. Người đặt cũng có nút này trong trang tra cứu riêng. Chỉ mở phiếu cho đơn đã xác nhận, đang ở hoặc hoàn tất; chưa xác nhận/hủy/hết hạn bị chặn ở cả giao diện và API.

Mở xem trước để chọn Việt/Anh và kiểm tra thông tin. Bấm **In / Lưu PDF**, rồi chọn máy in hoặc Save as PDF trong hộp thoại của trình duyệt. Mẫu A4 có thương hiệu JinMemo, mã đơn/mã xác nhận khách sạn, địa chỉ, ngày/giờ nhận trả, phòng/số khách, khách liên hệ, hướng dẫn, chính sách, giá trị đơn và trạng thái thanh toán. Không kèm giá vốn, ghi chú nội bộ, mã giao dịch ngân hàng, khóa tra cứu hoặc QR cấp quyền tra cứu.

Mỗi lần mở và mỗi lần bấm nút in đều lấy trạng thái/dữ liệu mới từ server. Nếu đơn vừa thay đổi, cập nhật bản xem trước và yêu cầu kiểm tra rồi bấm in lại. Nếu đã hủy hoặc mất quyền tra cứu, đóng bản xem trước và báo lỗi. Giá và thông tin lưu trú lấy từ đơn đã lưu, không áp bảng giá hiện tại. Phiếu chưa thanh toán ghi rõ Chưa thanh toán.

Trong lúc mở hộp thoại in, bỏ query/hash khỏi URL trang và đặt tiêu đề file theo mã đơn để đầu/chân trang in của trình duyệt không chứa khóa truy cập. Sau khi in/hủy in hoặc đóng xem trước, khôi phục đường dẫn cũ khi người dùng còn ở trang đó. Nội dung in tách riêng khỏi trang admin/tra cứu. Đây là mẫu in bằng trình duyệt, chưa có PDF đính kèm email tự động.

## Thêm lịch lưu trú trên điện thoại

Trang tra cứu riêng có nút **Thêm lịch lưu trú** cho đơn đã xác nhận hoặc đang ở. Bấm nút để tải file .ics, rồi mở/import bằng ứng dụng lịch hỗ trợ định dạng này. Trước khi tạo file, hệ thống lấy xác nhận mới nhất bằng quyền tra cứu hiện tại; đơn hủy/hết hạn/chưa xác nhận hoặc không còn quyền bị chặn.

Sự kiện kéo dài từ giờ nhận phòng đến giờ trả phòng, lưu mốc UTC tương ứng giờ Việt Nam để ứng dụng lịch tự hiển thị theo múi giờ thiết bị. Nội dung có tên, địa chỉ, loại phòng, mã đơn và mã khách sạn khi có; không có email, điện thoại, ghi chú nội bộ, giá vốn, khóa tra cứu hay liên kết cấp quyền. Hỗ trợ nhãn Việt/Anh theo trang tra cứu.

Đây là file tải về, không kết nối tài khoản lịch và không tự tạo nhắc báo. Lịch đã lưu không tự đồng bộ khi đổi hoặc hủy đơn; khách cần kiểm tra trạng thái, xóa/cập nhật sự kiện trong ứng dụng lịch nếu cần. Tải lịch không ghi thu hoặc thay đổi đặt phòng.

## Theo dõi nhận / trả phòng

Đầu trang **Booking phòng → Đơn đặt phòng** có ngày theo dõi, nút Hôm nay/Ngày mai và bộ lọc cơ sở (kể cả cơ sở lưu trữ còn lịch sử đơn). Các ô số đếm là **số đơn**, tính trên toàn bộ dữ liệu của cơ sở đã chọn, độc lập với tìm kiếm, trạng thái và trang danh sách bên dưới. Bấm một ô sẽ chọn nhóm công việc và xóa bộ lọc tìm kiếm/trạng thái cũ.

- **Tất cả đơn:** toàn bộ lịch sử, gồm hủy/hết hạn; sắp theo ngày đặt mới nhất.
- **Chờ nhận phòng:** đơn PENDING hoặc CONFIRMED có ngày nhận đến ngày theo dõi, gồm quá hẹn; đơn quá hẹn lên trước.
- **Đang ở:** đơn đang CHECKED_IN theo trạng thái hiện tại, không suy ngược lịch sử theo ngày theo dõi.
- **Cần trả phòng:** đơn CHECKED_IN có ngày trả đến ngày theo dõi, gồm quá ngày trả.
- **Chờ xác nhận:** tất cả đơn PENDING hiện tại, gồm các ngày nhận sắp tới. Giữ chỗ online đã hết hạn được loại trước khi đếm.

Dòng quá ngày nhận/trả có nhãn riêng. Tìm được mã đơn, tên, điện thoại hoặc email, kể cả ký tự `%`/`_` theo nghĩa chữ thường. Khi đổi bộ lọc không dùng lại kết quả cũ dưới nhãn mới. Danh sách tự cập nhật 30 giây khi trang đang hiển thị và chưa mở chi tiết xử lý. Đây là bảng theo dõi; không tự đổi trạng thái, ghi thu, hủy hay trả tồn. Mở **Xử lý** để thực hiện nghiệp vụ hiện có.

## Xuất danh sách để mở bằng Excel

Tại **Đơn đặt phòng**, chọn cơ sở, nhóm công việc/ngày theo dõi, trạng thái và từ khóa rồi bấm **Xuất CSV (Excel)**. Từ khóa chỉ có hiệu lực sau khi bấm Tìm; xuất theo bộ lọc đã áp dụng, không theo chữ đang gõ dở. File gồm toàn bộ các trang, sắp xếp như danh sách. Ý nghĩa ngày theo dõi giữ nguyên: Tất cả đơn/Đang ở/Chờ xác nhận không trở thành bộ lọc ngày tạo đơn.

Mặc định xuất thông tin đặt phòng, mã xác nhận khách sạn đã công bố (nếu đơn còn xác nhận/đang ở/hoàn tất), khách liên hệ, ghi chú khách, giá trị đơn và trạng thái; không có giá vốn, lãi hay ghi chú nội bộ/mã xác nhận nội bộ. Tích **Kèm giá vốn và lãi gộp dự kiến** để thêm tiền đã ghi thu, giá vốn đã chốt và lãi dự kiến. Giá trị lấy từ đơn đã lưu; không tra bảng giá mới. Thiếu giá vốn để trống số và ghi Chưa đủ giá vốn; giá vốn 0 vẫn xuất 0. Đơn hủy/hết hạn không có lãi dự kiến. Khoản đã ghi thu/lãi chưa trừ hoàn tiền, phí cổng và vận hành.

CSV UTF-8 có dấu BOM để Excel nhận tiếng Việt, giữ số 0 đầu điện thoại, thoát công thức trong nội dung khách nhập và giữ lỗ dưới dạng số âm có thể cộng tổng. Giới hạn 5.000 đơn/lần; vượt giới hạn sẽ báo thu hẹp bộ lọc, không xuất thiếu âm thầm. Mỗi lần tạo file thành công có nhật ký quản trị. File chứa thông tin khách hàng, chỉ lưu/chia sẻ đúng người cần xử lý; không chứa mật khẩu, khóa tra cứu hay khóa cổng thanh toán.

## Giá vốn và lãi gộp dự kiến

Tại **Cơ sở & loại phòng → Loại phòng & giá**, nhập giá vốn cho một phòng/một đêm khi đã có giá từ đối tác. Để trống nghĩa là chưa có giá vốn; chỉ nhập 0 khi thực sự không có chi phí mua phòng. Trong **Lịch giá & tồn**, chọn nhiều phòng và nhập giá vốn riêng theo khoảng ngày/thứ. Các quy tắc ưu tiên giống giá bán; chọn “Chưa có giá vốn” để đánh dấu một giai đoạn chưa được đối tác báo giá.

Mỗi đơn mới lưu giá vốn từng đêm ngay lúc tạo. Đổi giá vốn phòng/lịch sau đó không tính lại đơn đã có. Đơn cũ chưa lưu giá vốn vẫn hiện “Chưa đủ giá vốn”; không lấy giá hiện tại để suy ngược.

Tại **Đơn đặt phòng → Giá vốn & lãi gộp phòng**, chọn khoảng ngày tạo đơn (giờ Việt Nam, tối đa 366 ngày). Báo cáo tính trên tất cả đơn trong kỳ, độc lập với bộ lọc và phân trang danh sách. Lãi gộp dự kiến = giá trị đơn sau ưu đãi − giá vốn đã chốt. Loại đơn hủy/hết hạn và đơn chưa đủ giá vốn khỏi phép tính lãi; báo riêng số đơn thiếu giá vốn. Đây không phải lợi nhuận đã thu: chưa trừ hoàn tiền, phí cổng thanh toán và chi phí vận hành. Mở chi tiết đơn để xem giá vốn từng đêm. Giá vốn và báo cáo chỉ dành cho admin, không xuất hiện trong báo giá, tra cứu hay email của khách.

## Nhắc lịch nhận phòng qua email

Mở **Booking phòng → Đơn đặt phòng → Email nhắc lịch nhận phòng**. Mặc định tắt; chọn nhắc trước 1–7 ngày, giờ gửi 06:00–20:00 theo Việt Nam và bấm Lưu nhắc lịch. Cần bật và kiểm tra SMTP. Thiết lập này độc lập với việc tắt nhận đơn mới của phân hệ.

API kiểm tra khoảng mỗi phút khi SMTP đang bật. Sau giờ đã chọn, xếp email cho các đơn **đã xác nhận phòng** có ngày nhận đủ điều kiện trong ngày đó. Mỗi đơn/ngày nhận có một mục nhắc; không tạo thêm khi quét lại hoặc khởi động lại. Không gửi bù cho ngày nhắc đã qua. Khách đặt hoặc được xác nhận sau ngày nhắc sẽ không tự nhận nhắc muộn.

Trước mỗi lần gửi/thử lại, kiểm tra trạng thái và ngày nhận hiện tại. Đơn hủy, hết hạn, đã nhận/hoàn tất hoặc đã đến ngày nhận được đánh dấu Bỏ qua. Nếu tắt nhắc khi email đang chờ, giữ chờ để kiểm tra lại sau 5 phút; chỉ gửi khi bật lại và vẫn còn trước ngày nhận. Đổi lịch sang giờ/ngày muộn hơn sẽ dời lần thử tiếp theo, không tiêu hao số lần thử SMTP. SMTP lỗi thử lại tối đa 5 lần; nếu đến ngày nhận trước lúc thành công thì bỏ qua.

Email dùng Việt/Anh theo ngôn ngữ đơn, có địa chỉ, giờ nhận/trả, thông tin phòng và link tra cứu riêng; không kèm giá vốn hay ghi chú nội bộ. Email nhắc gửi cho người đặt, không gửi bản sao đến danh sách thông báo booking. Xem tại **Xử lý đơn → Lịch sử email**, sự kiện Nhắc nhận phòng. Nút Gửi lại email cho khách hiện gửi thông tin trạng thái hiện tại, không tạo thêm email nhắc tự động.

Chống trùng bằng khóa hàng đợi; trường hợp máy chủ dừng sau khi SMTP đã nhận nhưng trước khi lưu kết quả vẫn có thể được thử gửi lại. Không cam kết giao email chính xác một lần từ đầu đến cuối.

## Phạm vi

Tồn nhập thủ công, không đồng bộ Booking.com/Airbnb. Booking dùng checkout riêng; giỏ vé/xe/quà hiện tại giữ nguyên. Chưa có POS/CTV bán phòng hay chính sách hủy tự động. Kiểm tra SMTP và một giao dịch thật trên môi trường triển khai trước khi mở bán.

## Cập nhật Ubuntu

Sao lưu trước, rồi trong thư mục JinMemo:

```sh
git pull --ff-only
docker compose up -d --build
docker compose ps
```

Schema bổ sung tự tạo khi API khởi động, không xóa cơ sở dữ liệu cũ. Vào Cài đặt → Phân hệ website bật module, tạo cơ sở thử và kiểm tra trên cả điện thoại/máy tính.
