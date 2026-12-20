# D.1 — Sơ đồ hành trình người dùng (User Flows: T1.1 & T1.2)

Tài liệu này hoàn thiện **T1.1 (Hành trình Khách hàng)** và **T1.2 (Hành trình Quản trị viên)** thuộc **Giai đoạn 1 (`Phác thảo`)** của [D1 - Ke hoach va Tien do Thiet ke UI.md](./D1%20-%20Ke%20hoach%20va%20Tien%20do%20Thiet%20ke%20UI.md).

---

## T1.1 — Sơ đồ hành trình Khách hàng (Customer User Flow)

Để dễ vẽ trên trang Figma `Phác thảo` và nối Prototype không bị rối, hành trình Khách hàng được chia làm 2 phần nối tiếp nhau:
1. **Phần 1A:** Thu hút → Chọn gói → Giỏ tạm → Checkout → VNPAY Sandbox → Kết quả & Đơn giao.
2. **Phần 1B:** Quản lý thuê bao → 6 thao tác tự phục vụ → Nhánh Quá hạn (`PAST_DUE`) & Các trang công khai.

### Phần 1A: Luồng mua hộp đầu & Thanh toán VNPAY Sandbox

```mermaid
flowchart TD
    Start["Trang đích chiến dịch (UTM / Ưu đãi 50% hộp đầu)"]
    Start -->|"Tìm gu của tôi"| Quiz["Trắc nghiệm khẩu vị (Tiến độ / Quay lại)"]
    Start -->|"Xem các gói"| Catalog["Danh mục SKU & Gói (Tìm kiếm / Lọc đa tiêu chí)"]
    Quiz -->|"Bỏ qua"| Catalog
    Quiz -->|"Hoàn tất"| QuizResult{"Có gói khớp khẩu vị?"}
    QuizResult -->|"Có"| PlanDetail["Chi tiết gói (/goi/slug: Khẩu vị, Chu kỳ 2 tuần / 1 tháng)"]
    QuizResult -->|"Không khớp"| Catalog
    Catalog -->|"Xem SKU"| SkuDetail["Chi tiết SKU (/san-pham/slug: Gói tương thích / Phụ kiện)"]
    SkuDetail --> PlanDetail
    Catalog --> PlanDetail

    PlanDetail -->|"Thêm vào giỏ"| TempCart["Giỏ tạm (Sửa cấu hình / Thêm-xóa phụ kiện 1 lần - Chưa giữ hàng)"]
    TempCart --> AuthCheck{"Đã đăng nhập?"}
    AuthCheck -->|"Chưa"| Login["Đăng nhập / Đăng ký (Giữ nguyên giỏ tạm)"]
    Login --> CheckoutAddr["Checkout - Bước 1: Chọn / Thêm địa chỉ giao"]
    AuthCheck -->|"Rồi"| CheckoutAddr

    CheckoutAddr --> GoongCheck{"Goong định vị & Kiểm vùng"}
    GoongCheck -->|"Ngoài 10 km (422)"| OutArea["Báo ngoài vùng phục vụ -> Đổi địa chỉ"]
    OutArea --> CheckoutAddr
    GoongCheck -->|"Lỗi dịch vụ (503)"| LookupErr["Giữ dữ liệu đã nhập -> Thử lại"]
    LookupErr --> CheckoutAddr
    GoongCheck -->|"Vùng A (20.000 đ) / Vùng B (35.000 đ)"| CreateCheckout["Tạo phiên Checkout (POST /checkouts)"]

    CreateCheckout --> CheckoutConflict{"Kết quả tạo phiên?"}
    CheckoutConflict -->|"409 OUT_OF_STOCK"| ErrStock["Báo hết hàng -> Đổi gói / Sửa giỏ"]
    CheckoutConflict -->|"409 PROMOTION_RESERVED"| ErrPromoRes["Ưu đãi giữ ở phiên khác -> Quay lại phiên cũ / Chờ hết hạn"]
    CheckoutConflict -->|"409 CHECKOUT_INTENT_COMPLETED"| ErrDone["Đã thanh toán lượt mua này -> Mở đơn đã có"]
    CheckoutConflict -->|"201 ALREADY_USED"| ConfirmFull["Hiện 'Đã dùng ưu đãi 50%' - Tổng 305.000 đ -> Xác nhận lại"]
    CheckoutConflict -->|"201 APPLIED"| ConfirmDisc["Tổng 185.000 đ (Giảm 50% hộp) + Kỳ sau 260.000 đ"]

    ConfirmFull --> Timer["Đồng hồ giữ hàng 15 phút (expiresAt) + Tick đồng ý gia hạn mô phỏng"]
    ConfirmDisc --> Timer

    Timer -->|"Hết 15 phút (CHECKOUT_EXPIRED)"| Expired["Phiên hết hạn -> Nút tạo phiên mới (replacesCheckoutId)"]
    Expired --> CreateCheckout
    Timer -->|"Bấm Thanh toán"| PayCheck{"Kiểm tra trước khi gọi VNPAY"}
    PayCheck -->|"409 PREVIOUS_PAYMENT_UNRESOLVED"| ErrUnres["Lần thu trước đang xác minh -> Mở kết quả cũ, khóa thu mới"]
    PayCheck -->|"409 PAYMENT_REVIEW_PENDING"| ErrRev["Cần đối soát -> Khóa thanh toán lại, xem trạng thái"]
    PayCheck -->|"Hợp lệ"| Vnpay["VNPAY Sandbox (Khung giữ chỗ trang ngoài)"]

    Vnpay --> Result["Trang kết quả (/checkout/result?vnp_TxnRef=...)"]
    Result --> ResultState{"Trạng thái giao dịch?"}
    ResultState -->|"VERIFYING (Return URL về trước IPN)"| Polling["Hiển thị 'Đang xác minh' -> Tự đọc lại trạng thái"]
    Polling --> ResultState
    ResultState -->|"FAILED (Còn hạn)"| RetryVnpay["Báo thanh toán thất bại -> Cho thử lại"]
    RetryVnpay --> Timer
    ResultState -->|"NEEDS_REVIEW (Tiền về muộn)"| LatePay["Hiển thị 'Cần đối soát' -> Chờ quản trị viên xử lý"]
    ResultState -->|"PAID"| OrderSuccess["Thành công: Kích hoạt thuê bao -> Chi tiết đơn giao & Tải PDF (QR)"]
```

