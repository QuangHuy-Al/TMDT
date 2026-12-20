# D.1 — Kế hoạch chi tiết & Theo dõi tiến độ Thiết kế Giao diện (UI/UX & Figma)

Tài liệu theo dõi tiến độ thiết kế toàn bộ giao diện cho **Đề tài D.1 — Website thuê bao cà phê rang xay và trà định kỳ**, bám sát `D1 - Phan cong thiet ke giao dien.docx`, `D1 - Tong hop yeu cau Frontend.md` và `D1 - ERD PostgreSQL va API.md`.

**Link Figma chính thức:** https://www.figma.com/design/hI9RioxRCDW6PvNJ01UeTZ *(File `D1 - Thue bao Ca phe & Tra`, chia 3 trang chuẩn gói Starter với 7 Section: `Phác thảo`, `Thành phần`, `Cửa hàng`, `Tài khoản`, `Quản trị`, `PDF`, `Email`).*
**Link Stitch (Toàn bộ 29 nodes — 1 Design System + 28 màn hình, đã sửa xong biên bản nghiệm thu A1–A6 & Mục 3):** https://stitch.google.com/projects/11573841919932156514 *(Project `D1 - Admin Dashboard, Doi soat & An pham so`, đủ cặp `390px` & `1440px` cho toàn bộ hành trình chính Khách hàng, đồng bộ 4 kịch bản mẫu Mục 4).*

**Quy ước trạng thái:**
- `[ ]` Chưa làm · `[/]` Đang làm · `[x]` Hoàn thành

---

## 1. Bảng tổng quan tiến độ

| Giai đoạn | Tên giai đoạn | Trang Figma | Mức ưu tiên | Số đầu việc | Trạng thái |
|---|---|---|---|---:|---|
| **GĐ 1** | Sơ đồ hành trình & Phác thảo (Wireframes) | `Phác thảo` | P1 | 4 | `[x]` 4/4 |
| **GĐ 2** | Design System & Bộ thành phần dùng chung | `Thành phần` | P1 | 5 | `[x]` 5/5 |
| **GĐ 3** | Giao diện Khách hàng (Cửa hàng, Checkout, Thuê bao) | `Cửa hàng`, `Tài khoản` | P1 | 12 | `[x]` 12/12 |
| **GĐ 4** | Giao diện Quản trị & Dashboard (Sankey → Đơn) | `Quản trị` (Stitch) | P1 | 8 | `[x]` 8/8 |
| **GĐ 5** | Màn hình hỗ trợ, Đối soát, PDF, Email & Demo | `Tài khoản`, `Quản trị`, `PDF`, `Email` (Stitch) | P2 + Demo | 12 | `[x]` 12/12 |
| **GĐ 6** | Nối Prototype, Ghi chú API & Nghiệm thu bàn giao | Toàn bộ dự án | Bắt buộc | 6 | `[ ]` 0/6 |
| **Tổng** | | **Figma + Stitch (29 đối tượng)** | | **47** | **87% Đã vẽ (41/47) · Chờ duyệt lại A2/A5/A6 & GĐ 6** |

---

## 2. Quy chuẩn cố định áp dụng cho mọi màn hình

- **Cỡ khung chuẩn:** Mobile `390px` · Desktop `1440px` · Chứng từ PDF `A4 (595 × 842 pt)`.
- **Đặt tên khung:** `<Tên màn hình> / <Trạng thái> / <Chiều rộng>` (ví dụ: `Checkout / Đã dùng ưu đãi 50% / 390px`).
- **Định dạng dữ liệu:** Tiền tệ `185.000 đ` · Ngày `dd/MM/yyyy` · Giờ `HH:mm (UTC+7)`.
- **Số tiền mẫu thống nhất (dùng xuyên suốt Checkout, Đơn, PDF, Email):**
  - Hộp đầu đủ ưu đãi 50%: Hộp `240.000 đ` + Phụ kiện `45.000 đ` + Ship `20.000 đ` − Giảm `120.000 đ` = **`185.000 đ`**.
  - Hộp đầu đã dùng ưu đãi (`ALREADY_USED`): **`305.000 đ`**.
  - Kỳ gia hạn tiếp theo (bỏ phụ kiện & ưu đãi): **`260.000 đ`**.
- **Accessibility:** Tương phản chữ tối thiểu `4,5:1`; vùng bấm mobile tối thiểu `44 × 44 px`; mọi badge trạng thái có **chữ hoặc biểu tượng** đi kèm màu sắc.

---

## 3. Phân rã chi tiết & Checklist tiến độ

### Giai đoạn 1: Sơ đồ hành trình & Phác thảo (`Phác thảo`)
- [x] **T1.1 — Sơ đồ hành trình Khách hàng (User Flow)** `[P1]`
  - *Nội dung:* Vẽ đủ các nhánh từ Trang đích (UTM) → Trắc nghiệm (có nhánh bỏ qua) → Danh mục/Chi tiết gói → Giỏ tạm → Đăng nhập → Checkout (giữ hàng 15 phút) → VNPAY Sandbox → Kết quả → Đơn giao/PDF → Quản lý thuê bao & Nhánh quá hạn.
  - *Done khi:* Thể hiện rõ các điểm rẽ nhánh lỗi/ngoại lệ và điểm quay lại. *(Đã hoàn thành tại `D1 - So do hanh trinh User Flow.md`)*
