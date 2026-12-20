# D.1 — Wireframe Low-fi (T1.3 & T1.4 — Trang Figma `Phác thảo`)

Tài liệu này hoàn thiện **`T1.3` (Wireframe luồng Khách hàng)** và **`T1.4` (Wireframe luồng Quản trị & Đối soát)** thuộc **Giai đoạn 1 (`Phác thảo`)** của [D1 - Ke hoach va Tien do Thiet ke UI.md](./D1%20-%20Ke%20hoach%20va%20Tien%20do%20Thiet%20ke%20UI.md).

Mỗi wireframe chốt rõ: **cấu trúc phân vùng (layout zones)**, **thông tin bắt buộc hiển thị** và **vị trí các nút/trạng thái quan trọng** để dựng thẳng lên Figma hoặc chuyển sang GĐ 2 (Design System).

---

## Phần A (`T1.3`) — Wireframe Luồng Khách hàng

### 1. Trang đích chiến dịch (`/`) — `1440px` & `390px`

```text
[ Desktop 1440px ]
+-------------------------------------------------------------------------+
| [Logo]     Cà phê & Trà   Các gói   Trắc nghiệm     [Giỏ] [Đăng nhập]   |
+-------------------------------------------------------------------------+
|  HERO (2 cột)                                                           |
|  +---------------------------------+  +------------------------------+  |
|  | [Badge: Giảm 50% hộp đầu tiên]  |  |                              |  |
|  | Hộp cà phê rang xay & trà       |  |   Ảnh minh họa Hộp thuê bao  |  |
|  | giao định kỳ đúng gu của bạn    |  |   (Cà phê / Trà / Phụ kiện)  |  |
|  | [Tìm gu của tôi] [Xem các gói]  |  |                              |  |
|  +---------------------------------+  +------------------------------+  |
+-------------------------------------------------------------------------+
|  QUY TRÌNH 3 BƯỚC:  [1. Chọn gu]  ->  [2. Nhận hộp định kỳ] -> [3. Tạm dừng/Đổi gói] |
+-------------------------------------------------------------------------+
|  CÁC GÓI NỔI BẬT (3 thẻ ngang):  [Gói A]      [Gói B]      [Gói C]      |
|  Mỗi thẻ: Tên gói | Giá hộp đầu (120.000 đ) vs Kỳ sau (240.000 đ) | CTA |
+-------------------------------------------------------------------------+
|  FOOTER: Chính sách giao hàng | Tra cứu QR chứng từ | Liên hệ           |
+-------------------------------------------------------------------------+
```
* **Thu gọn Mobile (`390px`):** Header còn `[Logo]` + `[Giỏ]` + `[Menu]`; Hero xếp dọc (Text + 2 CTA full-width cao ≥ `44px`, ảnh xuống dưới); 3 thẻ gói xếp dọc 1 cột.

---

### 2. Trắc nghiệm khẩu vị & Kết quả gợi ý

```text
[ Bước câu hỏi ]                         [ Màn kết quả gợi ý ]
+-------------------------------------+  +-------------------------------------+
| [<- Quay lại]   Bước 2/4   [Bỏ qua] |  | [Badge: Gợi ý phù hợp nhất]         |
| [========--------] (Thanh tiến độ)  |  | Tên gói gợi ý (vd: Gói Rang Vừa)    |
|                                     |  | Lý do ngắn: "Khớp vị cân bằng,      |
| Câu hỏi: Bạn thường pha cách nào?   |  | pha phin/Pour-over..."              |
| +---------------------------------+ |  | Giá hộp đầu: 120.000 đ              |
| | (o) Phin truyền thống           | |  | Kỳ sau: 240.000 đ / chu kỳ          |
| +---------------------------------+ |  |                                     |
| | ( ) Pour-over / Giấy lọc        | |  | [Chọn gói này & Tùy chỉnh]          |
| +---------------------------------+ |  | [Xem tất cả các gói] (nếu đổi ý)    |
| | ( ) Espresso / Moka             | |  +-------------------------------------+
| +---------------------------------+ |  * Nếu không khớp gói nào:
|              [Tiếp tục ->]          |    Hiện thông báo ngắn + nút [Xem danh mục]
+-------------------------------------+
```

---

### 3. Danh mục SKU & Chi tiết gói (`/goi/{slug}`)