### Phần 1B: Luồng quản lý thuê bao, Quá hạn & Trang công khai

```mermaid
flowchart TD
    SubHome["Chi tiết thuê bao (Tách nhãn: Thuê bao / Kỳ / Đơn giao)"]
    SubHome --> PeriodList["Lịch sử các kỳ (PAID / SKIPPED có lý do / PAYMENT_FAILED)"]
    PeriodList --> PeriodDetail["Chi tiết 1 kỳ (Danh sách lần thử -> 1 Đơn giao duy nhất)"]
    PeriodDetail --> OrderView["Chi tiết đơn giao & Tải PDF"]

    SubHome --> SubState{"Trạng thái thuê bao?"}
    SubState -->|"ACTIVE"| SelfService["6 thao tác tự phục vụ (Áp dụng mốc chốt 09:00 trước giao 2 ngày)"]
    SubState -->|"PAUSED"| ResumeOnly["Hộp thoại: Tiếp tục sớm (Báo trước >= 3 ngày)"]
    SubState -->|"PAST_DUE"| PastDueBanner["Banner quá hạn: Số tiền + Hạn tự hủy pastDueUntil (UTC+7)"]

    SelfService --> Act1["Đổi gói / Chu kỳ"]
    SelfService --> Act2["Sửa địa chỉ & Khẩu vị"]
    SelfService --> Act3["Đổi phương thức mô phỏng"]
    SelfService --> Act4["Tạm dừng (Tối đa 60 ngày)"]
    SelfService --> Act5["Hủy thuê bao"]

    Act5 --> CancelCheck{"Còn giao dịch đang xác minh?"}
    CancelCheck -->|"Không (200)"| Cancelled["Trạng thái: Đã hủy (Đơn đã trả vẫn giao)"]
    CancelCheck -->|"Có (202)"| CancelPending["Trạng thái: Đã yêu cầu hủy (Khóa thu mới, chờ đối soát)"]

    PastDueBanner -->|"Khóa Đổi gói & Tạm dừng"| PastDueAct{"Hành động của khách"}
    PastDueAct -->|"Đổi phương thức"| Act3
    PastDueAct -->|"Thử lại thanh toán"| RetryCheck{"Kiểm tra retryAllowed?"}
    RetryCheck -->|"Được phép (202)"| RetryRun["Ghi yêu cầu thu lại -> Thành công: Bỏ banner & Mở đơn"]
    RetryCheck -->|"Đang xác minh / Chờ đối soát"| RetryBlocked["Khóa nút thử lại -> Báo hoãn tự hủy"]
    RetryCheck -->|"Thiếu hàng"| StockWait["Báo chờ bổ sung hàng"]
    PastDueAct -->|"Hủy thuê bao"| Act5

    PublicQR["Trang công khai: Quét QR chứng từ"] --> VerifyQR{"GET /invoices/verify/code"}
    VerifyQR -->|"VALID / REVOKED"| ShowQR["Hiện số chứng từ, ngày phát hành, trạng thái (Nhắc login để tải PDF)"]
    VerifyQR -->|"404"| NotFoundQR["Không tìm thấy chứng từ"]

    PublicUnsub["Trang công khai: /huy-nhan-thu#token=..."] --> StripToken["Đọc token vào RAM -> Xóa ngay #token khỏi URL"]
    StripToken --> UnsubPreview["POST /unsubscribe/preview (Giữ nguyên lựa chọn)"]
    UnsubPreview -->|"CONFIRM_REQUIRED"| UnsubBtn["Khách bấm Xác nhận -> POST /unsubscribe/confirm -> Đã hủy (Email giao dịch vẫn gửi)"]
    UnsubPreview -->|"ALREADY_UNSUBSCRIBED"| UnsubDone["Thông báo đã hủy nhận thư trước đó"]
    UnsubPreview -->|"422 Hết hạn / Sai"| UnsubErr["Liên kết không hợp lệ hoặc đã hết hạn"]
```