- [x] **T1.2 — Sơ đồ hành trình Quản trị viên (Admin Flow)** `[P1]`
  - *Nội dung:* Vẽ luồng từ Dashboard (lọc chéo Sankey ↔ MRR) → Danh sách thuê bao → Chi tiết thuê bao → Chi tiết kỳ (nhiều lần thu / kỳ bỏ qua) → Đơn giao → Quay lại giữ lọc & trang; cộng thêm luồng Đối soát tiền đến muộn (reconcile → giao bù / hoàn tiền).
  - *Done khi:* Đánh dấu rõ điểm giữ bộ lọc và hai nhánh quyết định đối soát. *(Đã hoàn thành tại `D1 - So do hanh trinh User Flow.md`)*
- [x] **T1.3 — Wireframe luồng Khách hàng (Low-fi)** `[P1]`
  - *Nội dung:* Phác thảo nhanh bố cục Trang đích, Trắc nghiệm, Danh mục, Chi tiết gói, Giỏ tạm, Checkout, Trang kết quả, Chi tiết thuê bao & Đơn giao.
  - *Done khi:* Đủ vùng hiển thị thông tin bắt buộc (giá định kỳ, mốc chốt 09:00, đồng hồ 15 phút, tách 3 loại nhãn trạng thái). *(Đã hoàn thành tại `D1 - Wireframe Low-fi (T1.3 - T1.4).md`)*
- [x] **T1.4 — Wireframe luồng Quản trị & Đối soát (Low-fi)** `[P1]`
  - *Nội dung:* Phác thảo Dashboard ECharts, thanh bộ lọc + filter chips, bảng danh sách thuê bao/đơn và 2 màn hình đối soát.
  - *Done khi:* Xác nhận rõ cách bố trí biểu đồ Sankey cạnh MRR và vị trí panel/modal chi tiết. *(Đã hoàn thành tại `D1 - Wireframe Low-fi (T1.3 - T1.4).md`)*

---

### Giai đoạn 2: Design System & Bộ thành phần dùng chung (`Thành phần`)
- [x] **T2.1 — Khai báo Color Styles & Typography** `[P1]`
  - *Nội dung:* Màu chủ đạo (tông cà phê rang xay & trà), màu nền/chữ trung tính, màu trạng thái (Success, Warning, Danger, Info, Neutral). Kiểm tra tương phản `≥ 4,5:1`. Khai báo bộ chữ (Heading, Body, Caption, Tabular Numbers cho tiền tệ/ngày giờ).
  - *Done khi:* Toàn bộ biến màu & chữ được lưu trong Figma Styles/Variables. *(Đã hoàn thành tại `D1 - Design System (T2.1 - T2.5).md`)*
- [x] **T2.2 — Hệ thống Spacing, Radius & Layout Grid** `[P1]`
  - *Nội dung:* Scale khoảng cách (4/8/12/16/24/32/48), bo góc, đổ bóng; Grid 4 cột cho `390px` và 12 cột cho `1440px`.
  - *Done khi:* Áp dụng nhất quán trên khung mẫu mobile & desktop. *(Đã hoàn thành tại `D1 - Design System (T2.1 - T2.5).md`)*
- [x] **T2.3 — Core UI Components (Auto Layout)** `[P1]`
  - *Nội dung:* Button (Primary, Secondary, Ghost, Destructive — cao tối thiểu `44px` trên mobile), Input/Textarea, Select, Checkbox/Radio/Switch, Card, Table, Pagination, Filter Chip, Modal/Dialog, Alert Banner, Countdown Timer (`15:00`).
  - *Done khi:* Có đủ biến thể: *Default, Focus, Loading, Disabled, Error, Empty*. *(Đã hoàn thành tại `D1 - Design System (T2.1 - T2.5).md`)*
- [x] **T2.4 — Bộ Status Badge tiếng Việt chuẩn hóa** `[P1]`
  - *Nội dung:* Thiết kế đủ 4 nhóm badge kèm icon/chữ và đặt tên biến thể theo mã API:
    - Thuê bao: `PENDING_ACTIVATION`, `ABANDONED`, `ACTIVE`, `PAUSED`, `PAST_DUE`, `CANCEL_REQUESTED` (*Đã yêu cầu hủy*), `CANCELLED`.
    - Kỳ: `SCHEDULED`, `WAITING_STOCK`, `AWAITING_PAYMENT`, `PAYMENT_FAILED`, `PAST_DUE` (*Quá hạn*), `VERIFYING`, `NEEDS_REVIEW`, `SKIPPED`, `PAID`, `CLOSED`. *(Ghi rõ điều kiện bật/khóa thử lại theo `retryAllowed`/`retryBlockedReason` và giữ hạn gốc khi đang xác minh).*
    - Đơn giao: `PREPARING`, `PACKING`, `SHIPPING`, `DELIVERED`, `DELIVERY_FAILED`.
    - Đối soát/Hoàn tiền: `ACCEPT_WITH_NEW_STOCK`, `REFUND_FULL`, `REFUND_PENDING`, `REFUNDED`.
  - *Done khi:* Khớp 100% nhãn tiếng Việt tại Mục 6 file phân công thiết kế. *(Đã hoàn thành tại `D1 - Design System (T2.1 - T2.5).md`)*