```text
[ Danh mục SKU - Desktop 1440px ]
+-------------------------------------------------------------------------+
| Breadcrumb: Trang chủ > Danh mục       [Tìm theo tên / mã SKU...  (Q)]  |
+------------------+------------------------------------------------------+
| BỘ LỌC (Sidebar) | Sắp xếp: [Mới nhất v]   Hiển thị 1-12 / 60 SKU       |
| - Loại:          | +-------------+  +-------------+  +-------------+    |
|   [x] Cà phê     | | Ảnh SKU     |  | Ảnh SKU     |  | Ảnh SKU     |    |
|   [ ] Trà        | | Tên SKU     |  | Tên SKU     |  | Tên SKU     |    |
|   [ ] Phụ kiện   | | Tag rang/vị |  | Tag rang/vị |  | Giá bán kèm |    |
| - Vùng trồng     | | [Xem gói]   |  | [Xem gói]   |  | [+ Thêm 1lần]|   |
| - Mức rang       | +-------------+  +-------------+  +-------------+    |
| - Cách pha       |                [< 1  2  3  4  5 >]                   |
+------------------+------------------------------------------------------+

[ Chi tiết gói /goi/{slug} - Desktop 1440px ]
+-------------------------------------------------------------------------+
| Breadcrumb: Trang chủ > Các gói > Hộp Cà Phê Đặc Sản                    |
+----------------------------------+--------------------------------------+
| [Ảnh bìa gói]                    | Tên gói + Mô tả ngắn                 |
|                                  | Giá hộp đầu: 120.000 đ (-50%)        |
| THÀNH PHẦN TRONG HỘP:            | Giá định kỳ: 240.000 đ / kỳ          |
| - SKU 1 (250g) · SKU 2 (250g)    | ------------------------------------ |
|                                  | 1. Chọn mức rang: [Nhẹ] [Vừa] [Đậm]  |
| LỊCH GIAO DỰ KIẾN:               | 2. Cách pha: [Phin] [Pour] [Espresso]|
| - Hộp đầu: +2 ngày sau thanh toán| 3. Chu kỳ giao:                      |
| - Chốt kỳ sau: 09:00 trước 2 ngày|    (o) 2 tuần/lần   ( ) 1 tháng/lần  |
|                                  | [Thêm vào giỏ tạm]                   |
+----------------------------------+--------------------------------------+
```
* **Mobile (`390px`):** Bộ lọc thu gọn thành nút `[Bộ lọc (n)]` mở Bottom Sheet/Drawer; Chi tiết gói xếp 1 cột, nút `[Thêm vào giỏ tạm]` sticky ở đáy màn hình.

---

### 4. Giỏ tạm (Chưa giữ hàng, chưa chạy đồng hồ 15 phút)

```text
+-------------------------------------------------------------------------+
| [Thông báo nhẹ: Giỏ tạm chưa giữ hàng. Đồng hồ 15 phút chỉ chạy khi     |
|  tạo phiên thanh toán.]                                                 |
+------------------------------------------+------------------------------+
| HỘP THUÊ BAO ĐÃ CHỌN                     | TẠM TÍNH                     |
| - Gói Cà Phê Đặc Sản (2 tuần/lần)        | Giá hộp:          240.000 đ  |
| - Khẩu vị: Rang vừa · Pha phin  [Sửa]    | Phụ kiện (1 lần):  45.000 đ  |
|                                          | Phí giao: Tính ở bước sau    |
| PHỤ KIỆN MUA KÈM (Chỉ giao ở hộp đầu)    | ---------------------------- |
| - Phin nhôm (45.000 đ)   [-] 1 [+] [Xóa] | [Tiếp tục đến Checkout]      |
| [+ Thêm phụ kiện khác]                   | *(Chưa login -> sang Login   |
|                                          |   rồi quay lại đúng bước)*   |
+------------------------------------------+------------------------------+
```

---

### 5. Checkout hộp đầu (Địa chỉ Goong, Giá mẫu & Đồng hồ 15 phút)

