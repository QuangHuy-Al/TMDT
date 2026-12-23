# Roast & Leaf — Backend D1

Spring Boot và PostgreSQL xử lý luồng mua hộp đầu. Flyway tạo schema, dữ liệu 60 SKU và hai phiên bản chu kỳ cho mỗi gói.

## Chạy kiểm thử local

Cần Java 21 trở lên, Maven, Node.js và PostgreSQL. Tạo hai database trống cho ứng dụng và kiểm thử, ví dụ `d1_checkout` và `d1_test`. Mỗi database có thể dùng cùng máy PostgreSQL.

Chạy các lệnh PowerShell sau từ thư mục `backend`.

```powershell
$env:SPRING_DATASOURCE_URL = 'jdbc:postgresql://127.0.0.1:55432/d1_checkout'
$env:SPRING_DATASOURCE_USERNAME = 'd1_local'
$env:D1_TEST_DATASOURCE_URL = 'jdbc:postgresql://127.0.0.1:55432/d1_test'
$env:D1_TEST_DATASOURCE_USERNAME = 'd1_local'
mvn verify
```

Đặt thêm `SPRING_DATASOURCE_PASSWORD` và `D1_TEST_DATASOURCE_PASSWORD` nếu database yêu cầu. Bộ kiểm thử ghi dữ liệu test vào database `d1_test`.

Cho Spring Boot và cổng thử nghiệm local dùng cùng mã merchant và khóa test. Khóa này dành cho local, độc lập với tài khoản VNPAY Sandbox.

```powershell
$env:VNPAY_TMN_CODE = 'D1LOCAL1'
$env:VNPAY_HASH_SECRET = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$env:VNPAY_PAY_URL = 'http://127.0.0.1:8090/paymentv2/vpcpay.html'
$env:VNPAY_RETURN_URL = 'http://127.0.0.1:3000/checkout/result'
$env:D1_STOREFRONT_URL = 'http://127.0.0.1:3000'
```

Chạy hai lệnh trong các tiến trình kế thừa cùng biến môi trường.

```powershell
java -jar target/d1-backend-0.1.0-SNAPSHOT.jar --spring.profiles.active=local
node src/test/vnpay-local.mjs
```

Profile `local` bật cookie HTTP cho loopback, cổng thanh toán thử nghiệm loopback và tọa độ mẫu khi không cấu hình Goong. Dùng địa chỉ bắt đầu bằng `123 Lê Lợi` để kiểm thử Vùng A, `456 Võ Văn Kiệt` cho Vùng B, hoặc `1 đường test ngoài vùng` cho trường hợp bị từ chối.

Từ `frontend/web`, chạy Next.js cùng origin qua rewrite.

```powershell
$env:BACKEND_API_URL = 'http://127.0.0.1:8080'
$env:NEXT_PUBLIC_CHECKOUT_MODE = 'api'
$env:NEXT_PUBLIC_SITE_URL = 'http://127.0.0.1:3000'
npm run build
npm run start -- --hostname 127.0.0.1 --port 3000
```

Mở storefront, chọn gói cà phê 240.000 đ với phin 45.000 đ, rồi đăng ký tài khoản thử và thêm địa chỉ Vùng A. Giá hộp đầu của tài khoản mới là 185.000 đ. Ở cổng thử nghiệm, chọn **Quay về trước IPN thành công** để thấy trạng thái **Đang xác minh** rồi **Thanh toán thành công**. Kiểm tra đơn, tải PDF và mở trang tra cứu QR.

## Kiểm thử gia hạn tự động

Giữ nguyên cấu hình IPN local ở trên, rồi chạy backend với hai profile.

```powershell
java -jar target/d1-backend-0.1.0-SNAPSHOT.jar --spring.profiles.active=local,demo
```

Mua hộp đầu với một tài khoản mới và mở **Xem lịch sử thuê bao** trên trang thanh toán thành công. Profile `demo` cấp phương thức `RECOVER_ON_RETRY` cho thuê bao mới. Quartz chốt kỳ gia hạn đầu sau khoảng một phút. Lịch sử hiện **D0 · Thất bại**, sau đó hiện **D+2 · Thành công** khoảng một phút sau D0. Kỳ gia hạn của gói cà phê Vùng A thu 260.000 đ. Kiểm tra kỳ này có hai lần thu, một khoản được ghi nhận, một đơn giao và một PDF.

Có thể chỉnh thời gian chờ demo bằng `D1_DEMO_FIRST_CUTOFF_DELAY`, `D1_DEMO_D2_DELAY`, `D1_DEMO_D5_DELAY` và `D1_DEMO_SCAN_INTERVAL`. Mặc định ngoài profile demo, mốc chốt là 09:00 UTC+7 trước ngày giao hai ngày. Các mốc thử lại tự động tính từ lần thu D0 sau khi giữ được hàng. Flyway tạo bảng Quartz trong PostgreSQL và dữ liệu kỳ lưu thời điểm cần xử lý tiếp theo.