- [x] **T2.5 — Bộ thành phần Điều hướng & Header/Sidebar** `[P1]`
  - *Nội dung:* Header Storefront (mobile + desktop), Footer, Breadcrumb, Sidebar/Header Admin, trạng thái đã đăng nhập & chưa đăng nhập.
  - *Done khi:* Tương thích 2 cỡ `390px` và `1440px`. *(Đã hoàn thành tại `D1 - Design System (T2.1 - T2.5).md`)*

---

### Giai đoạn 3: Giao diện Ưu tiên 1 – Luồng Khách hàng (`Cửa hàng`, `Tài khoản`)
*Mọi màn hình chính trong GĐ 3 thiết kế ở **cả `390px` và `1440px`**; các biến thể lỗi/phụ minh họa ít nhất 1 cỡ.*

#### Nhóm A — Mở đầu luồng mua (`Cửa hàng`)
- [x] **T3.1 — Trang đích chiến dịch (Landing Page)** `[P1 | 390px & 1440px]`
  - *Nội dung:* Hero giới thiệu hộp cà phê & trà, nổi bật ưu đãi giảm 50% hộp đầu, 2 CTA *"Tìm gu của tôi"* và *"Xem các gói"*, quy trình 3 bước, cam kết linh hoạt (tạm dừng/đổi gói).
  - *API ghi chú:* `POST /api/v1/events` (`page_view` + UTM).
- [x] **T3.2 — Trắc nghiệm khẩu vị & Màn kết quả** `[P1 | 390px & 1440px]`
  - *Nội dung:* Chọn hương vị, độ đậm, cách pha; thanh tiến độ, nút Quay lại & Bỏ qua. Màn kết quả hiện gói gợi ý + lý do ngắn + nút chọn gói hoặc mở danh mục chung (khi không khớp).
  - *API ghi chú:* `GET /api/v1/quiz`, `POST /api/v1/quiz-results`.
- [x] **T3.3 — Danh mục & Chi tiết sản phẩm SKU** `[P1 | 390px & 1440px]`
  - *Nội dung:* Tìm theo tên/mã, bộ lọc đa tiêu chí (cà phê/trà/phụ kiện, vùng trồng, mức rang, cách pha, dòng trà, hương vị), phân trang. Trang chi tiết (`/san-pham/{slug}`) có ảnh, mô tả, breadcrumb, gói tương thích, nút mua kèm phụ kiện 1 lần.
  - *API ghi chú:* `GET /api/v1/catalog/skus`, `GET /api/v1/catalog/skus/{slug}`.
- [x] **T3.4 — Chi tiết gói thuê bao** `[P1 | 390px & 1440px]`
  - *Nội dung:* Thành phần SKU trong hộp, chọn khẩu vị (cà phê: mức rang & cách pha; trà: dòng trà/hương vị), chọn chu kỳ `2 tuần` / `1 tháng`. Đặt giá hộp đầu (`120.000 đ`) cạnh giá định kỳ (`240.000 đ`) và lịch giao dự kiến.
  - *API ghi chú:* `GET /api/v1/plans`, `GET /api/v1/plans/{slug}`.
- [x] **T3.5 — Giỏ tạm & Đăng nhập** `[P1 | 390px & 1440px]`
  - *Nội dung:* Sửa cấu hình hộp, thêm/đổi số lượng/xóa phụ kiện mua kèm (`GET /api/v1/addons`). Ghi rõ **chưa giữ hàng, chưa chạy đồng hồ 15 phút**. Màn đăng nhập có báo lỗi `INVALID_CREDENTIALS`, link đăng ký & quên mật khẩu, quay lại đúng bước sau khi login.
  - *API ghi chú:* `POST /api/v1/auth/login`, `GET /api/v1/auth/csrf`.

#### Nhóm B — Thanh toán hộp đầu & Kết quả VNPAY (`Cửa hàng`)
- [x] **T3.6 — Màn hình Checkout (Địa chỉ, Giá & Đồng hồ 15 phút)** `[P1 | 390px & 1440px]`
  - *Nội dung:* Chọn/thêm địa chỉ + hiển thị vùng giao & phí ship (Vùng A `20.000 đ`, Vùng B `35.000 đ`); bảng giá mẫu `185.000 đ` & giá kỳ sau `260.000 đ`; tách riêng ô đồng ý liên kết phương thức mô phỏng khỏi email tiếp thị; đồng hồ đếm ngược 15 phút (`expiresAt`) chỉ chạy sau khi tạo checkout thành công.
  - *API ghi chú:* `GET/POST /api/v1/addresses`, `POST /api/v1/checkouts`, `GET /api/v1/checkouts/{checkoutId}`.