```text
+-------------------------------------------------------------------------+
| [Banner Đồng hồ - chỉ hiện sau POST /checkouts 201]:                    |
| (i) Đang giữ hàng cho phiên này — Còn lại: 14:32 (Hết hạn lúc 09:15)    |
+------------------------------------------+------------------------------+
| CỘT TRÁI (Thông tin giao & Xác nhận)     | CỘT PHẢI (Chi tiết thanh toán)|
|                                          |                              |
| 1. ĐỊA CHỈ GIAO HÀNG                     | Gói Cà Phê Đặc Sản (2 tuần)  |
| (o) Nguyễn Văn A · 0909xxxxxx            | Giá hộp:          240.000 đ  |
|     123 Đường X, Q.1 — [Vùng A: 20.000đ] | Phụ kiện (1 lần):  45.000 đ  |
| [+ Thêm địa chỉ mới]                     | Phí giao (Vùng A): 20.000 đ  |
| * Vùng lỗi:                              | Ưu đãi hộp đầu:  -120.000 đ  |
|   - Ngoài 10km (422): [Đổi địa chỉ]      |   *(Hoặc nhãn: Đã dùng ưu    |
|   - Lỗi Goong (503): Giữ form [Thử lại]  |     đãi 50% -> Tổng 305.000đ)|
|                                          | ============================ |
| 2. CAM KẾT GIA HẠN TỰ ĐỘNG (Tách riêng)  | TỔNG HÔM NAY:     185.000 đ  |
| - Chu kỳ: 2 tuần/lần                     |                              |
| - Giá định kỳ kỳ sau: 260.000 đ          | [Thanh toán qua VNPAY]       |
|   (Hộp 240.000 đ + Ship 20.000 đ)        | *(Khóa nếu hết hạn / đang    |
| - Ngày thu & giao dự kiến kỳ tiếp theo   |   xác minh / cần đối soát)*  |
| [x] Tôi đồng ý liên kết phương thức      |                              |
|     thanh toán định kỳ mô phỏng (bắt buộc)|                             |
+------------------------------------------+------------------------------+
```
* **Biến thể lỗi Checkout (8 trạng thái):** Hiển thị dưới dạng Alert Banner ở đầu trang hoặc Inline Card thay nút Thanh toán (ví dụ `CHECKOUT_EXPIRED` → nút `[Tạo phiên mới]`; `PAYMENT_REVIEW_PENDING` → khóa thanh toán + nút `[Xem trạng thái]`).

---

### 6. Trang kết quả VNPAY (`/checkout/result`)

```text
+-------------------------------------------------------------------------+
| [Khung giữ chỗ riêng trên Figma]: "VNPAY Sandbox – trang bên ngoài"     |
+-------------------------------------------------------------------------+
|                     TRANG KẾT QUẢ (/checkout/result)                    |
|                                                                         |
|  [Trạng thái 1 - VERIFYING]        [Trạng thái 2 - PAID]                |
|  (Spinner) Đang xác minh...        (v) Thanh toán thành công: 185.000 đ |
|  Hệ thống đang chờ xác nhận từ     Mã đơn: #ORD-001 · Giao dự kiến: ... |
|  VNPAY. Trang tự cập nhật...       [Xem chi tiết đơn]  [Tải PDF (QR)]   |
|                                                                         |
|  [Trạng thái 3 - FAILED]           [Trạng thái 4 - NEEDS_REVIEW]        |
|  (x) Thanh toán chưa thành công    (!) Cần đối soát                     |
|  [Thử lại thanh toán] (nếu còn hạn) Đã ghi nhận giao dịch, đang kiểm tra|
|  [Quay lại giỏ hàng]               [Xem trạng thái phiên] (Khóa thu lại)|
+-------------------------------------------------------------------------+
```

---

### 7. Chi tiết thuê bao, Banner Quá hạn & Lịch sử các kỳ (`Tài khoản`)