---

## T1.2 — Sơ đồ hành trình Quản trị viên (Admin User Flow)

Hành trình Quản trị viên bao gồm 2 luồng trọng tâm:
1. **Luồng 2A (Ưu tiên 1):** Dashboard tương tác (Sankey ↔ Lọc chéo MRR) → Drill-down Thuê bao → Kỳ → Đơn giao → Quay lại giữ bộ lọc.
2. **Luồng 2B (Ưu tiên 2 bắt buộc):** Xử lý hàng chờ Đối soát tiền đến muộn (`reconcile` → `ACCEPT_WITH_NEW_STOCK` hoặc `REFUND_FULL`).

### Phần 2A: Dashboard Sankey ↔ MRR & Drill-down (Ca kiểm tra 3 lượt chuyển / 2 thuê bao)

```mermaid
flowchart TD
    AdminDash["Admin Dashboard (Bộ lọc: Ngày UTC+7, Gói, Chu kỳ, Kênh + Filter Chips)"]
    AdminDash --> Charts["Các khối biểu đồ ECharts: Sankey, MRR, Churn, Phễu, CAC/LTV 90 ngày, Kho SKU, Cảnh báo"]

    Charts -->|"Bấm 1 luồng Sankey (3 lượt chuyển / 2 thuê bao: SUB-005 & SUB-006)"| CrossFilter["Lọc chéo MRR theo phân đoạn (2 x 260.000 = 520.000 đ/tháng)"]
    CrossFilter -->|"Mở danh sách thuê bao"| SubDrill["Danh sách thuê bao phân đoạn (Đúng 2 dòng: SUB-005 & SUB-006)"]
    CrossFilter -->|"Mở bảng đơn dùng chung"| OrderDrill["Bảng đơn giao (Lọc theo appliedAt · Cảnh báo giao thất bại mở đơn Giao thất bại)"]

    SubDrill -->|"Chọn SUB-005"| AdminSubDetail["Chi tiết đúng hồ sơ SUB-005 (Gói Mix, trạng thái, paidPeriodCount, lịch sử kỳ)"]
    AdminSubDetail -->|"Mở kỳ có 2 lần thu"| AdminPeriodPaid["Chi tiết kỳ PAID của SUB-005: Lần 1 FAILED, Lần 2 SUCCEEDED -> Chỉ 1 nút mở đơn #ORD-005"]
    AdminSubDetail -->|"Mở kỳ SKIPPED"| AdminPeriodSkip["Chi tiết kỳ SKIPPED của SUB-005: Hiện lý do bỏ qua, ẩn nút mở đơn"]

    AdminPeriodPaid -->|"Mở đơn"| AdminOrderDetail["Chi tiết đơn giao #ORD-005 (Cập nhật tiến độ nếu có quyền)"]
    OrderDrill --> AdminOrderDetail

    AdminOrderDetail -->|"Quay lại"| BackSub["Khôi phục đúng danh sách, bộ lọc, số trang và vị trí cuộn"]
    BackSub -->|"Bấm 'Xóa tất cả' bộ lọc"| ResetDash["Bỏ phân đoạn ở cả MRR và danh sách -> Về toàn bộ hệ thống"]
```