- [x] **T3.7 — Khung giữ chỗ VNPAY & Trang kết quả (`/checkout/result`)** `[P1 | 390px & 1440px]`
  - *Nội dung:* 1 khung giữ chỗ ghi *"VNPAY Sandbox – trang bên ngoài"*. Trang kết quả hiển thị các trạng thái: *Đang xác minh* (khi Return URL về trước IPN), *Thành công* (mở đơn + tải PDF), *Thất bại* (cho thử lại nếu còn hạn).
  - *API ghi chú:* `POST /api/v1/checkouts/{id}/payments/vnpay`, `GET /api/v1/payments/vnpay/{txnRef}/status`.
- [x] **T3.8 — 8 Biến thể lỗi & xung đột Checkout** `[P1 | 1 cỡ]`
  - *Nội dung:* Thiết kế đủ 8 trạng thái: (1) `OUT_OF_STOCK`, (2) `PROMOTION_RESERVED`, (3) `ALREADY_USED` (hiện *"Đã dùng ưu đãi 50%"* & tổng `305.000 đ`), (4) `PREVIOUS_PAYMENT_UNRESOLVED`, (5) `PAYMENT_REVIEW_PENDING`, (6) `CHECKOUT_EXPIRED`, (7) `CHECKOUT_INTENT_COMPLETED`, (8) Địa chỉ ngoài vùng 10 km / lỗi tra địa chỉ `503`.
  - *Done khi:* Mỗi biến thể có thông báo rõ ràng và nút hành động đúng nghiệp vụ.

#### Nhóm C — Quản lý thuê bao & Đơn giao (`Tài khoản`)
- [x] **T3.9 — Chi tiết thuê bao & Lịch sử các kỳ** `[P1 | 390px & 1440px]`
  - *Nội dung:* Hiển thị gói, chu kỳ, giá, ngày thu, ngày giao dự kiến, mốc chốt `09:00 (UTC+7)` trước ngày giao 2 ngày, thay đổi đang chờ hiệu lực, danh sách kỳ (gồm kỳ `SKIPPED` có lý do). Tách rõ 3 nhãn: Thuê bao / Kỳ / Đơn giao.
  - *API ghi chú:* `GET /api/v1/subscriptions/{id}`, `/periods`, `/periods/{sequenceNo}`.
- [x] **T3.10 — 6 Hộp thoại xác nhận thao tác tự phục vụ** `[P1 | 1 cỡ]`
  - *Nội dung:* Dựng riêng 6 hộp thoại/màn xác nhận (có nút Xác nhận, Quay lại, ngày hiệu lực và trạng thái bị khóa kèm lý do):
    1. Đổi gói hoặc chu kỳ (`POST .../plan-changes`)
    2. Sửa địa chỉ & khẩu vị (`PATCH .../delivery`, tách 2 phần)
    3. Đổi phương thức mô phỏng (`POST .../payment-methods`)
    4. Tạm dừng tối đa 60 ngày (`POST .../pause`)
    5. Tiếp tục sớm (`POST .../resume`)
    6. Hủy thuê bao (`POST .../cancel` + trạng thái *"Đã yêu cầu hủy"*)
- [x] **T3.11 — Banner quá hạn (`PAST_DUE`) & Thử lại thanh toán** `[P1 | 390px & 1440px]`
  - *Nội dung:* Banner mẫu *"Quá hạn 260.000 đ. Thuê bao dự kiến tự hủy lúc 14:35 ngày 17/06/2026 nếu bạn chưa thanh toán."* (từ `pastDueUntil` UTC+7), 2 nút *"Thử lại thanh toán"* & *"Đổi phương thức"*, biến thể bị khóa khi đang xác minh (báo hoãn tự hủy) hoặc thiếu hàng.
  - *API ghi chú:* `POST /api/v1/subscriptions/{id}/periods/{sequenceNo}/retry`.
- [x] **T3.12 — Chi tiết đơn giao & Tải PDF** `[P1 | 390px & 1440px]`
  - *Nội dung:* Mã đơn, số kỳ, thành phần hộp, tổng tiền, địa chỉ, ngày giao dự kiến, thanh tiến độ giao hàng và nút tải PDF. Minh họa rõ 1 kỳ gia hạn có lần thử 1 `FAILED`, lần thử 2 `SUCCEEDED` nhưng chỉ có **1 đơn giao**.
  - *API ghi chú:* `GET /api/v1/orders/{orderId}/invoice.pdf`.

---

### Giai đoạn 4: Giao diện Ưu tiên 1 – Cổng Quản trị & Dashboard (`Quản trị`, `1440px`)
*Ghi chú rõ cách thu gọn bảng, bộ lọc và biểu đồ trên màn hình hẹp.*

- [x] **T4.1 — Khung Dashboard & Thanh bộ lọc động** `[P1 | 1440px]`
  - *Nội dung:* Bộ lọc Ngày (`from`, `to` UTC+7), Gói, Chu kỳ, Kênh; hiển thị filter chips có nút bỏ từng cái và *"Xóa tất cả"*.
