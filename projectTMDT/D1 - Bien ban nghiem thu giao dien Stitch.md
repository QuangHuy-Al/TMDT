# D.1 – Biên bản rà soát giao diện Roast & Leaf

**Đề nghị nghiệm thu một phần.** Có thể dùng bộ nhận diện, bố cục và các thành phần chung để bắt đầu dựng giao diện. Giữ phần nghiệm thu luồng nghiệp vụ và bàn giao prototype ở trạng thái chờ sửa.

Đã kiểm tra [dự án Stitch](https://stitch.google.com/projects/11573841919932156514) gồm 22 khung màn hình và ấn phẩm cùng một bộ quy chuẩn thiết kế. Đối chiếu với [phân công giao diện](<./D1 - Phan cong thiet ke giao dien.docx>), [đặc tả nghiệp vụ](<./D1 - Dac ta chuc nang nghiep vu.docx>) và [ERD cùng hợp đồng API](<./D1 - ERD PostgreSQL va API.md>).

Đánh giá dựa trên nội dung hiển thị, kích thước, đích liên kết và thao tác thử trên bản chia sẻ. Một số khung gom nhiều tình huống để trình bày. Những tình huống đó cần có đường đi riêng trong prototype. Chưa kiểm chứng giao dịch thật, gửi thư, tạo tệp, quét mã QR hoặc tính toán từ cơ sở dữ liệu. Những phần ghi “chưa thấy” chỉ phản ánh bản được chia sẻ.

## 1. Những phần có thể giữ

| Hạng mục | Bằng chứng quan sát được |
|---|---|
| Nhận diện | Nâu cà phê, xanh lá, nền kem và chữ Be Vietnam Pro phù hợp sản phẩm. Khu quản trị dùng bảng, thẻ chỉ số và nhãn trạng thái dễ phân biệt. Có quy chuẩn màu, kiểu chữ, khoảng cách, nút, thẻ, tab và bảng. |
| Cách trình bày giá | Checkout ở hai cỡ khung đều tách 240.000 đ tiền hộp, 45.000 đ phụ kiện, 20.000 đ phí giao và 120.000 đ giảm giá. Tổng 185.000 đ, kỳ sau 260.000 đ. Nhánh đã dùng ưu đãi hiển thị 305.000 đ. Giỏ tạm chưa chạy đồng hồ. |
| Thuê bao | Có banner quá hạn, hạn tự hủy 14:35, hai nút xử lý, khóa đổi gói và tạm dừng. Lịch sử kỳ minh họa hai lần thu gắn một đơn, kỳ bỏ qua có lý do. |
| Phân tích | Có bộ lọc, Sankey, MRR, churn, phễu, CAC/LTV, kho và cảnh báo. Mẫu 3 lượt chuyển của 2 thuê bao khớp với danh sách 2 dòng. Tỷ lệ 8/125 = 6,4% đúng về số học. |
| Đối soát và ấn phẩm | Có hàng chờ, hai bước xác minh và quyết định, lý do, lịch giao mới, thời điểm khách đồng ý. Có bố cục chứng từ A4, trang tra cứu, email xác nhận và thư nông trại. |

## 2. Cần sửa trước khi duyệt hai luồng chính

| Mã | Màn hình và vấn đề | Điều kiện để duyệt lại |
|---|---|---|
| A1 | **Giỏ → checkout.** Giỏ ghi mỗi tháng, checkout lại là 2 tuần. Chi tiết gói nhắc chốt thứ Hai/thứ Năm. Quản trị ghi tháng bằng 30 ngày. | Giữ nguyên chu kỳ khách chọn. Giao hai tuần cách 14 ngày, giao tháng theo ngày neo. Chốt lúc 09:00 UTC+7 trước ngày giao 2 ngày. Hiện ngày thu và giao kế tiếp cụ thể trên cả hai cỡ checkout. |
| A2 | **SUB-001 và ORD-002.** Phía khách là hộp cà phê 2 tuần, quá hạn. Quản trị là gói Mix tháng, đang hoạt động. Người nhận, địa chỉ, thời điểm thu, lịch giao và thành phần cũng lệch. Khách thấy 240.000 đ + 20.000 đ phí, quản trị cộng hai SKU thành 260.000 đ. | Dùng chung một bộ dữ liệu cho cùng mã ở cùng thời điểm. Phân biệt giá gói, phí giao và tổng thu. Nếu cần minh họa nhiều tình huống, dùng mã riêng hoặc ghi rõ nhánh và thời điểm. Có thể dùng bộ mẫu ở mục 4. |
| A3 | **Quá hạn và gia hạn.** Banner đòi 260.000 đ nhưng lịch sử chỉ có kỳ đã trả hoặc bỏ qua. “Tiếp tục sớm” đang bật khi quá hạn. Hộp thoại đổi phương thức ghi VNPAY Token. Nhật ký demo D+2 đã chuyển sang quá hạn. | Hiện đúng kỳ còn nợ, các lần thu và hạn trả. Chỉ cho tiếp tục khi đang tạm dừng. Hộp đầu dùng VNPAY Sandbox, gia hạn dùng phương thức mô phỏng. Sau D+2 lỗi còn D+5. Chỉ mở 7 ngày quá hạn khi lần cuối được xác nhận thất bại. |
| A4 | **VNP12345.** Hồ sơ vẫn chờ quyết định, trong khi PDF đã có mã ORD-001 và email báo thành công lúc 10:43, trước mốc xác minh 10:45. Cùng hồ sơ còn hiện “Đang chờ hoàn tiền” bên cạnh hai nút quyết định. | Tách ca đến muộn khỏi ca thành công thông thường. Khi chưa áp dụng khoản thu, dùng mã giao dịch và mã kỳ. Chỉ phát hành đơn, PDF và email xác nhận đơn sau khi chấp nhận giao bù. Chờ hoàn thì khóa cả hai quyết định. Hoàn khoản chưa áp dụng không tạo đơn. |
| A5 | **Liên kết đơn và chứng từ.** “Mở đơn #ORD-001” và “Mở đơn #ORD-002” cùng trỏ đến mẫu chi tiết đang hiển thị ORD-002. Tại đó nút tải PDF và xác thực QR cùng trỏ đến trang QR công khai. | Trong prototype, mỗi nút mở đúng đơn và chứng từ cùng mã. Tách thao tác tải hoặc xem trước PDF của chủ đơn khỏi trang QR công khai. Nối đúng đích từ kết quả VNPAY, lịch sử, email và chi tiết đơn. |
| A6 | **Điện thoại và tương tác.** Trong luồng chính thấy cặp 390/1440 px ở trang đích và checkout. Trắc nghiệm, gói, giỏ, kết quả, thuê bao và chi tiết đơn mới thấy khung rộng. Một số liên kết quản trị và thư còn trỏ tới `#`. | Bổ sung khung 390 px cho các bước chính còn lại. Nối hai điểm bắt đầu ở mục 5. Không cần nhân đôi toàn bộ biến thể lỗi phụ. Cung cấp liên kết prototype chạy được để xác nhận điều hướng, bộ lọc và thao tác quay lại. |

## 3. Các điểm cần hoàn thiện khi bàn giao

| Nhóm | Việc cần làm |
|---|---|
| Trang đích, trắc nghiệm | Có nút tìm gu và xem gói. Hiện thấy bước 2/4 cùng thẻ kết quả. Bổ sung các bước còn lại, nhánh bỏ qua và trường hợp chưa khớp. Bỏ con số “Khớp 96%” nếu chưa có quy tắc tính. Đổi lời hứa “tạm dừng mọi lúc” cho khớp điều kiện khóa. |
| Danh mục và sản phẩm | Sửa 28 cà phê, 20 trà, 12 phụ kiện thành **30, 18, 12**. Bổ sung ô tìm kiếm, kết quả lọc, mẫu chi tiết một SKU dẫn về gói tương thích và thao tác bỏ phụ kiện tại giỏ. |
| Thanh toán | Tách lỗi địa chỉ ngoài vùng thành “Đổi địa chỉ” và lỗi định vị thành “Thử lại”. Thêm trạng thái chưa đồng ý gia hạn với nút trả tiền bị khóa. Gắn đồng hồ với phiên đã tạo. Bỏ lời hứa xử lý trong 2 giờ nếu nhóm chưa cam kết mốc này. |
| Hộp thoại thuê bao | Điền ngày hiệu lực thực tế cho từng thao tác, ô chọn ngày tạm dừng tối đa 60 ngày, ngày tự tiếp tục, ngày thu và giao tiếp theo. Khi tiếp tục, bảo đảm báo trước ít nhất 3 ngày. Thể hiện các trạng thái chờ hàng, đang xác minh, chờ đối soát, đã yêu cầu hủy và đã hủy. |
| Ngôn ngữ | Giao diện khách dùng “Đã thanh toán”, “Đang giao”, “Kỳ bị bỏ qua”. Đưa mã kỹ thuật như `skipReason`, `PAST_DUE`, `T3.8` và mã lỗi vào mô tả khung hoặc chú thích triển khai. |
| Dashboard | Đồng bộ giá gói cà phê 240.000 đ và trà 220.000 đ với trang đích. Bộ lọc quản trị đang dùng 185.000 và 210.000 đ. MRR lấy giá định kỳ, tách phí giao và giảm giá. Ghi rõ KPI nào là toàn hệ thống và KPI nào đang lọc. Thống nhất hai mốc cập nhật 17:20 và 18:20, giải thích phạm vi ngày của cảnh báo và bảng theo nhóm khách. |
| Churn, CAC/LTV | Tab “Theo chu kỳ” đang ghi 1 ca chờ đánh giá. Theo hợp đồng hiện tại, tab này dùng tập đầu tháng và số ca chờ bằng 0. Chuyển ví dụ chờ đánh giá sang tab “Theo kỳ đã trả”. Cho thấy cỡ mẫu riêng của CAC và LTV khi hai mẫu khác nhau. |
| Quản trị | Thêm bảng đơn dùng chung cho “Xem đơn” và vận hành. Danh sách thuê bao cần ngày chuyển gói. Nối “Xem nhật ký” sang chi tiết cảnh báo. Cảnh báo giao thất bại cần mở đơn tương ứng. Tách điều khiển demo khỏi màn vận hành thật. |
| Tài khoản và thư | Thêm biểu mẫu yêu cầu và đặt lại mật khẩu, trạng thái thành công, sổ địa chỉ trống và bước chọn thuê bao áp dụng địa chỉ mới. Dựng đủ email lỗi thanh toán và tiếp tục thuê bao, hiện mới thấy tên và tóm tắt hai biến thể. |
| Trang công khai | Bổ sung tra cứu QR đã thu hồi và mã không tìm thấy. API hiện chỉ trả số chứng từ, ngày phát hành, trạng thái. Bỏ số tiền, mã đơn trên bản công khai nếu giữ hợp đồng này. Trang hủy nhận thư cần kết quả thành công, đã hủy và liên kết lỗi. Bỏ địa chỉ email đầy đủ vì API xem trước chỉ trả trạng thái. |
| Khả năng đọc và thao tác | Nút thanh toán di động đạt 358 × 44 px. Liên kết “Thay đổi” địa chỉ chỉ 52 × 16 px với chữ 12 px. Tăng vùng bấm lên tối thiểu 44 × 44 px. Các cặp màu mẫu nâu/trắng và chữ phụ/nền kem đạt khoảng 9,02:1 và 5,26:1. Chưa đo mọi trạng thái trên mọi khung. |

## 4. Bộ dữ liệu đề xuất để sửa nhanh

Mỗi dòng là một kịch bản riêng. Các mã mới bên dưới chỉ dùng làm ví dụ để tránh trộn nhiều tình huống trên cùng một đơn.

| Kịch bản | Dữ liệu xuyên suốt |
|---|---|
| Mua và gia hạn thành công | SUB-001, hộp cà phê 2 tuần. ORD-001 thu 185.000 đ với phin và giảm giá. ORD-002 thu 260.000 đ gồm 240.000 đ tiền hộp và 20.000 đ phí giao. Lần đầu lỗi, D+2 thành công, đúng một đơn. Dùng cùng người nhận, ngày giờ và chứng từ khi đổi vai trò. |
| Quá hạn | Dùng SUB-003. Kỳ chưa trả có D0 ngày 05/06, D+2 ngày 07/06 và D+5 ngày 10/06, cùng lúc 14:35. Nếu lần cuối xác nhận lỗi ngay, hạn là 14:35 ngày 17/06. Không tạo đơn cho kỳ này đến khi thanh toán thành công. |
| Tiền đến muộn | Dùng SUB-004 và VNP12345 cho hồ sơ chờ. Đổi mã giao dịch trên mẫu PDF và email của ca mua thành công. Dựng hai kết quả loại trừ nhau sau quyết định. |
| Sankey | Dùng hai thuê bao tháng khác, ví dụ SUB-005 và SUB-006. Ba lượt A → B của hai thuê bao, cả hai đang dùng Mix 260.000 đ/tháng. MRR cuối tháng của nhóm là 520.000 đ nếu cả hai hoạt động. |

## 5. Phiếu kiểm tra lại

- [ ] **Khách hàng** mở trang đích, đi qua trắc nghiệm hoặc bỏ qua, tùy chỉnh gói, đăng nhập từ giỏ và giữ nguyên chu kỳ trên checkout. Kiểm tra cả 390 và 1440 px.
- [ ] **Thanh toán** đi từ VNPAY về “Đang xác minh”, chuyển sang thành công, mở đúng ORD-001, xem đúng PDF. Thử nhánh tiền đến muộn và xác nhận nút thanh toán lại bị khóa.
- [ ] **Gia hạn** mở ORD-002 từ kỳ có hai lần thử. Kỳ bỏ qua không có nút mở đơn. Chuyển sang mẫu quá hạn riêng để thử đổi phương thức và thanh toán lại.
- [ ] **Quản trị** chọn luồng Sankey, thấy MRR đổi theo nhóm, mở danh sách đúng hai dòng, chọn thuê bao, kỳ và đơn. Quay lại giữ bộ lọc, xóa lọc khôi phục tổng.
- [ ] **Đối soát** mở hồ sơ chờ, xác minh, thử giao bù và hoàn tiền từ hai bản sao tình huống. Kiểm tra nhánh thiếu hàng, chưa có đồng ý và đang chờ hoàn.
- [ ] **Bàn giao** có hai liên kết chạy thử, file thiết kế và quyền xem thông số, thành phần dùng lại, quy tắc co giãn, tài nguyên xuất và chú thích trạng thái. Nếu vẫn áp dụng yêu cầu Figma, cần thêm tệp Figma để kiểm tra Auto Layout và các biến thể.
