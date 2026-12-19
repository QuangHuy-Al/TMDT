# D.1 — Tổng hợp mô tả & yêu cầu Frontend (Website thuê bao cà phê rang xay & trà định kỳ)

Tài liệu này tổng hợp toàn bộ mô tả nghiệp vụ, yêu cầu giao diện (UI/UX), hợp đồng API, SEO, Event Tracking, Dashboard tương tác và tiêu chí nghiệm thu thuộc phạm vi **Frontend** của đồ án **D.1 (B2C Subscription Box)**, được trích xuất thống nhất từ:
- `D1 - Dac ta chuc nang nghiep vu.docx`
- `D1 - ERD PostgreSQL va API.md`
- `D1 - Phan cong thiet ke giao dien.docx`
- `ĐỒ ÁN CUỐI KỲ môn TMĐT (1).pdf` & `DANH SÁCH ĐỀ TÀI CUỐI MÔN TMĐT (2).pdf`

> **Lưu ý đồng bộ API:** 5 hạng mục ghi *"Cần bổ sung hoặc thống nhất với nhóm backend"* trong file phân công thiết kế giao diện (hồ sơ quản trị, `promotionEligible`/`promotionReason`, hủy nhận thư công khai, sổ địa chỉ & đổi mật khẩu, đối soát & `pausedCount`) **đều đã được bổ sung và chốt chính thức** trong `D1 - ERD PostgreSQL va API.md`.

---

## 1. Kiến trúc, Công nghệ & Triển khai Frontend

| Hạng mục | Yêu cầu cụ thể |
|---|---|
| **Framework & UI** | **Next.js (App Router)**, React, TypeScript, Tailwind CSS. |
| **Trực quan hóa dữ liệu** | **Apache ECharts** (khuyến nghị chuẩn cho Sankey, MRR, Churn, lọc chéo và tooltip đa chiều). |
| **Gọi API cùng origin** | Cấu hình `rewrites` trong `next.config` chuyển tiếp `/api/*` sang URL HTTPS công khai của Spring Boot để cookie phiên (`HttpOnly`, `Secure`, `SameSite=Lax`) và CSRF token hoạt động cùng origin. |
| **Nguyên tắc bảo mật FE** | Tuyệt đối không lưu khóa Goong, VNPAY, Resend hay chuỗi kết nối CSDL ở Frontend; không gọi trực tiếp Supabase Data API (đã tắt). Mọi dữ liệu đi qua `/api/v1/*`. Chống XSS bằng cơ chế escape mặc định của React, không render HTML thô từ dữ liệu người dùng nhập. |
| **Triển khai Demo** | Web Service Node.js trên **Render Free** (khu vực Singapore), lệnh `npm ci`, `npm run build`, `npm run start`. Lưu ý Render Free tự ngủ sau 15 phút không truy cập — cần đánh thức cả FE & BE trước khi bảo vệ. |

---

## 2. Quy chuẩn giao diện, Hiển thị & Bàn giao thiết kế (Figma)

### 2.1. Thứ tự ưu tiên & Breakpoints
| Mức ưu tiên | Phạm vi & Kích thước |
|---|---|
| **Ưu tiên 1 – Khách hàng** | Hoàn chỉnh luồng mua hộp đầu và quản lý thuê bao ở **Mobile `390px`** và **Desktop `1440px`**. Các nhánh lỗi/trạng thái phụ minh họa bằng biến thể (ít nhất 1 cỡ). |
| **Ưu tiên 1 – Quản trị** | Hoàn chỉnh Dashboard (Sankey ↔ MRR → Danh sách/Chi tiết thuê bao → Đơn giao) ở **Desktop `1440px`**, ghi chú cách thu gọn bảng, bộ lọc và biểu đồ trên màn hình hẹp. |
| **Ưu tiên 2 – Bắt buộc** | Mỗi màn hình hỗ trợ 1 cỡ (`390px` cho khách, `1440px` cho quản trị). Nối đủ cả 2 nhánh xử lý tiền đến muộn (giao bù & hoàn tiền). Dựng mẫu PDF A4 và mẫu Email. |
| **Tùy chọn – Demo** | Màn hình điều khiển mô phỏng dành riêng cho Admin trong môi trường `demo` (tách khỏi menu vận hành thường ngày). |

### 2.2. Quy chuẩn định dạng & Accessibility
- **Tiền tệ:** VND nguyên, định dạng `185.000 đ` (dấu chấm phân cách hàng nghìn, đơn vị `đ`).
- **Ngày & Giờ:** Ngày `dd/MM/yyyy`, giờ `HH:mm (UTC+7)`.
- **Số tiền mẫu dùng chung (Checkout, Đơn, PDF, Email):** Hộp `240.000 đ` + phụ kiện `45.000 đ` + phí giao `20.000 đ` − giảm 50% hộp đầu `120.000 đ` = **`185.000 đ`** hôm nay. Kỳ gia hạn tiếp theo (loại phụ kiện, bỏ ưu đãi) = **`260.000 đ`**. Nếu tài khoản đã dùng ưu đãi 50%, tổng hộp đầu = **`305.000 đ`**.
- **Accessibility:** Tương phản chữ tối thiểu `4,5:1`; vùng bấm trên di động tối thiểu `44 × 44 px`; mọi trạng thái đều có **chữ hoặc biểu tượng** đi kèm màu sắc.
- **Biến thể component (Auto Layout):** Nút, ô nhập, thẻ, bảng, bộ lọc, hộp thoại có đủ biến thể: thường, focus, đang xử lý (loading), bị khóa (disabled), lỗi (error) và trống (empty).