- [x] **T4.2 — Biểu đồ Sankey chuyển gói & Lọc chéo MRR** `[P1 | 1440px]`
  - *Nội dung:* Tham chiếu Apache ECharts. Sankey tách rõ số lượt chuyển (`changeCount = 3`) và số thuê bao duy nhất (`subscriptionCount = 2`), có tooltip hover & trạng thái khi chọn 1 luồng làm lọc chéo biểu đồ MRR.
  - *API ghi chú:* `GET /api/v1/admin/dashboard/plan-transitions`, `GET /api/v1/admin/dashboard/mrr`.
- [x] **T4.3 — Biểu đồ Churn (Tỷ lệ rời bỏ)** `[P1 | 1440px]`
  - *Nội dung:* Tab chuyển đổi `Theo chu kỳ` (`Chờ đánh giá = 0`) / `Theo kỳ đã trả` (ví dụ: **11 ca, 1 chờ đánh giá, 10 đủ điều kiện, 2 rời bỏ = `20%`**); tách hủy tự nguyện & tự hủy quá hạn; hiển thị riêng số ca *Chờ đánh giá* (`pendingCount`) và *Đang tạm dừng* (`pausedCount`).
  - *API ghi chú:* `GET /api/v1/admin/dashboard/churn`.
- [x] **T4.4 — Phễu chuyển đổi & Bảng CAC / LTV 90 ngày** `[P1 | 1440px]`
  - *Nội dung:* Biểu đồ phễu từ xem trang đích → mua hộp đầu theo UTM/thiết bị. Bảng CAC vs LTV 90 ngày hiển thị cỡ mẫu `n`, nhóm chưa đủ 90 ngày hiện *"Chưa đủ dữ liệu"*.
  - *API ghi chú:* `GET /api/v1/admin/dashboard/funnel`, `GET /api/v1/admin/dashboard/cac-ltv`.
- [x] **T4.5 — Khối Nhu cầu SKU & Cảnh báo an toàn vận hành** `[P1 | 1440px]`
  - *Nội dung:* Biểu đồ/bảng lượng xuất kho theo SKU, tồn khả dụng, số kỳ chờ hàng; thẻ/danh sách cảnh báo tỷ lệ thu lỗi, ca phục hồi, đăng nhập bất thường, đột biến hủy/tạm dừng.
  - *API ghi chú:* `GET /api/v1/admin/dashboard/inventory`, `GET /api/v1/admin/dashboard/alerts`.
- [x] **T4.6 — Danh sách thuê bao theo phân đoạn (Drill-down)** `[P1 | 1440px]`
  - *Nội dung:* Mở từ luồng Sankey; mỗi thuê bao 1 dòng (mã, gói, chu kỳ, trạng thái, ngày chuyển); phân trang; ghi chú giữ nguyên bộ lọc & trang khi quay lại.
  - *API ghi chú:* `GET /api/v1/admin/dashboard/drill-down/subscriptions`.
- [x] **T4.7 — Chi tiết thuê bao & Chi tiết từng kỳ (Admin)** `[P1 | 1440px]`
  - *Nội dung:* Thông tin thuê bao, `paidPeriodCount`, lịch sử kỳ. Mở kỳ xem danh sách `attempts[]`, đánh dấu lần được áp dụng (`appliedAttemptId`), nút mở đơn; kỳ `SKIPPED` hiện lý do và ẩn nút mở đơn.
  - *API ghi chú:* `GET /api/v1/admin/subscriptions/{id}`, `/periods`, `/periods/{sequenceNo}`.
- [x] **T4.8 — Bảng & Chi tiết đơn giao (Admin)** `[P1 | 1440px]`
  - *Nội dung:* Dùng chung cấu trúc bảng giữa Drill-down và Quản trị đơn (mã đơn, thuê bao, kỳ, ngày trả, số tiền, tiến độ giao). Màn chi tiết ẩn/khóa nút cập nhật hoặc thông tin người nhận nếu thiếu quyền.
  - *API ghi chú:* `GET /api/v1/admin/dashboard/drill-down/orders`, `GET /api/v1/admin/orders/{orderId}`.

---

### Giai đoạn 5: Màn hình Ưu tiên 2 (Bắt buộc) & Tùy chọn Demo

#### Nhóm A — 2 Màn hình Đối soát tiền đến muộn (`Quản trị`, `1440px`)
- [x] **T5.1 — Danh sách khoản chờ đối soát** `[P2 | 1440px]`
  - *Nội dung:* Tìm theo `txnRef`, lọc `queue=OPEN|CLOSED|ALL`, trạng thái; hiện giờ mở, số tiền kỳ vọng/thực nhận, mã kỳ, phiên checkout và `reviewReason`.
  - *API ghi chú:* `GET /api/v1/admin/payment-attempts`.