## Dashboard PostgreSQL

Tạo tài khoản đọc `d1_report` trong PostgreSQL bằng tài khoản có quyền tạo role trước khi chạy Flyway. Với cluster local dùng xác thực loopback, có thể tạo như dưới đây. Khi dùng môi trường có xác thực mật khẩu, cấp mật khẩu qua công cụ quản trị và đặt `D1_REPORT_DATASOURCE_PASSWORD` trong môi trường backend.

```sql
CREATE ROLE d1_report LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
```

Nếu đã chạy migration V6 trước khi tạo role, chủ schema chạy hai lệnh sau trên cơ sở dữ liệu tương ứng. Dashboard mặc định dùng URL JDBC của ứng dụng với tài khoản đọc riêng. Có thể đặt URL hoặc tên đăng nhập qua `D1_REPORT_DATASOURCE_URL` và `D1_REPORT_DATASOURCE_USERNAME`.

```sql
GRANT USAGE ON SCHEMA reporting TO d1_report;
GRANT SELECT ON ALL TABLES IN SCHEMA reporting TO d1_report;
```

Trong cơ sở dữ liệu local, cấp vai trò `ADMIN` cho một tài khoản thử đã đăng ký bằng SQL dưới đây, thay email bằng tài khoản thử của bạn. Sau đó mở `/admin/dashboard` và đăng nhập tài khoản đó. Các API báo cáo và API hồ sơ quản trị đều kiểm vai trò trên phiên Spring Security.

```sql
UPDATE app_user SET role = 'ADMIN' WHERE email_normalized = 'admin-demo@example.test';
```

Chọn khoảng ngày chứa lần thanh toán gia hạn theo UTC+7. Trong **Gia hạn**, mở **Xem thuê bao phục hồi**, chọn thuê bao và **Kỳ #2 · Gia hạn**. Hồ sơ kỳ hiển thị hai lần thử. **Mở đơn giao** giữ phân đoạn gia hạn, nên danh sách của ca thử chỉ có đơn gia hạn. Các tháng chưa đủ cửa sổ quan sát và chiến dịch chưa nhập chi phí có trạng thái riêng trên báo cáo CAC/LTV.

## Kết nối VNPAY Sandbox

Đặt `VNPAY_TMN_CODE` và `VNPAY_HASH_SECRET` từ tài khoản merchant Sandbox ở backend. `VNPAY_PAY_URL` mặc định là cổng Sandbox 2.1.0. Đặt `VNPAY_RETURN_URL` tới trang `/checkout/result` trên frontend, và đăng ký URL công khai của backend ở đường dẫn `/api/payments/vnpay/ipn` với VNPAY. IPN là thao tác xác nhận kỳ thanh toán, còn trang kết quả đọc trạng thái của lần thu qua API.

Đặt `D1_BIND_ADDRESS=0.0.0.0` trên hosting, trỏ datasource vào PostgreSQL, dùng HTTPS và chạy ngoài profile `local`. `GOONG_API_KEY` giữ tại backend. Có thể đặt `D1_INVOICE_FONT` tới file TTF hỗ trợ tiếng Việt để PDF giữ dấu. Nếu thiếu font, PDF dùng bản chữ Latin có thể đọc và QR vẫn trỏ tới URL xác minh công khai.

[Tài liệu tích hợp VNPAY 2.1.0](https://sandbox.vnpayment.vn/apis/docs/chuyen-doi-thuat-toan/changeTypeHash.html)

## Phạm vi hiện tại

Backend đã xử lý phiên và CSRF, danh mục/gói/phụ kiện, địa chỉ, checkout, giữ và trả hàng, ưu đãi hộp đầu, tạo URL VNPAY, IPN, đơn, chứng từ PDF và tra cứu QR. Sau IPN hợp lệ, backend cấp phương thức gia hạn mô phỏng cho Quartz. Lịch sử thuê bao hiển thị các kỳ và lần thu, hỗ trợ đổi phương thức mô phỏng và xếp lịch thử lại trong thời hạn quá hạn.

Worker gửi email, các thao tác tạm dừng hoặc đổi gói, nhập chi phí và cập nhật trạng thái giao từ vận hành, cùng xử lý quyết định giao bù hoặc hoàn tiền là các phần tiếp theo. Dashboard đọc dữ liệu đã ghi nhận trong PostgreSQL. Khi IPN đến muộn, hệ thống lưu hồ sơ chờ đối soát và khóa thu lại.