### 2.3. Tổ chức tệp & Kiểm tra Prototype Figma
- **7 trang Figma:** `Phác thảo`, `Thành phần`, `Cửa hàng`, `Tài khoản`, `Quản trị`, `PDF`, `Email`. Đặt tên khung theo quy tắc: `<Màn hình> / <Trạng thái> / <Chiều rộng>`.
- **2 điểm bắt đầu Prototype:**
  1. *Khách hàng:* Trang đích → chọn gói qua trắc nghiệm & bỏ qua trắc nghiệm → Giỏ tạm → Đăng nhập → Checkout → khung giữ chỗ VNPAY → Trang kết quả → Mở đơn & tải PDF → Lịch sử gia hạn & nhánh quá hạn.
  2. *Quản trị viên:* Chọn 1 luồng Sankey → kiểm tra lọc chéo MRR → mở danh sách thuê bao → chọn 1 thuê bao → mở 1 kỳ xem nhiều lần thu → đi tới đơn giao → quay về danh sách (giữ lọc & trang) → xóa bộ lọc → mở menu đối soát thử cả 2 nhánh giao bù & hoàn tiền.
- **Ca kiểm tra Sankey trên Figma:** Mẫu 3 lượt chuyển gói của 2 thuê bao → danh sách thuê bao phải có đúng **2 dòng**. Mở 1 thuê bao có kỳ thu lần đầu lỗi, lần sau thành công → chỉ thấy **1 đơn giao**. Mở 1 kỳ `SKIPPED` → hiện lý do và không có nút mở đơn.

---

## 3. Hạ tầng gọi API & Xử lý chung trên Frontend

Tất cả API nghiệp vụ dùng tiền tố `/api/v1` (trừ IPN của VNPAY là giao tiếp server-to-server). Trường JSON dùng `camelCase`.

1. **Xác thực phiên & CSRF:**
   - Gọi `GET /api/v1/auth/csrf` (cho phép gọi cả khi chưa đăng nhập) để lấy `{ token, headerName }`.
   - Mọi request ghi (`POST`, `PUT`, `PATCH`, `DELETE`) từ trình duyệt phải gửi CSRF token dưới đúng `headerName`.
   - **Bắt buộc lấy lại CSRF token mới** ngay sau khi đăng nhập hoặc đăng xuất.
   - Các phản hồi phiên/thông tin cá nhân/CSRF dùng `Cache-Control: no-store`.
2. **Idempotency-Key:**
   - Sinh UUID và gửi qua header `Idempotency-Key` cho các thao tác: tạo checkout, tạo thanh toán VNPAY, đổi phương thức, thử lại thanh toán, đổi gói, hủy thuê bao, nhập/điều chỉnh kho, yêu cầu đối soát (`reconcile`) và quyết định đối soát (`resolution`).
   - Cùng khóa + cùng nội dung → nhận lại kết quả cũ; cùng khóa + khác nội dung → `409 IDEMPOTENCY_CONFLICT`.
3. **Phân trang chuẩn:** Query `page` (bắt đầu từ `0`), `size` (`1–100`, mặc định `20`). Response có dạng `{ items, page, size, total }`.
4. **Xử lý mã lỗi chuẩn `{ "code": "...", "message": "..." }`:**
   - `401`: Phiên hết hạn/chưa đăng nhập → chuyển đăng nhập rồi điều hướng lại màn đang xem.
   - `403`: Không đủ quyền chức năng → ẩn hoặc khóa liên kết/nút thao tác.
   - `404`: Không tìm thấy đối tượng trong phạm vi cho phép → hiển thị trang 404 có nút về trang chủ.
   - `409`: Xung đột trạng thái/tồn kho/phiên bản → hiện thông báo nghiệp vụ rõ ràng, tải lại dữ liệu mới, **không tự gửi lại lệnh thanh toán**.
   - `422`: Dữ liệu đầu vào hoặc quy tắc nghiệp vụ không hợp lệ → hiện lỗi cạnh trường tương ứng.
   - `503`: Dịch vụ tra địa chỉ tạm lỗi → giữ nguyên dữ liệu người dùng đang nhập để thử lại.

---

## 4. Bảng mã trạng thái & Nhãn tiếng Việt thống nhất

Frontend tách riêng trạng thái của **Thuê bao**, **Kỳ thuê bao**, **Lần thu / Đối soát** và **Đơn giao** để người dùng biết chính xác khoản nào cần xử lý.

### 4.1. Thuê bao & Kỳ thuê bao
| Đối tượng | Mã trạng thái / Điều kiện | Nhãn tiếng Việt & Hành vi hiển thị |
|---|---|---|
| **Thuê bao** | `PENDING_ACTIVATION` | **Chờ kích hoạt** (đang mua hộp đầu). |
| **Thuê bao** | `ABANDONED` | **Đã đóng phiên** (lượt mua bỏ dở, chỉ hiện trong lịch sử phiên liên quan). |
| **Thuê bao** | `ACTIVE` | **Đang hoạt động**. |
| **Thuê bao** | `PAUSED` | **Tạm dừng** (hiển thị ngày tự tiếp tục và nút tiếp tục sớm). |
| **Thuê bao** | `PAST_DUE` | **Quá hạn** (hiển thị banner số tiền, hạn tự hủy và 2 nút thử lại / đổi phương thức). |
| **Thuê bao** | `cancelRequestedAt != null` & chưa hủy xong | **Đã yêu cầu hủy** (nhãn suy ra; khóa thu mới nhưng vẫn hiển thị trạng thái khoản đang xác minh). |
| **Thuê bao** | `CANCELLED` | **Đã hủy** (hiển thị ngày hiệu lực, lý do và lịch sử đã thanh toán). |
| **Kỳ** | `SCHEDULED` | **Đã lên lịch**. |
| **Kỳ** | `WAITING_STOCK` | **Chờ hàng** (báo chưa thu tiền và sẽ cập nhật lịch khi đủ hàng). |
| **Kỳ** | `AWAITING_PAYMENT` | **Chờ thanh toán**. |
| **Kỳ** | `PAYMENT_FAILED` | **Thanh toán thất bại** (hiển thị mốc thử tự động tiếp theo nếu còn). |
| **Kỳ** | `VERIFYING` | **Đang xác minh** (chưa rõ kết quả, khóa thu mới). |
| **Kỳ** | `NEEDS_REVIEW` | **Cần đối soát** (tiền đã về nhưng chưa thể ghi nhận cho kỳ, khóa thu mới). |
| **Kỳ** | `SKIPPED` | **Đã bỏ qua kỳ này** (dùng `skipReason` giải thích, ví dụ hộp trước giao trễ; ẩn nút mở đơn). |
| **Kỳ** | `PAID` / `CLOSED` | **Đã thanh toán** / **Đã đóng kỳ** (nếu có lần thu thừa cần xử lý, kỳ đã trả vẫn giữ nhãn **Đã thanh toán**). |