- [x] **T5.2 — Hồ sơ xử lý đối soát (2 nhánh quyết định)** `[P2 | 1440px]`
  - *Nội dung:* Hiện lịch sử thu, tiền, tồn kho, ưu đãi, phiên thay thế. Nút *"Đối soát với VNPAY"* (`reconcile`). Minh họa đủ 2 nhánh quyết định (`resolution` bắt buộc nhập lý do):
    - Nhánh 1: **Giữ hàng để giao bù (`ACCEPT_WITH_NEW_STOCK`)** — nhập ngày giao mới & xác nhận khách, hiện lý do nếu bị khóa.
    - Nhánh 2: **Hoàn toàn bộ (`REFUND_FULL`)** — hiện số tiền và trạng thái `REFUND_PENDING` → `REFUNDED`.
  - *API ghi chú:* `GET /api/v1/admin/payment-attempts/{id}`, `POST .../reconcile`, `POST .../resolution`.

#### Nhóm B — Màn hình hỗ trợ Khách hàng (`Tài khoản`, `390px`)
- [x] **T5.3 — Đăng ký & Khôi phục mật khẩu** `[P2 | 390px]`
  - *Nội dung:* Form đăng ký có checkbox *"Nhận email kể chuyện nông trại"* **mặc định bỏ chọn**. Màn quên mật khẩu, thông báo đã gửi (`202`), màn đặt lại mật khẩu (đủ biến thể liên kết hết hạn/đã dùng & thành công).
  - *API ghi chú:* `POST /api/v1/auth/register`, `/forgot-password`, `/reset-password`.
- [x] **T5.4 — Cài đặt tài khoản** `[P2 | 390px]`
  - *Nội dung:* Đổi mật khẩu (`PUT /api/v1/me/password`), Đăng xuất, bật/tắt nhận thư nông trại (`GET/PUT /api/v1/me/marketing-consent`) kèm trạng thái lưu thành công/lỗi thử lại.
- [x] **T5.5 — Sổ địa chỉ** `[P2 | 390px]`
  - *Nội dung:* Danh sách, thêm, sửa, chọn địa chỉ; ghi chú rõ thời điểm áp dụng cho thuê bao; trạng thái sổ trống và địa chỉ ngoài vùng phục vụ.
  - *API ghi chú:* `GET /api/v1/addresses`, `POST /api/v1/addresses`, `PATCH /api/v1/addresses/{addressId}`.
- [x] **T5.6 — Trang tra cứu chứng từ QR công khai** `[P2 | 390px]`
  - *Nội dung:* Không cần đăng nhập. Hiện số chứng từ, ngày phát hành, trạng thái `VALID` / `REVOKED` và mẫu `404` không tìm thấy; nhắc đăng nhập đúng tài khoản để tải bản đầy đủ.
  - *API ghi chú:* `GET /api/v1/invoices/verify/{verificationCode}`.
- [x] **T5.7 — Trang xác nhận hủy nhận thư công khai (`/huy-nhan-thu`)** `[P2 | 390px]`
  - *Nội dung:* Không cần đăng nhập. Đủ 4 trạng thái: Chờ xác nhận, Hủy thành công (`UNSUBSCRIBED`), Đã hủy trước đó (`ALREADY_UNSUBSCRIBED`), Liên kết hết hạn/không hợp lệ (`422`). Nêu rõ email giao dịch vẫn gửi.
  - *API ghi chú:* `POST /api/v1/marketing/unsubscribe/preview`, `/confirm`.
- [x] **T5.8 — Các trang lỗi hệ thống** `[P2 | 390px]`
  - *Nội dung:* Trang `404` (có nút về trang chủ), thông báo hết phiên `401` (đăng nhập lại rồi quay về màn đang xem), lỗi hệ thống `5xx` (nút tải lại trạng thái, tránh gửi lặp lệnh thanh toán).

#### Nhóm C — Vận hành Quản trị (`Quản trị`, `1440px`)
- [x] **T5.9 — Vận hành Đơn giao, Kho & Chi phí/Cảnh báo** `[P2 | 1440px]`
  - *Nội dung:* Bảng đơn có cập nhật trạng thái giao (`PATCH /admin/orders/{id}/status`); màn quản lý tồn SKU + hàng giữ + kỳ chờ hàng + form nhập/điều chỉnh kho kèm lý do (`POST /admin/inventory/{skuId}/adjustments`); màn nhập chi phí chiến dịch theo ngày (`PUT /admin/campaigns/{id}/costs/{spentOn}`) & danh sách cảnh báo nối sang nhật ký.

#### Nhóm D — Ấn phẩm số (`PDF`, `Email`) & Màn hình Demo
- [x] **T5.10 — Mẫu chứng từ PDF khổ A4** `[P2 | Trang PDF]`
  - *Nội dung:* Số chứng từ, mã đơn, ngày phát hành, bảng dòng tiền mẫu (`185.000 đ`), tổng đã trả, mã xác thực và mã QR dẫn đến trang tra cứu công khai.