```text
+-------------------------------------------------------------------------+
| [BANNER QUÁ HẠN - chỉ hiện khi PAST_DUE]:                               |
| (!) Quá hạn 260.000 đ. Thuê bao dự kiến tự hủy lúc 14:35 ngày 17/06/2026|
|     nếu bạn chưa thanh toán.   [Thử lại thanh toán]  [Đổi phương thức]  |
+-------------------------------------------------------------------------+
| HEADER THUÊ BAO                                                         |
| Hộp Cà Phê Đặc Sản (2 tuần/lần)    [Badge Thuê bao: Đang hoạt động]     |
| Giá định kỳ: 260.000 đ · Ngày giao dự kiến: 20/06/2026                  |
| Mốc chốt kỳ tiếp theo: 09:00 ngày 18/06/2026 (UTC+7)                    |
| Phương thức: Token mô phỏng #PM-01 (Hoạt động)                          |
|                                                                         |
| [Đổi gói/chu kỳ] [Sửa địa chỉ & gu] [Đổi phương thức]                   |
| [Tạm dừng (<=60 ngày)] [Tiếp tục sớm]* [Hủy thuê bao]                   |
| *(Mỗi nút mở 1 Hộp thoại xác nhận riêng, có ngày hiệu lực & lý do khóa) |
+-------------------------------------------------------------------------+
| LỊCH SỬ CÁC KỲ (Tách rõ: Nhãn Kỳ vs Nhãn Đơn giao)                      |
| +---------------------------------------------------------------------+ |
| | Kỳ #2 · Giao 06/06/2026 · 260.000 đ                                 | |
| | [Badge Kỳ: Đã thanh toán]  [Badge Đơn: Đang giao]   [Mở chi tiết v] | |
| |   └ Lần thử #1 (D0 · 04/06): Thất bại (DECLINED)                    | |
| |   └ Lần thử #2 (D+2 · 06/06): Thành công (Đã áp dụng)               | |
| |   └ [Xem đơn giao #ORD-002]  [Tải PDF]   *(Chỉ đúng 1 đơn cho kỳ)*  | |
| +---------------------------------------------------------------------+ |
| | Kỳ #3 · Lịch 20/06/2026 · 0 đ                                       | |
| | [Badge Kỳ: Đã bỏ qua kỳ này]  (Không có đơn giao)                   | |
| |   └ Lý do: "Hộp trước giao trễ nên kỳ này được bỏ qua..."           | |
| +---------------------------------------------------------------------+ |
+-------------------------------------------------------------------------+
```

---

### 8. Chi tiết đơn giao & Tải PDF

```text
+-------------------------------------------------------------------------+
| [<- Quay lại thuê bao]     ĐƠN GIAO #ORD-002 (Kỳ #2)     [Tải PDF (QR)] |
+-------------------------------------------------------------------------+
| TIẾN ĐỘ GIAO HÀNG:  (v) Chuẩn bị -> (v) Đóng gói -> (o) Đang giao -> () |
+------------------------------------------+------------------------------+
| THÀNH PHẦN HỘP (Snapshot)                | THÔNG TIN GIAO & THANH TOÁN  |
| - SKU 1: Arabica Cầu Đất (250g) x 1      | Người nhận: Nguyễn Văn A     |
| - SKU 2: Robusta Đắk Lắk (250g) x 1      | Địa chỉ: 123 Đường X, Q.1    |
| *(Không có phụ kiện ở kỳ gia hạn)*       | Giao dự kiến: 06/06/2026     |
|                                          | Tổng đã trả: 260.000 đ       |
|                                          | (Lần thử #2 đã áp dụng)      |
+------------------------------------------+------------------------------+
```

---

## Phần B (`T1.4`) — Wireframe Luồng Quản trị & Đối soát (`1440px`)

### 1. Admin Dashboard (Sankey đặt cạnh MRR lọc chéo + Các khối phân tích)