### 4.2. Đơn giao & Đối soát / Hoàn tiền
| Đối tượng | Mã trạng thái / Quyết định | Nhãn tiếng Việt & Hành vi hiển thị |
|---|---|---|
| **Đơn giao** | `PREPARING`, `PACKING`, `SHIPPING`, `DELIVERED`, `DELIVERY_FAILED` | Chờ chuẩn bị → Đang đóng gói → Đang giao → Đã giao / Giao thất bại (kèm lý do). |
| **Đối soát** | `ACCEPT_WITH_NEW_STOCK` | **Giữ hàng và xác nhận giao bù** (hiển thị 1 đơn giao và lịch đã thống nhất sau khi chấp nhận). |
| **Đối soát** | `REFUND_FULL` | **Hoàn toàn bộ tiền** (hoàn trên giao dịch chưa tạo đơn hoặc khoản thu thừa). |
| **Hoàn tiền** | `REFUND_PENDING` / `REFUNDED` | **Đang chờ hoàn tiền** / **Đã hoàn tiền** (chỉ đổi sang *Đã hoàn tiền* sau khi có xác nhận hoàn thành công). |

---

## 5. Chi tiết màn hình, Nghiệp vụ & Hợp đồng API

### 5.1. Cửa hàng công khai (Storefront)
1. **Trang đích chiến dịch (`/`):**
   - Giới thiệu hộp cà phê rang xay & trà định kỳ, nổi bật ưu đãi **giảm 50% hộp đầu**.
   - Hai nút CTA chính: **"Tìm gu của tôi"** (vào trắc nghiệm) và **"Xem các gói"** (vào danh mục/gói).
   - Nhận và giữ bộ tham số UTM (`utm_source`, `utm_medium`, `utm_campaign`) cho phiên truy cập.
2. **Trắc nghiệm khẩu vị & Kết quả:**
   - API: `GET /api/v1/quiz` (lấy phiên bản, câu hỏi, lựa chọn) → `POST /api/v1/quiz-results` (gửi `quizVersion`, `answers`).
   - Thu thập hương vị, độ đậm, cách pha; có thanh tiến độ, nút quay lại và nút bỏ qua.
   - Hiển thị gói gợi ý kèm lý do ngắn; nếu không khớp gói nào thì dẫn về danh mục gợi ý chung.
3. **Danh mục & Chi tiết sản phẩm (`/san-pham/{slug}`):**
   - API: `GET /api/v1/catalog/skus` (tìm theo tên/mã `q`, lọc kết hợp `category` (`COFFEE`/`TEA`/`ACCESSORY`), `origin`, `roastLevel`, `brewMethod`, `teaStyle`, `flavor`, phân trang, sắp xếp theo tên/ngày công bố) và `GET /api/v1/catalog/skus/{slug}`.
   - Dữ liệu demo gồm **60 SKU** (30 cà phê, 18 trà, 12 phụ kiện). SKU ẩn hoặc chưa công bố trả `404`.
   - Trang chi tiết hiển thị bộ ảnh theo thứ tự, mô tả, breadcrumb, các gói tương thích (với cà phê/trà) hoặc giá mua kèm 1 lần (với phụ kiện).
4. **Chi tiết gói thuê bao (`/goi/{slug}`):**
   - API: `GET /api/v1/plans`, `GET /api/v1/plans/{slug}`.
   - Hiển thị thành phần hộp, chọn khẩu vị (cà phê: mức rang & cách pha; trà: dòng trà/hương vị), chọn chu kỳ **2 tuần (`BIWEEKLY`)** hoặc **1 tháng (`MONTHLY`)**.
   - Đặt **giá hộp đầu** cạnh **giá định kỳ các kỳ sau** và lịch giao dự kiến.
5. **Giỏ tạm (trước checkout):**
   - API phụ kiện: `GET /api/v1/addons`.
   - Cho sửa cấu hình gói, thêm/đổi số lượng/xóa phụ kiện mua kèm 1 lần.
   - **Quan trọng:** Giỏ tạm **chưa giữ hàng và chưa chạy đồng hồ 15 phút**. Nếu khách chưa đăng nhập khi bấm thanh toán → chuyển đăng nhập, giữ nguyên gói đã chọn để quay lại đúng bước checkout.

---