- [x] **T5.11 — Bộ mẫu Email (Giao dịch & Nông trại)** `[P2 | Trang Email]`
  - *Nội dung:* 1 mẫu Email giao dịch với **3 biến thể** (Xác nhận đơn + nút xem đơn; Lỗi thanh toán + hướng dẫn xử lý; Thông báo tiếp tục + ngày thu/giao kế tiếp) và 1 mẫu **Chuỗi thư kể chuyện nông trại** (ảnh, vùng trồng, câu chuyện, gói liên quan, link hủy nhận).
- [x] **T5.12 — Màn hình điều khiển mô phỏng Demo** `[Tùy chọn | Trang Quản trị | 1440px]`
  - *Nội dung:* Tách khỏi menu vận hành thường; hiển thị giờ mô phỏng, chọn mốc `D0`, `D+2`, `D+5`, nút chạy `processDue` và bảng xem kết quả.

---

### Giai đoạn 6: Nối Prototype, Gắn ghi chú API & Nghiệm thu bàn giao
- [ ] **T6.1 — Nối Prototype Luồng 1 (Khách hàng)** `[Bắt buộc]`
  - *Kiểm tra:* Đi thông suốt từ Trang đích → Trắc nghiệm & Bỏ qua trắc nghiệm → Giỏ → Đăng nhập → Checkout → VNPAY → Kết quả → Mở đơn & PDF → Lịch sử gia hạn & Nhánh quá hạn.
- [ ] **T6.2 — Nối Prototype Luồng 2 (Quản trị viên)** `[Bắt buộc]`
  - *Kiểm tra:* Đi thông suốt từ Sankey → Lọc chéo MRR → Danh sách thuê bao → Chi tiết thuê bao → Chi tiết kỳ → Đơn giao → Quay lại giữ bộ lọc → Xóa lọc → Menu đối soát (thử cả giao bù & hoàn tiền).
- [ ] **T6.3 — Chạy Ca kiểm tra Sankey trên Figma** `[Bắt buộc]`
  - *Kiểm tra:* Dữ liệu mẫu 3 lượt chuyển của 2 thuê bao → Danh sách có đúng **2 dòng**; Mở kỳ thu lần 1 lỗi, lần 2 thành công → chỉ thấy **1 đơn**; Mở kỳ `SKIPPED` → có lý do và không có đơn; Quay lại giữ nguyên bộ lọc & vị trí.
- [ ] **T6.4 — Gắn ghi chú API lên từng khung Figma** `[Bắt buộc]`
  - *Kiểm tra:* Gắn đầy đủ endpoint `/api/v1/...` và mã lỗi/trạng thái chính lên từng khung để nhóm dev tra cứu trực tiếp.
- [ ] **T6.5 — Rà soát Accessibility, Tên khung & Tài nguyên xuất** `[Bắt buộc]`
  - *Kiểm tra:* Tương phản `≥ 4,5:1`, vùng bấm mobile `≥ 44×44 px`, đặt tên khung đúng chuẩn, đánh dấu export ảnh/icon cho Frontend.
- [ ] **T6.6 — Mở quyền chia sẻ & Gửi link bàn giao** `[Bắt buộc]`
  - *Kiểm tra:* Gửi link tệp Figma + link chạy 2 luồng Prototype, mở quyền xem, bình luận và đọc thông số (Inspect) cho cả nhóm.

---

## 4. Nhật ký cập nhật tiến độ (Progress Log)