```text
+-------------+-----------------------------------------------------------+
| SIDEBAR     | TOP BAR: Admin Dashboard                    [Admin User]  |
| - Dashboard +-----------------------------------------------------------+
| - Thuê bao  | BỘ LỌC TOÀN CỤC:                                          |
| - Đơn giao  | [Từ ngày - Đến ngày (UTC+7)] [Gói v] [Chu kỳ v] [Kênh v]  |
| - Đối soát  | Filter Chips: [Luồng: Gói A -> Gói B (x)] [Xóa tất cả]    |
|   (badge n) +-----------------------------------------------------------+
| - Kho SKU   | HÀNG 1 — SANKEY & MRR LỌC CHÉO (2 cột 50% / 50%)          |
| - Chi phí   | +---------------------------+ +-------------------------+ |
| - Cảnh báo  | | SANKEY CHUYỂN GÓI         | | MRR THEO THÁNG (Lọc chéo| |
| ----------- | | [Gói A] ===(3 lượt /   ==>| |   theo phân đoạn chọn)  | |
| [Demo Mode]*| |           2 thuê bao) [B] | |   [Biểu đồ cột/đường]   | |
| *(Tách riêng| | [Xem 2 thuê bao] [Xem đơn]| |   Active subs: 2        | |
|  khi demo)* | +---------------------------+ +-------------------------+ |
|             |                                                           |
|             | HÀNG 2 — CHURN & PHỄU CHUYỂN ĐỔI (2 cột)                  |
|             | +---------------------------+ +-------------------------+ |
|             | | TỶ LỆ RỜI BỎ (CHURN)      | | PHỄU CHUYỂN ĐỔI (UTM)   | |
|             | | [Theo chu kỳ | Theo kỳ]   | | View -> Quiz -> Cart -> | |
|             | | Tách: Tự nguyện / Quá hạn | | Checkout -> Purchase    | |
|             | | Ghi riêng: Chờ đánh giá:1 | | Lọc theo thiết bị/UTM   | |
|             | |            Tạm dừng: 1    | |                         | |
|             | +---------------------------+ +-------------------------+ |
|             |                                                           |
|             | HÀNG 3 — CAC/LTV 90 NGÀY, KHO SKU & CẢNH BÁO              |
|             | +---------------------------------+ +-------------------+ |
|             | | BẢNG CAC & LTV 90 NGÀY          | | CẢNH BÁO AN TOÀN  | |
|             | | Chiến dịch | n | CAC | LTV 90d  | | (!) 5 lần login   | |
|             | | FB T04     |12 |100k | 420.000đ | |     sai / 15p     | |
|             | | FB T06     | 8 | 95k | Chưa đủ  | | (!) 6 tạm dừng/ng | |
|             | |                        dữ liệu  | | [Xem nhật ký ->]  | |
|             | +---------------------------------+ +-------------------+ |
|             | +-------------------------------------------------------+ |
|             | | NHU CẦU & TỒN KHO SKU: Xuất kho | Tồn sẵn | Kỳ chờ    | |
|             | +-------------------------------------------------------+ |
+-------------+-----------------------------------------------------------+
```

---

### 2. Chuỗi Drill-down: Danh sách thuê bao → Chi tiết thuê bao/kỳ → Đơn giao

```text
[ Bước 1: Danh sách thuê bao phân đoạn (Từ luồng Sankey 3 lượt / 2 thuê bao: SUB-005 & SUB-006) ]
+-------------------------------------------------------------------------+
| [<- Về Dashboard]  Phân đoạn: Gói A -> Gói B (MRR: 520.000 đ) [Xóa tất] |
| Tab: [Thuê bao (2)]  [Bảng đơn giao dùng chung]                         |
+-------------------------------------------------------------------------+
| Mã thuê bao | Gói hiện tại | Chu kỳ  | Trạng thái | Ngày chuyển gần nhất|
| SUB-005     | Hộp Mix 260k | 1 tháng | Hoạt động  | 12/06/2026 [Chi tiết]|
| SUB-006     | Hộp Mix 260k | 1 tháng | Hoạt động  | 10/06/2026 [Chi tiết]|
+-------------------------------------------------------------------------+
*(Khi mở SUB-005 -> mở đúng hồ sơ SUB-005; bấm Quay lại -> giữ bộ lọc, trang & cuộn)*

[ Bước 2: Chi tiết đúng hồ sơ SUB-005 & Chi tiết kỳ (Admin) ]
+-------------------------------------------------------------------------+
| [<- Quay lại danh sách (giữ lọc)]    HỒ SƠ THUÊ BAO: SUB-005            |
| Hộp Mix · 1 tháng (theo ngày neo) · [Đang hoạt động] · Đã trả: 2 kỳ     |
+------------------------------------+------------------------------------+
| DANH SÁCH KỲ (sequenceNo giảm dần) | CHI TIẾT KỲ ĐANG CHỌN (Kỳ #2)      |
| > Kỳ #3 | SKIPPED | 0 đ            | Trạng thái: [Đã thanh toán]        |
| * Kỳ #2 | PAID    | 280.000 đ      | Tiền hộp 260k + Ship 20k = 280k    |
|   Kỳ #1 | PAID    | 185.000 đ      | Các lần thử:                       |
|                                    | 1. AUTO · 10/06 · FAILED (DECLINED)|
| *(Nếu chọn Kỳ #3 SKIPPED:          | 2. AUTO · 12/06 · SUCCEEDED [Áp]   |
|   Hiện lý do & ẩn nút mở đơn)*     | Đơn giao: [Mở đơn #ORD-005 ->]     |
+------------------------------------+------------------------------------+
```