### 5.2. Thanh toán hộp đầu (Checkout) & Kết quả VNPAY
1. **Địa chỉ giao hàng & Phí vận chuyển:**
   - Chọn địa chỉ từ sổ (`GET /api/v1/addresses`) hoặc tạo mới (`POST /api/v1/addresses` với `recipientName`, `phone`, `addressLine`).
   - Hiển thị vùng giao và phí ship do backend tính qua Goong (Vùng A `0–5 km`: `20.000 đ`; Vùng B `>5–10 km`: `35.000 đ`).
   - Xử lý lỗi: `422 OUTSIDE_SERVICE_AREA` (ngoài 10 km → báo ngoài vùng, cho đổi địa chỉ); `503 ADDRESS_LOOKUP_UNAVAILABLE` (giữ nguyên dữ liệu đang nhập để thử lại).
2. **Tạo phiên Checkout & Xác nhận chi phí:**
   - API: `POST /api/v1/checkouts` (gửi `planVersionId`, `addressId`, `preferences`, `addons[]`, `consentToSimulatedRenewal`, và `replacesCheckoutId` nếu mở phiên thay thế sau khi hết hạn).
   - Hiển thị chi tiết tiền: giá hộp, phụ kiện, phí giao, giảm giá, tổng kỳ này, kèm giá định kỳ và ngày thu/giao kế tiếp.
   - **Tách riêng 2 ô đồng ý:** Ô đồng ý liên kết phương thức thanh toán định kỳ mô phỏng (`consentToSimulatedRenewal` — bắt buộc) tách biệt hoàn toàn với lựa chọn nhận email tiếp thị.
   - **Quy tắc hiển thị ưu đãi 50% (`FIRST_BOX_50`):**
     - `promotionEligible = true`, `promotionReason = "APPLIED"` → giảm 50% riêng giá hộp.
     - `promotionEligible = false`, `promotionReason = "ALREADY_USED"` → **chỉ trong trường hợp này** mới hiển thị *"Đã dùng ưu đãi 50%"* và tổng nguyên giá để khách xác nhận lại trước khi trả. (Không dùng `discountVnd === 0` để suy luận).
   - **Đồng hồ giữ hàng 15 phút:** Chỉ bắt đầu chạy sau khi `POST /checkouts` trả `201`. Khi tải lại trang, gọi `GET /api/v1/checkouts/{checkoutId}` và bám đúng `expiresAt` đã lưu. Hết hạn thì dừng thanh toán trên phiên cũ.
3. **Chuyển hướng VNPAY & Trang kết quả (`/checkout/result`):**
   - API thanh toán: `POST /api/v1/checkouts/{checkoutId}/payments/vnpay` → nhận `paymentAttemptId`, `txnRef`, `redirectUrl` và chuyển hướng sang VNPAY Sandbox (trên Figma dựng khung giữ chỗ *"VNPAY Sandbox – trang bên ngoài"*).
   - Trang `/checkout/result` nhận `vnp_TxnRef` từ query → gọi `GET /api/v1/payments/vnpay/{txnRef}/status`.
   - Nếu Return URL về trước IPN → hiển thị **"Đang xác minh"** và tự động đọc lại trạng thái cho tới khi có kết quả (`PAID`, `FAILED`, `EXPIRED`, `NEEDS_REVIEW`). Khi `PAID` → hiện nút mở đơn và tải PDF.
4. **8 biến thể lỗi/xung đột cần thiết kế & xử lý:**
   | Mã API / Tình huống | Thông báo & Hành động trên giao diện |
   |---|---|
   | `409 OUT_OF_STOCK` | *"Hộp này vừa hết hàng."* Cho đổi gói hoặc quay lại sửa giỏ. |
   | `409 PROMOTION_RESERVED` | *"Ưu đãi đang được giữ ở phiên khác."* Hướng dẫn quay lại phiên đó hoặc chờ hết hạn. |
   | `ALREADY_USED` | Hiện *"Đã dùng ưu đãi 50%"* và tổng mới (vd `305.000 đ`) để khách kiểm tra lại. |
   | `409 PREVIOUS_PAYMENT_UNRESOLVED` | *"Lần thanh toán trước đang được xác minh."* Mở kết quả cũ, khóa nút tạo lần thu mới. |
   | `409 PAYMENT_REVIEW_PENDING` | Nhãn *"Cần đối soát"*. Đã nhận tiền, đang kiểm tra; khóa thanh toán lại, cho xem trạng thái. |
   | `409 CHECKOUT_EXPIRED` | *"Phiên giữ hàng đã hết hạn."* Cho tạo phiên mới (`replacesCheckoutId`) để kiểm lại giá/kho/ưu đãi. |
   | `409 CHECKOUT_INTENT_COMPLETED` | *"Bạn đã thanh toán cho lượt mua này."* Dẫn đến đơn đã có. |
   | Kết quả khi quay về | `VERIFYING` → chờ; `FAILED` (còn hạn) → cho thử lại; `PAID` → mở đơn & tải PDF. |

---