| Ngày | Giai đoạn / Mã task | Nội dung đã hoàn thành | Ghi chú / Vướng mắc |
|---|---|---|---|
| 19/12/2026 | Khởi tạo | Chốt tài liệu tổng hợp yêu cầu FE và lập kế hoạch 47 đầu việc thiết kế UI. | Sẵn sàng bắt đầu GĐ 1 (`T1.1`). |
| 19/12/2026 | GĐ 1 (`T1.1`, `T1.2`) | Hoàn thành sơ đồ hành trình Khách hàng & Quản trị viên tại `D1 - So do hanh trinh User Flow.md`. | Tiếp theo: `T1.3` & `T1.4` (Wireframe low-fi) hoặc đẩy sơ đồ lên FigJam. |
| 19/12/2026 | GĐ 1 (`T1.3`, `T1.4`) | Hoàn thành Wireframe Low-fi toàn bộ luồng Khách hàng, Admin Dashboard & Đối soát tại `D1 - Wireframe Low-fi (T1.3 - T1.4).md`. | **Xong 100% GĐ 1 (4/4).** Sẵn sàng chuyển sang GĐ 2 (Design System). |
| 19/12/2026 | GĐ 2 (`T2.1`–`T2.5`) | Hoàn thành Design System (màu chuẩn WCAG AA, typography, grid `390px`/`1440px`, Core UI Components, 25 Status Badge tiếng Việt, Header/Sidebar & CSS tokens) tại `D1 - Design System (T2.1 - T2.5).md`. | **Xong 100% GĐ 2 (5/5).** Sẵn sàng chuyển sang GĐ 3 (Thiết kế giao diện Khách hàng). |
| 19/12/2026 | Figma Setup + `Thành phần` | Tạo file Figma `D1 - Thue bao Ca phe & Tra` (`hI9RioxRCDW6PvNJ01UeTZ`), dựng 3 trang (7 Section), 29 Variables, 6 Text Styles (`Be Vietnam Pro`), 9 Core Components & 25 Status Badges trên Figma. | Đã kiểm tra ảnh chụp thực tế. Sẵn sàng vẽ GĐ 3 (`Cửa hàng` & `Tài khoản`) trực tiếp lên Figma. |
| 19/12/2026 | GĐ 3 (`T3.1`–`T3.12`) | Vẽ hoàn chỉnh 13 khung giao diện Khách hàng trực tiếp trên Page 2 (`Cửa hàng` & `Tài khoản`) gồm Landing, Quiz, Gói, Giỏ, Checkout (`185.000 đ`), VNPAY + 4 Kết quả, 8 Biến thể lỗi, Thuê bao + Banner `PAST_DUE`, 6 Hộp thoại xác nhận & Chi tiết đơn giao PDF. | **Xong 100% GĐ 3 (12/12).** Đã kiểm tra screenshot. Tiếp theo: GĐ 4 (Admin Dashboard). |
| 19/12/2026 | GĐ 4 (`T4.1`–`T4.8`) + GĐ 5 (`T5.1`, `T5.2`, `T5.6`, `T5.7`, `T5.10`, `T5.11`) | Cài Stitch CLI `0.14.2`, nạp `DESIGN.md` và dựng 8 màn hình trực quan trên Stitch (`11573841919932156514`): Admin Dashboard, Drill-down Thuê bao/Kỳ, Chi tiết Đơn, Đối soát 2 nhánh, PDF A4, Bộ Email, Trang QR & Hủy nhận thư Mobile. | **Xong 100% GĐ 4 (8/8) & 50% GĐ 5 (6/12) — Tổng 74% (35/47).** Còn lại `T5.3`–`T5.5`, `T5.8`, `T5.9`, `T5.12`. |
| 19/12/2026 | Hoàn tất 100% GĐ 5 + Đồng bộ toàn bộ GĐ 3 lên Stitch | Hoàn thành 4 màn hình cuối GĐ 5 (`T5.3`, `T5.4`, `T5.5`, `T5.8`, `T5.9`, `T5.12`) và chuyển toàn bộ 10 màn hình GĐ 3 (`T3.1`–`T3.12`) từ Figma sang Stitch — tổng cộng **23 nodes** (1 Design System + 22 màn hình) trên cùng 1 canvas Stitch. | **Xong 100% GĐ 1 → GĐ 5 (41/47 — 87%).** Chỉ còn GĐ 6 (Nghiệm thu/Prototype) hoặc chuyển thẳng sang code Next.js. |
| 19/12/2026 | Nâng cấp UX/UI (4 nhóm chuẩn ngành) | Tinh chỉnh trực tiếp 9 màn hình trọng tâm trên Stitch theo chuẩn *Trade Coffee, Blue Bottle, Stripe Billing, Baremetrics, ChartMogul*: thẻ chọn cảm quan, "Khớp 96%", badge "Phổ biến nhất", stepper 3 bước Checkout + trust signals, timeline lịch sử kỳ, Hero 4 KPI + Sankey làm mờ luồng phụ + tooltip `ⓘ` công thức, stepper 2 bước Đối soát, hairline PDF A4 & Email. | Đã xem trước trên Stitch. Sẵn sàng chốt thiết kế & bắt tay code Frontend Next.js. |
| 20/12/2026 | Sửa toàn bộ biên bản nghiệm thu (`A1`–`A6` & Mục 3) | Sửa tại chỗ 17 màn hình hiện có theo đúng 4 bộ dữ liệu mẫu Mục 4 (`SUB-001/ORD-001/ORD-002`, `SUB-003` quá hạn `D0→D+2→D+5`, `SUB-004/VNP12345` đối soát, `SUB-005 & SUB-006` Sankey `520.000 đ` MRR), chuẩn hóa `30/18/12 SKU`, bỏ mã kỹ thuật, sửa trang công khai QR/Hủy nhận thư đúng API, sửa touch target `44×44px` và **bổ sung đủ 6 khung Mobile `390px`** còn thiếu (tổng **29 đối tượng**). | Trạng thái: Đã vẽ xong trên Stitch; giữ `A2`, `A5`, `A6` ở trạng thái chờ kiểm tra lại sau đợt chỉnh sửa theo phiếu `20/12`. |
| 20/12/2026 | Thực hiện Phiếu chỉnh sửa 6 mục (`Mục 1–6`) | Cập nhật tài liệu (tương phản `#6F3B24` `9,02:1` / `#6E6660` `5,63:1`, `PAST_DUE` kỳ, `PATCH /api/v1/addresses/{addressId}`, bảng tổng `29` đối tượng, Sankey `SUB-005/006`, Churn `20%`) và sửa toàn bộ màn hình Stitch theo Mục 1–5. | Đã hoàn thiện phần vẽ & đồng bộ; chờ kiểm tra lại `A2`, `A5`, `A6` và nối 2 link prototype (`T6.1`–`T6.6`). |
