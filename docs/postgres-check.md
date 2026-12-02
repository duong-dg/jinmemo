# Kiểm tra truy vấn PostgreSQL

Trong **Báo cáo → Kiểm tra báo cáo → Kiểm tra ngay**, quản trị viên kiểm tra 6 truy vấn đang được dùng bởi báo cáo và đánh giá. Endpoint `/api/v1/admin/reports/health` yêu cầu đăng nhập admin, không lưu đệm và không trả dữ liệu đơn / khách hoặc chi tiết kết nối.

Kiểm tra dùng `EXPLAIN` (không có `ANALYZE`) trong `BEGIN READ ONLY`, giới hạn mỗi truy vấn 3 giây và thời gian chờ khóa 1 giây. Mỗi truy vấn có savepoint; lỗi ở một mục không bỏ qua các mục còn lại. Kết thúc luôn rollback, không chạy khởi tạo schema, không ghi đơn và không xuất nội dung plan. Các câu SQL dùng chung với dịch vụ thật để tránh bộ kiểm tra và chức năng chạy hai phiên bản khác nhau.

Có thể chạy trực tiếp trên Ubuntu sau khi đã cập nhật image:

```bash
docker compose exec -T api npm run check:postgres --workspace @jinmemo/api
```

Lệnh dùng `DATABASE_URL` sẵn trong container, không cần dán mật khẩu ra terminal. Mỗi mục in `OK` hoặc `FAIL` cùng mã lỗi an toàn. Mã thoát 0 khi tất cả đạt, 1 nếu có lỗi. `42883` thường liên quan kiểu dữ liệu / toán tử / hàm; `42P01` thiếu bảng; `42703` thiếu cột; `57014` hết thời gian. Kết quả đạt xác nhận truy vấn được PostgreSQL lập kế hoạch, không xác nhận tiền thu / hoàn đã đối soát đúng hay dịch vụ bên ngoài sẵn sàng.

Không tự chạy công cụ này trên mỗi lượt truy cập website. Chỉ chạy theo yêu cầu quản trị hoặc khi cập nhật / chẩn đoán sự cố.