### 5.3. Tài khoản khách hàng & Cài đặt
| Màn hình | API | Yêu cầu giao diện & xử lý |
|---|---|---|
| **Đăng ký** | `POST /api/v1/auth/register` | Gửi `email`, `displayName`, `password`, `marketingConsent: { granted, noticeVersion }`. Checkbox *"Nhận email kể chuyện nông trại"* **mặc định bỏ chọn**. Phản hồi `200` chung cho cả email mới/đã tồn tại. |
| **Đăng nhập / Đăng xuất** | `POST /api/v1/auth/login`<br>`POST /api/v1/auth/logout`<br>`GET /api/v1/auth/me` | Báo lỗi `401 INVALID_CREDENTIALS` chung khi sai. Có link đăng ký & quên mật khẩu. Đăng nhập xong quay về trang đang thao tác và **lấy lại CSRF token**. |
| **Quên & Đặt lại mật khẩu** | `POST /api/v1/auth/forgot-password`<br>`POST /api/v1/auth/reset-password` | Phản hồi `202` chung cho mọi email hợp lệ. Thiết kế đủ trạng thái: đã gửi yêu cầu, liên kết hết hạn/đã dùng (`422 RESET_TOKEN_INVALID_OR_EXPIRED`), đặt lại thành công. |
| **Cài đặt tài khoản** | `PUT /api/v1/me/password`<br>`GET/PUT /api/v1/me/marketing-consent` | Đổi mật khẩu (`422 CURRENT_PASSWORD_INVALID` / `NEW_PASSWORD_INVALID`, thành công `204` bắt đăng nhập lại). Bật/tắt nhận thư nông trại, hiện kết quả lưu hoặc cho thử lại. |
| **Sổ địa chỉ** | `GET /api/v1/addresses`<br>`GET /api/v1/addresses/{id}`<br>`POST /api/v1/addresses`<br>`PATCH /api/v1/addresses/{id}` | Xem danh sách, thêm, sửa, chọn địa chỉ. Trạng thái sổ trống và địa chỉ ngoài vùng. Nêu rõ thay đổi địa chỉ trong sổ chỉ áp dụng cho thuê bao khi khách xác nhận đổi nơi giao trên thuê bao. Mỗi lần `PATCH` trả `addressId` mới; nếu gặp `409 ADDRESS_CHANGED` thì tải lại. |

---

### 5.4. Quản lý thuê bao, Lịch sử kỳ & Đơn giao (Khách hàng)
- **API tra cứu:**
  - `GET /api/v1/subscriptions/{subscriptionId}`: Thông tin gói, trạng thái, `cancelRequestedAt`, `cancelledAt`, ngày giao dự kiến, mốc chốt tiếp theo, trạng thái phương thức thanh toán.
  - `GET /api/v1/subscriptions/{subscriptionId}/periods`: Danh sách kỳ phân trang (gồm cả kỳ bỏ qua, lý do và trạng thái đơn giao).
  - `GET /api/v1/subscriptions/{subscriptionId}/periods/{sequenceNo}`: Chi tiết kỳ gồm `d0At`, `nextActionAt`, `pastDueAt`, `pastDueUntil`, `retryAllowed`, `retryBlockedReason`, danh sách các lần thử và `orderId`.
- **6 hộp thoại/màn hình xác nhận riêng** *(mỗi hộp thoại có nút Xác nhận, Quay lại, hiển thị ngày hiệu lực, mốc chốt `09:00 UTC+7` trước ngày giao 2 ngày và lý do nếu bị khóa)*:
  1. **Đổi gói / chu kỳ (`POST .../plan-changes`):** So sánh gói, giá, lịch cũ vs mới; áp dụng cho kỳ chưa chốt tiếp theo. Khóa khi quá hạn, đang xác minh hoặc chờ đối soát (`409 SUBSCRIPTION_TRANSITION_BLOCKED`).
  2. **Sửa địa chỉ & khẩu vị (`PATCH .../delivery`):** Tách 2 lựa chọn trong cùng mẫu chỉnh sửa; kiểm tra vùng/phí và khẩu vị hợp lệ trước khi lưu.
  3. **Đổi phương thức mô phỏng (`POST .../payment-methods`):** Xác nhận cấp token mới và vô hiệu token cũ. Lưu được khi đang xác minh nhưng chỉ thu tiếp sau khi đối soát xong.
  4. **Tạm dừng (`POST .../pause`):** Chọn `resumeOn` tối đa **60 ngày** từ ngày hiệu lực; hiện ngày tự tiếp tục và lưu ý đơn đã trả vẫn giao. Khóa giống đổi gói.
  5. **Tiếp tục sớm (`POST .../resume`):** Chỉ bật khi đang `PAUSED`; hiện ngày thu và giao đủ điều kiện kế tiếp (đảm bảo báo trước ≥ 3 ngày).
  6. **Hủy thuê bao (`POST .../cancel`):** Cho nhập lý do, lưu ý đơn đã trả vẫn giao. Nếu trả `202` (còn giao dịch đang xác minh) → hiện trạng thái *"Đã yêu cầu hủy"*, khóa gửi lặp và dừng thu mới.
- **Banner quá hạn (`PAST_DUE`) & Thử lại thanh toán:**
  - Hiển thị số tiền và ngày giờ tự hủy từ `pastDueUntil` (UTC+7), ví dụ: *"Quá hạn 260.000 đ. Thuê bao dự kiến tự hủy lúc 14:35 ngày 17/06/2026 nếu bạn chưa thanh toán."* (độc lập với giờ chốt `09:00`).
  - 2 nút: **"Thử lại thanh toán"** (`POST .../periods/{sequenceNo}/retry` → `202`) và **"Đổi phương thức"**.
  - Khóa nút thử lại khi `retryAllowed = false` kèm lý do (`PAYMENT_VERIFYING`, `PAYMENT_REVIEW_PENDING`, `PERIOD_ALREADY_PAID`, `RETRY_WINDOW_CLOSED`, `CANCEL_REQUESTED`). Khi còn giao dịch xác minh → báo hoãn tự hủy. Khi thiếu hàng → báo chờ bổ sung. Thu thành công → ẩn banner và mở đơn của kỳ.