---

### 3. Hai màn hình Đối soát tiền đến muộn (Ưu tiên 2 bắt buộc)

```text
[ Màn 1: Danh sách hàng chờ đối soát ]
+-------------------------------------------------------------------------+
| ĐỐI SOÁT THANH TOÁN                                                     |
| Tab: [Đang mở (OPEN)] [Đã đóng (CLOSED)] [Tất cả]                       |
| Tìm kiếm: [Nhập txnRef...]  [Trạng thái v]  [Từ ngày - Đến ngày (UTC+7)]|
+-------------------------------------------------------------------------+
| Giờ mở     | txnRef    | Kỳ / Phiên | Kỳ vọng / Nhận | Lý do      | TT  |
| 10:20 12/6 | VNP12345  | P#1 / C#09 | 185k / 185k    | LATE_SUCC  | [Mở]|
| 10:05 12/6 | VNP12340  | P#1 / C#08 | 185k / --      | UNKNOWN    | [Mở]|
+-------------------------------------------------------------------------+

[ Màn 2: Hồ sơ xử lý đối soát (2 cột) ]
+------------------------------------------+------------------------------+
| CỘT TRÁI — DỮ LIỆU ĐỐI CHIẾU             | CỘT PHẢI — HÀNH ĐỘNG         |
|                                          |                              |
| Mã lần thu: ATT-09 · reviewVersion: 2    | BƯỚC 1: XÁC MINH VNPAY       |
| Trạng thái: [SUCCEEDED] [Chờ quyết định] | [Đối soát với VNPAY]         |
| Lý do mở: LATE_SUCCESS (Tiền về muộn)    | *(Khóa nếu đang RUNNING)*    |
|                                          |                              |
| 1. Lịch sử lần thu & Notices (IPN/QUERY) | BƯỚC 2: RA QUYẾT ĐỊNH        |
| 2. Tồn kho hiện tại theo SKU (Đủ / Thiếu)| Lý do bắt buộc:              |
| 3. Trạng thái ưu đãi 50% (Còn / Đã dùng) | [Nhập lý do xử lý...       ] |
| 4. Phiên checkout thay thế (Có / Không)  |                              |
|                                          | (o) Giữ hàng và xác nhận     |
|                                          |     giao bù (ACCEPT_WITH...) |
|                                          |     Ngày giao: [dd/MM/yyyy]  |
|                                          |     Khách đồng ý: [HH:mm...] |
|                                          |     *(Hiện blockedReason nếu |
|                                          |       bị khóa)*              |
|                                          |                              |
|                                          | ( ) Hoàn toàn bộ tiền        |
|                                          |     (REFUND_FULL: 185.000 đ) |
|                                          |     Trạng thái: REFUND_PEND  |
|                                          |                              |
|                                          | [Xác nhận quyết định]        |
|                                          | *(409 REVIEW_CHANGED ->      |
|                                          |   tự động tải lại hồ sơ)*    |
+------------------------------------------+------------------------------+
```

---

### 4. Quy tắc thu gọn giao diện Quản trị trên màn hình hẹp (`< 1024px`)
- **Sidebar** thu thành Drawer ẩn sau nút Menu góc trái.
- **Thanh bộ lọc** thu gọn thành 1 dòng cuộn ngang + nút `[Bộ lọc]` mở Drawer; filter chips xuống dòng tự nhiên.
- **Các hàng biểu đồ 2 cột** (Sankey + MRR, Churn + Phễu, CAC/LTV + Cảnh báo) xếp dọc thành 1 cột; biểu đồ ECharts giữ chiều rộng `100%` và cho cuộn ngang với bảng CAC/LTV hoặc bảng đơn hàng.
- **Hồ sơ chi tiết thuê bao & Hồ sơ đối soát (2 cột)** xếp dọc: phần thông tin/lịch sử ở trên, panel hành động cố định hoặc ở ngay bên dưới.