### Phần 2B: Luồng Đối soát tiền đến muộn & Vận hành

```mermaid
flowchart TD
    AdminMenu["Menu Quản trị"]
    AdminMenu -->|"Đối soát thanh toán"| Queue["Danh sách khoản chờ (Mặc định queue=OPEN, tìm txnRef, lọc trạng thái)"]
    AdminMenu -->|"Vận hành thường ngày"| Ops["Đơn giao / Tồn kho SKU & Điều chỉnh kho / Chi phí chiến dịch / Cảnh báo & Nhật ký"]
    AdminMenu -->|"Môi trường Demo (Tách riêng)"| DemoCtrl["Màn mô phỏng Demo: Chọn D0 / D+2 / D+5 -> Chạy processDue"]

    Queue -->|"Mở 1 hồ sơ"| CaseDetail["Hồ sơ đối soát (Lịch sử thu, kho, ưu đãi, phiên thay thế, actions[])"]
    CaseDetail --> NeedVerify{"Trạng thái VERIFYING / Chưa rõ?"}
    NeedVerify -->|"Có"| Reconcile["Bấm 'Đối soát với VNPAY' (POST /reconcile -> 202 QUEUED, khóa quyết định)"]
    Reconcile -->|"Tải lại hồ sơ"| CaseDetail
    NeedVerify -->|"Đã xác nhận SUCCEEDED & reviewState=PENDING"| Decision{"Chọn quyết định (POST /resolution + reviewVersion + Lý do)"}

    Decision -->|"409 REVIEW_CHANGED / BLOCKED"| ReloadCase["Thông báo xung đột -> Tự tải lại hồ sơ mới nhất"]
    ReloadCase --> CaseDetail

    Decision -->|"ACCEPT_WITH_NEW_STOCK"| CheckStock{"Đủ hàng + Ưu đãi hợp lệ + Khách đồng ý lịch + Không có giao dịch cạnh tranh?"}
    CheckStock -->|"Không đủ điều kiện"| LockAccept["Khóa nút Giao bù & hiển thị blockedReason"]
    CheckStock -->|"Hợp lệ (200)"| Accepted["Tạo 1 đơn giao bù theo lịch mới -> Đóng hồ sơ"]

    Decision -->|"REFUND_FULL (202)"| RefundPending["Trạng thái: Đang chờ hoàn tiền (REFUND_PENDING)"]
    RefundPending -->|"Nhà cung cấp xác nhận"| Refunded["Trạng thái: Đã hoàn tiền (REFUNDED) -> Đóng hồ sơ (Thu hồi QR nếu hoàn đơn)"]
```

---

## Kiểm tra khớp tiêu chí `T1.1` & `T1.2`
- [x] Thể hiện đầy đủ luồng chính và toàn bộ nhánh rẽ lỗi/ngoại lệ của khách hàng (địa chỉ Goong, 8 biến thể checkout, VNPAY Return URL trước IPN, quá hạn `pastDueUntil`, hủy khi đang xác minh, QR công khai & hủy nhận thư công khai).
- [x] Thể hiện đầy đủ luồng quản trị viên: lọc chéo Sankey ↔ MRR, ca kiểm tra 3 lượt chuyển / 2 thuê bao, kỳ 2 lần thu → 1 đơn, kỳ `SKIPPED`, giữ bộ lọc khi quay lại và cả 2 nhánh đối soát tiền đến muộn.