- **Chi tiết đơn giao & Chứng từ PDF:**
  - Hiển thị mã đơn, kỳ, thành phần hộp, tổng tiền, địa chỉ snapshot, ngày giao dự kiến, tiến độ giao hàng và nút **Tải PDF** (`GET /api/v1/orders/{orderId}/invoice.pdf`).
  - Minh họa rõ kỳ gia hạn có lần đầu `FAILED` và lần hai `SUCCEEDED` nhưng **chỉ có 1 đơn giao duy nhất** thuộc về kỳ.

---

### 5.5. Các trang công khai, Trang lỗi & Mẫu thông báo
1. **Trang tra cứu chứng từ QR (công khai):**
   - API: `GET /api/v1/invoices/verify/{verificationCode}`.
   - Hiển thị số chứng từ, ngày phát hành và trạng thái **Hợp lệ (`VALID`)** hoặc **Đã thu hồi (`REVOKED`)** (hoặc mẫu `404` không tìm thấy). Nhắc đăng nhập đúng tài khoản để tải bản đầy đủ.
2. **Trang hủy nhận thư nông trại không cần đăng nhập (`/huy-nhan-thu#token=...`):**
   - **Quy tắc bảo mật bắt buộc:** Đọc `token` từ URL fragment vào state bộ nhớ rồi **xóa ngay phần `#token=...` khỏi thanh địa chỉ**. Không ghi token vào log, tracking, URL API hay tham số chuyển trang.
   - Lấy CSRF token công khai → gọi `POST /api/v1/marketing/unsubscribe/preview` (chỉ xem trước, giữ nguyên lựa chọn) → khi khách bấm xác nhận mới gọi `POST /api/v1/marketing/unsubscribe/confirm`.
   - Thiết kế đủ 4 trạng thái: Chờ xác nhận (`CONFIRM_REQUIRED`), Đã hủy thành công (`UNSUBSCRIBED`), Đã hủy trước đó (`ALREADY_UNSUBSCRIBED`), Liên kết hết hạn/không hợp lệ (`422 UNSUBSCRIBE_LINK_INVALID_OR_EXPIRED`). Nhấn mạnh email giao dịch vẫn gửi bình thường.
3. **Trang lỗi chung:**
   - Trang `404` có nút về trang chủ.
   - Hết phiên (`401`) chuyển đăng nhập rồi quay lại màn đang xem.
   - Lỗi hệ thống (`5xx`) cho nút tải lại trạng thái, tránh gửi lặp lệnh thanh toán.
4. **Mẫu PDF & Email (thiết kế UI/Figma bàn giao cho BE):**
   - **Mẫu PDF khổ A4:** Số chứng từ, mã đơn, ngày phát hành, các dòng tiền (theo mẫu mục 2.2), tổng đã trả, mã xác thực và mã QR dẫn đến trang tra cứu công khai.
   - **Email giao dịch (1 mẫu chung, 3 biến thể):** Xác nhận đơn (+ nút xem đơn), Lỗi thanh toán (+ hướng dẫn xử lý), Thông báo tiếp tục thuê bao (+ ngày thu & giao kế tiếp).
   - **Chuỗi thư kể chuyện nông trại:** Ảnh, vùng trồng, câu chuyện, gói liên quan và liên kết hủy nhận thư công khai.

---

### 5.6. Cổng Quản trị (Admin) & Interactive Dashboard

#### A. Interactive Dashboard (Apache ECharts — Ưu tiên 1)
- **Bộ lọc toàn cục:** `from`, `to` (ngày lịch UTC+7), `cycle`, `planId`, `source`. Hiển thị từng bộ lọc dưới dạng chip có nút xóa riêng và nút **"Xóa tất cả"**.
- **Sankey chuyển gói ↔ Lọc chéo MRR & Drill-down:**
  - `GET /api/v1/admin/dashboard/plan-transitions`: Vẽ biểu đồ Sankey giữa các phiên bản gói; hiển thị rõ cả `changeCount` (lượt chuyển) và `subscriptionCount` (thuê bao duy nhất).
  - `GET /api/v1/admin/dashboard/mrr`: Biểu đồ MRR theo tháng & số thuê bao hoạt động. Khi bấm 1 luồng trên Sankey, truyền `drilldownFilter` (`segmentType=PLAN_TRANSITION`, `fromPlanVersionId`, `toPlanVersionId`, `transitionFrom`, `transitionTo`, `segmentCycle`, `segmentPlanId`, `segmentSource`) để **lọc chéo MRR**.
  - **Drill-down danh sách thuê bao:** `GET /api/v1/admin/dashboard/drill-down/subscriptions` (hỗ trợ cả `PLAN_TRANSITION` và `CHURN_COHORT`) — mỗi thuê bao đúng 1 dòng gồm mã, gói, chu kỳ, trạng thái, ngày chuyển/hủy gần nhất.
  - **Drill-down danh sách đơn:** `GET /api/v1/admin/dashboard/drill-down/orders` — lọc theo phân đoạn thuê bao và khoảng ngày thanh toán (`appliedAt`).
  - **Nối hồ sơ chi tiết:** Từ dòng thuê bao → `GET /api/v1/admin/subscriptions/{subscriptionId}` → danh sách kỳ `/periods` → chi tiết kỳ `/periods/{sequenceNo}` (xem mảng `attempts[]`, đánh dấu `appliedAttemptId`, hiện `noOrderReason` nếu chưa có đơn) → chi tiết đơn `GET /api/v1/admin/orders/{orderId}`. **Khi bấm Quay lại, phải khôi phục đúng bộ lọc, số trang và vị trí cuộn.** Xóa bộ lọc thì bỏ phân đoạn ở cả MRR và danh sách.
- **Biểu đồ Churn (`GET /api/v1/admin/dashboard/churn`):**
  - Chuyển đổi giữa `groupBy=CYCLE` (theo chu kỳ) và `groupBy=PAID_PERIOD` (theo số kỳ đã trả).
  - Tách rõ `voluntaryCount` (hủy tự nguyện) và `involuntaryCount` (tự hủy quá hạn), tính `churnRate`.
  - Hiển thị riêng `pendingCount` (chờ đánh giá) và `pausedCount` (đang tạm dừng) — **không cộng vào mẫu số hay số hủy**.
- **Phễu chuyển đổi (`GET /api/v1/admin/dashboard/funnel`):** Số phiên qua từng bước phễu theo UTM & loại thiết bị.
- **Bảng CAC & LTV 90 ngày (`GET /api/v1/admin/dashboard/cac-ltv`):** Hiển thị chi phí, khách mới, CAC, LTV 90 ngày kèm cỡ mẫu `cacSampleSize` và `ltvSampleSize` (`n`). Nhóm chưa đủ 90 ngày (`observationComplete = false`, `ltv90Vnd = null`) hiển thị **"Chưa đủ dữ liệu"**.
- **Nhu cầu & tồn kho SKU (`GET /api/v1/admin/dashboard/inventory`):** Lượng xuất kho theo SKU, tồn khả dụng và số kỳ đang chờ hàng.
- **Cảnh báo an toàn vận hành (`GET /api/v1/admin/dashboard/alerts`):** Lịch sử cảnh báo phân trang (đăng nhập sai `≥ 5 lần/15 phút` cùng IP hoặc tài khoản; đột biến hủy/tạm dừng `≥ 5` và `≥ 2×` trung bình 7 ngày trước; IPN bị từ chối; tỷ lệ lỗi thu & ca phục hồi), có liên kết xem nhật ký liên quan.

#### B. Hai màn hình Đối soát tiền đến muộn (Ưu tiên 2 — Bắt buộc)
1. **Danh sách hàng chờ đối soát (`GET /api/v1/admin/payment-attempts`):**
   - Mặc định `queue=OPEN` (cho chọn `CLOSED` hoặc `ALL`).
   - Tìm theo `txnRef`, lọc theo `reviewState`, `attemptStatus`, khoảng ngày `from`/`to` (UTC+7), phân trang.
   - Hiển thị giờ mở, số tiền kỳ vọng/thực nhận, mã kỳ, phiên checkout, trạng thái và `reviewReason` (`RESULT_UNKNOWN`, `LATE_SUCCESS`, `EXTRA_CAPTURE`, `STOCK_RELEASED`).
2. **Hồ sơ chi tiết & Xử lý (`GET /api/v1/admin/payment-attempts/{attemptId}`):**
   - Hiển thị toàn bộ lịch sử `attempts`, `reconciliations`, `notices`, trạng thái kỳ, `orderId`, `stockBySku`, trạng thái ưu đãi `promotion`, `replacementCheckouts`, `proposedDeliveryOn`, `refunds` và mảng `actions[]` (`enabled`, `blockedReason`).
   - **Thao tác 1 – Đối soát với VNPAY:** Gọi `POST .../reconcile` (gửi `reviewVersion`) → `202` (`QUEUED`). Trong lúc đang truy vấn, khóa nút lặp (`409 RECONCILIATION_IN_PROGRESS`) và khóa quyết định mới; tải lại hồ sơ để xem kết quả.
   - **Thao tác 2 – Ra quyết định (`POST .../resolution`):** Chỉ mở khi `SUCCEEDED` & `reviewState = PENDING`, luôn bắt buộc gửi `reviewVersion`, `decision` và `reason`:
     - `ACCEPT_WITH_NEW_STOCK` (Giữ hàng giao bù): Bắt buộc nhập thêm `deliveryOn` và `customerAgreedAt`. Khóa nút kèm lý do nếu thiếu hàng, hết ưu đãi, thiếu xác nhận khách hoặc phiên thay thế có giao dịch cạnh tranh. Trả `200` + `orderId`.
     - `REFUND_FULL` (Hoàn toàn bộ): Trả `202` + `refundId` và chuyển `REFUND_PENDING` → `REFUNDED` khi xác nhận xong.
   - Nếu gặp `409 REVIEW_CHANGED` hoặc `409 RESOLUTION_BLOCKED` → thông báo và tự động tải lại hồ sơ.

#### C. Vận hành thường ngày & Màn hình Demo tùy chọn
- **Danh sách thuê bao độc lập:** `GET /api/v1/admin/subscriptions` (lọc `subscriptionId`, `status`, `planId`, `cycle`).
- **Quản lý đơn giao:** `GET /api/v1/admin/orders`, `GET /api/v1/admin/orders/{orderId}`, `PATCH /api/v1/admin/orders/{orderId}/status` (cập nhật trạng thái giao & lý do giao thất bại; ẩn thông tin người nhận hoặc nút cập nhật nếu thiếu quyền).
- **Quản lý kho:** Xem tồn theo SKU, hàng đang giữ, kỳ chờ hàng; form nhập/điều chỉnh kho (`POST /api/v1/admin/inventory/{skuId}/adjustments` với `deltaQty` và lý do bắt buộc).
- **Chi phí chiến dịch:** Nhập/sửa chi phí theo ngày VND (`PUT /api/v1/admin/campaigns/{campaignId}/costs/{spentOn}`).
- **Phân quyền người dùng:** `PATCH /api/v1/admin/users/{userId}/role` (chỉ hiện với tài khoản có quyền quản lý người dùng).
- **Tùy chọn Demo (profile `demo`):** Màn hình riêng tách khỏi menu vận hành, hiển thị giờ mô phỏng, cho chọn mốc `D0`, `D+2`, `D+5`, kích hoạt `processDue` và xem kết quả trực tiếp.

---

## 6. Tiếp thị số, Technical SEO & Event Tracking

### 6.1. Technical SEO & On-page SEO
- **URL chuẩn thân thiện:** `/san-pham/{slug}`, `/goi/{slug}`.
- **Metadata & Social:** Meta Title, Meta Description, Open Graph (OG tags) sinh từ dữ liệu công khai của sản phẩm/gói.
- **Crawl & Index:** Cung cấp đầy đủ `robots.txt` và `sitemap.xml` (chỉ đưa các trang đã công bố).
- **Schema Markup (JSON-LD):**
  - `BreadcrumbList` trên các trang có đường dẫn điều hướng khớp với giao diện.
  - `Product` + `Offer` (giá định kỳ đang hiển thị, đơn vị `VND`) trên trang gói đang bán.
- **Bằng chứng báo cáo:** Chạy và lưu ảnh kết quả **Google Lighthouse (chế độ Mobile)** cho **Trang đích** và **1 trang sản phẩm công khai** (ghi rõ điểm SEO, hiệu năng, URL đo, ngày đo).

### 6.2. Hệ thống Event Tracking (`POST /api/v1/events`)
- Gửi kèm mã sự kiện chống lặp, `device_type` và UTM của phiên (`utm_source`, `utm_medium`, `utm_campaign`).
- **Phân tách trách nhiệm ghi sự kiện:**
  - **Frontend gửi qua `POST /api/v1/events`:** `page_view`, `product_view`, `add_to_cart`, `begin_checkout`.
  - **Backend tự ghi (FE không gửi trùng):** `quiz_completed` (khi gọi API trắc nghiệm), `purchase` (khi IPN chốt hộp đầu thành công), `renewal_paid` (khi gia hạn thành công).

---

## 7. Checklist Kiểm thử & Kịch bản Demo phía Frontend

### 7.1. Ca kiểm thử bắt buộc xác nhận trên UI
- [ ] **SEO & Tracking:** Kiểm tra `robots.txt`, `sitemap.xml`, OG tags, JSON-LD `Product`/`Offer`/`BreadcrumbList`, ảnh Lighthouse Mobile, và log `product_view` có đủ `device_type` + UTM.
- [ ] **Bảo mật FE:** Xác minh cookie phiên có `HttpOnly`, `Secure`, `SameSite=Lax`; lấy lại CSRF token sau login/logout; nhập chuỗi HTML (`<script>...`) hiển thị dạng văn bản thuần (chống XSS); ẩn/khóa màn hồ sơ quản trị khi chỉ có quyền báo cáo (`403`).
- [ ] **Ưu đãi & Checkout:** Cùng giỏ `240k + 45k + 20k`, tài khoản mới hiện `185.000 đ` (`APPLIED`), tài khoản đã dùng hiện *"Đã dùng ưu đãi 50%"* và `305.000 đ` (`ALREADY_USED`); tải lại trang giữ nguyên đồng hồ `expiresAt`; Return URL về trước IPN hiện *"Đang xác minh"* rồi tự chuyển `PAID` khi IPN xong.
- [ ] **Quản lý thuê bao:** Đổi gói/địa chỉ hiện đúng mốc chốt `09:00 UTC+7` trước ngày giao 2 ngày; banner quá hạn hiển thị đúng giờ `pastDueUntil` (UTC+7); hủy khi đang xác minh hiện *"Đã yêu cầu hủy"* và khóa nút thử lại.
- [ ] **Hủy nhận thư công khai:** Mở `/huy-nhan-thu#token=...` xóa ngay fragment khỏi URL; preview không đổi lựa chọn; xác nhận khi chưa đăng nhập thành công; bấm lại hiện `ALREADY_UNSUBSCRIBED`; token sai/hết hạn báo `422`.
- [ ] **Dashboard & Đối soát:** Chọn luồng Sankey (3 lượt chuyển / 2 thuê bao) → MRR lọc chéo đúng tập 2 thuê bao → danh sách thuê bao có đúng 2 dòng → mở chi tiết kỳ có 2 lần thử & 1 đơn giao → quay lại giữ nguyên bộ lọc & trang; Churn hiển thị riêng `pendingCount` & `pausedCount`; đối soát 2 nhánh giao bù & hoàn tiền xử lý đúng `409 REVIEW_CHANGED`.

### 7.2. Kịch bản Demo bảo vệ đầu-cuối (phần hiển thị trên Web)
1. **Thu hút & chọn gói:** Mở link chiến dịch có UTM trên di động → làm trắc nghiệm → xem gói gợi ý & cấu hình hộp + thêm phụ kiện.
2. **Mua hộp đầu:** Nhập địa chỉ (Goong trả vùng & phí) → kiểm tra giảm 50% giá hộp → thanh toán VNPAY Sandbox → trang `/checkout/result` (hiện *"Đang xác minh"* nếu về trước IPN) → mở đơn, tải PDF có QR và quét/mở trang tra cứu QR.
3. **Gia hạn tự động (profile `demo`):** Với tài khoản thử gắn token `RECOVER_ON_RETRY`, xem lịch sử kỳ sau ~1–2 phút: lần D0 `FAILED`, lần D+2 `SUCCEEDED`, chỉ sinh **1 đơn giao** và lịch kỳ kế tiếp đã lưu → minh họa thao tác đổi gói hoặc tạm dừng.
4. **Dashboard:** Kiểm tra giao dịch vừa mua từ UTM trên phễu, số lần thu lỗi/phục hồi, bấm luồng Sankey lọc chéo MRR, drill-down xuống thuê bao/đơn và mở danh sách cảnh báo vận hành.
