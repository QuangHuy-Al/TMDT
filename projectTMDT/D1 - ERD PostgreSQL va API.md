# D.1 — ERD PostgreSQL và hợp đồng API

Thiết kế dùng PostgreSQL trên Supabase, Spring Boot làm chủ dữ liệu và Next.js gọi API cùng origin. Hộp đầu thanh toán qua VNPAY Sandbox. Từ kỳ sau, Quartz gọi bộ mô phỏng thu tiền theo token nội bộ. Mỗi kỳ có thể lưu nhiều lần thử thu, một lần ghi nhận tiền cho kỳ và một đơn giao. Các mốc giữ hàng, giao trễ, gia hạn và đối soát theo mục 2–5 và mục 8 của đặc tả. [Đặc tả nghiệp vụ D.1](<./D1 - Dac ta chuc nang nghiep vu.docx>)

### Đối chiếu với thiết kế giao diện

[Phân công thiết kế giao diện D.1, mục 8](<./D1 - Phan cong thiet ke giao dien.docx>). Đây là hợp đồng để triển khai và kiểm thử. Tên trường JSON dùng camelCase, tên cột PostgreSQL dùng snake_case.

| Màn hình | Nơi tra cứu |
|---|---|
| Checkout, ưu đãi hộp đầu và khoản chờ đối soát | Mục 2–3, từ quyết định giá đến xử lý tiền đến muộn |
| Thuê bao, lịch sử kỳ, lần thu và đơn giao | Mục 4 cho khách, mục 5 cho quản trị viên, mục 6 cho phân đoạn Sankey |
| Đăng ký, sổ địa chỉ, đổi mật khẩu, tùy chọn email và hủy nhận thư | Mục 5, gồm cả trường hợp mở liên kết khi chưa đăng nhập |
| Churn, thuê bao tạm dừng và cỡ mẫu | Mục 6 về API báo cáo và cách đếm, mục 7 về ca xác nhận |

## 1. ERD

### Danh mục, tồn kho và giữ hàng

```mermaid
erDiagram
    APP_USER ||--o{ CUSTOMER_ADDRESS : saves
    CUSTOMER_ADDRESS |o--o| CUSTOMER_ADDRESS : replaces
    APP_USER ||--o{ PASSWORD_RESET_TOKEN : requests
    CATALOG_SKU ||--|| INVENTORY : has
    CATALOG_SKU ||--o{ CATALOG_IMAGE : displays
    PLAN ||--o{ PLAN_VERSION : versions
    PLAN_VERSION ||--o{ PLAN_COMPONENT : contains
    CATALOG_SKU ||--o{ PLAN_COMPONENT : supplies
    PLAN_VERSION ||--o{ SUBSCRIPTION_PERIOD : priced_as
    SUBSCRIPTION_PERIOD ||--o{ PERIOD_ITEM : snapshots
    CATALOG_SKU ||--o{ PERIOD_ITEM : identifies
    SUBSCRIPTION_PERIOD ||--o{ STOCK_RESERVATION : reserves
    STOCK_RESERVATION ||--|{ STOCK_RESERVATION_ITEM : contains
    CATALOG_SKU ||--o{ STOCK_RESERVATION_ITEM : reserves
    APP_USER ||--o{ PROMOTION_CLAIM : holds
    CHECKOUT_SESSION ||--o| PROMOTION_CLAIM : assigned_to
    CATALOG_SKU ||--o{ INVENTORY_MOVEMENT : records
```

### Thuê bao, thanh toán và đơn giao

```mermaid
erDiagram
    APP_USER ||--o{ SUBSCRIPTION : owns
    CUSTOMER_ADDRESS ||--o{ SUBSCRIPTION : selected_for
    PLAN_VERSION ||--o{ SUBSCRIPTION : configures
    SUBSCRIPTION ||--o{ PAYMENT_METHOD : owns
    SUBSCRIPTION ||--|{ SUBSCRIPTION_PERIOD : schedules
    SUBSCRIPTION ||--o{ SUBSCRIPTION_EVENT : records
    SUBSCRIPTION_PERIOD ||--o| CHECKOUT_SESSION : opened_for_first_box
    SUBSCRIPTION_PERIOD ||--o{ PAYMENT_ATTEMPT : records
    PAYMENT_METHOD |o--o{ PAYMENT_ATTEMPT : selected_for
    PAYMENT_ATTEMPT ||--o{ PAYMENT_NOTICE : receives
    SUBSCRIPTION_PERIOD ||--o| PERIOD_PAYMENT : settles_with
    PAYMENT_ATTEMPT ||--o| PERIOD_PAYMENT : applied_as
    PAYMENT_ATTEMPT ||--o{ PAYMENT_REFUND : refunds
    PAYMENT_ATTEMPT ||--o{ PAYMENT_RECONCILIATION : checked_by
    APP_USER |o--o{ PAYMENT_RECONCILIATION : requests
    PERIOD_PAYMENT ||--|| DELIVERY_ORDER : releases
    DELIVERY_ORDER ||--|| INVOICE_DOCUMENT : issues
    DELIVERY_ORDER |o--o{ INVENTORY_MOVEMENT : consumes
```

### Gán nguồn và theo dõi

```mermaid
erDiagram
    CAMPAIGN ||--o{ CAMPAIGN_COST : spends
    CAMPAIGN |o--o{ BROWSER_SESSION : reaches
    BROWSER_SESSION |o--o{ WEB_EVENT : logs
    APP_USER ||--o| CUSTOMER_ACQUISITION : attributed_to
    CAMPAIGN |o--o{ CUSTOMER_ACQUISITION : credited
    DELIVERY_ORDER ||--o| CUSTOMER_ACQUISITION : starts
    DELIVERY_ORDER |o--o{ WEB_EVENT : referenced_by
    BROWSER_SESSION ||--o{ QUIZ_RESULT : submits
    PLAN_VERSION |o--o{ QUIZ_RESULT : recommends
    APP_USER ||--o{ MARKETING_CONSENT_EVENT : manages
    MARKETING_CONSENT_EVENT ||--o{ MARKETING_UNSUBSCRIBE_LINK : authorizes
    APP_USER |o--o{ AUTH_EVENT : authenticates
    APP_USER |o--o{ AUDIT_LOG : acts
```

## 2. Bảng và cột PostgreSQL

Quy ước chung. Dùng `uuid` cho mã thực thể, `bigint` cho tiền nguyên VND, `integer` cho số lượng đơn vị SKU, `date` cho ngày giao theo lịch và `timestamptz` cho thời điểm xử lý. Tính lịch giao theo `Asia/Ho_Chi_Minh`. Các trạng thái dùng `text` với `CHECK`. Dùng `jsonb` cho ảnh chụp địa chỉ và lựa chọn khẩu vị. Những trường dùng để đối soát, lọc và tính tiền có cột riêng.

### Danh mục và checkout

| Bảng | Cột và cách sử dụng |
|---|---|
| `app_user` | `id` PK, `email_normalized` UQ, `display_name`, `password_hash`, `role`, `status`, `created_at`, `password_changed_at`. Mật khẩu băm bằng bcrypt. Spring Session JDBC quản lý cookie và dữ liệu phiên, lập chỉ mục theo mã người dùng để thu hồi các phiên khi cần. |
| `password_reset_token` | `id` PK, `user_id` FK tới `app_user`, `token_hash` UQ, `created_at`, `expires_at`, `used_at`, `revoked_at`. Token ngẫu nhiên, dùng một lần và có hạn 30 phút. Khi cấp token mới, khóa hàng tài khoản và thu hồi các token chưa dùng trước đó. |
| `customer_address` | `id` PK, `customer_id` FK, `recipient_name`, `phone`, `address_line`, `latitude`, `longitude`, `shipping_zone_code`, `geocoded_at`, `created_at`, `superseded_at`, `replaces_address_id` có thể NULL. Mỗi lần sửa tạo bản mới, giữ bản cũ cho thuê bao đang dùng. Goong định vị, Spring Boot quyết định vùng và phí theo mục 5.1 đặc tả. |
| `catalog_sku` | `id` PK, `code` UQ, `slug` UQ, `name`, `short_description`, `description`, `meta_title`, `meta_description`, `category` gồm `COFFEE`, `TEA`, `ACCESSORY`, `origin_region`, `roast_level`, `brew_methods`, `tea_style`, `flavor_tags`, `weight_grams`, `addon_price_vnd` khi bán kèm, `active`, `published_at`. Giá phụ kiện chỉ có khi SKU bán kèm. Dữ liệu demo gồm 30 SKU cà phê, 18 trà và 12 phụ kiện. |
| `catalog_image` | `id` PK, `sku_id` FK, `asset_url`, `alt_text`, `sort_order`, kích thước ảnh nếu có. `UNIQUE (sku_id, sort_order)`. Ảnh có thứ tự nhỏ nhất là ảnh đại diện cho danh sách và thẻ chia sẻ. |
| `inventory` | `sku_id` PK/FK, `on_hand_qty`, `reserved_qty`. Tồn khả dụng bằng `on_hand_qty - reserved_qty`. |
| `plan`, `plan_version` | `plan(id, code, slug, name, summary, cover_image_url, active)`, với `slug` UQ cho trang chi tiết gói. `plan_version(id, plan_id, cycle, version_no, recurring_price_vnd, published_at)`. Chu kỳ `BIWEEKLY` hoặc `MONTHLY`. Phiên bản đã công bố giữ giá và cấu hình để các kỳ cũ tra cứu được. |
| `plan_component` | `plan_version_id` FK, `slot_code`, `sku_id` FK, `quantity`, quy tắc khớp khẩu vị. PK ghép trên phiên bản, vị trí và SKU. Mỗi vị trí trong công thức hộp chọn ra SKU theo lựa chọn của khách. |
| `checkout_session` | `id` PK, `period_id` FK/UQ cho kỳ đầu, `checkout_intent_id` nhóm các checkout thay thế cùng lượt mua, `replaces_checkout_id` FK có thể NULL, `status`, `expires_at`, `expired_at`, `renewal_consent_at`, `browser_session_id` FK. `promotion_eligible boolean NOT NULL` và `promotion_reason text NOT NULL` ghi quyết định lúc chốt giá, tách khỏi claim có thể được giải phóng sau đó. Mỗi checkout giữ hàng 15 phút và có giá cố định riêng. |
| `promotion_claim` | PK `(customer_id, promotion_code)`, `checkout_id` FK/UQ, `state`, `reserved_until`, `redeemed_at`. Ưu đãi `FIRST_BOX_50` áp cho giá hộp, với một lần sử dụng trên mỗi tài khoản đủ điều kiện. Hết phiên thì trả quyền sử dụng, trừ khi ưu đãi đã được dùng. |
| `period_item` | PK `(period_id, line_no)`, `sku_id` FK, `sku_name_snapshot`, `kind` (`BOX_COMPONENT` hoặc `ADDON`), `quantity`, `unit_price_vnd`. Giá hộp nằm ở kỳ. Các dòng thành phần ghi số lượng xuất kho. Chỉ kỳ đầu có phụ kiện mua một lần. |
| `stock_reservation`, `stock_reservation_item` | Phiếu gồm `id`, `period_id`, `status`, `expires_at`. Dòng phiếu có PK `(reservation_id, sku_id)` và `quantity`. Trạng thái `HELD`, `RELEASED`, `CONSUMED`. Kỳ đầu dùng hạn checkout. Kỳ gia hạn giữ theo trạng thái thanh toán và trả hàng sau lần lỗi cuối. |
| `inventory_movement` | `id`, `sku_id` FK, `delta_qty`, `kind` (`RESTOCK`, `ADJUSTMENT`, `ORDER_CONSUMED`), `order_id` và `actor_user_id` khi có, `reason`, `created_at`. Lưu cùng transaction với cập nhật tồn. |

### Thuê bao, kỳ và thanh toán

| Bảng | Cột và cách sử dụng |
|---|---|
| `subscription` | `id`, `customer_id`, `plan_version_id`, `delivery_address_id`, `active_payment_method_id` (NULL trước kích hoạt), `preferences`, `status`, `activated_at`, `abandoned_at`, `anchor_delivery_on`, `next_delivery_on`, `next_cutoff_at`, `paused_until`, `cancel_requested_at`, `cancelled_at`. Trạng thái `PENDING_ACTIVATION`, `ABANDONED`, `ACTIVE`, `PAUSED`, `PAST_DUE`, `CANCELLED`. Dùng FK ghép `(id, active_payment_method_id)` để phương thức đang dùng thuộc đúng thuê bao. |
| `subscription_period` | `id`, `subscription_id`, `sequence_no`, `kind` (`INITIAL` hoặc `RENEWAL`), `status`, `plan_version_id`, `scheduled_delivery_on`, `cutoff_at`, `d0_at`, `next_action_at`, `next_action_type`, `past_due_at`, `past_due_until`, `skip_reason`. Thêm `next_cutoff_at_on_payment` để tính churn khi khách hủy trước lần thu kế tiếp. `sequence_no` đếm cả mốc bỏ qua. Số kỳ đã trả đếm từ `period_payment`. |
| Giá và địa chỉ theo kỳ | Trên `subscription_period`, lưu `address_snapshot`, `preferences_snapshot`, `shipping_zone_code`, `box_vnd`, `addons_vnd`, `shipping_vnd`, `discount_vnd`, `total_vnd`. Chốt khoản tiền trước lần thử đầu. Công thức `total_vnd = box_vnd + addons_vnd + shipping_vnd - discount_vnd`. Giảm 50% được làm tròn xuống VND nguyên khi cần. |
| `subscription_event` | `id`, `subscription_id`, `type`, `requested_at`, `effective_at`, `phase` (`REQUESTED`, `APPLIED`, `CANCELLED`), `actor_user_id`, `old_plan_version_id`, `new_plan_version_id`, `status_before`, `status_after`, `changes`, `reason_code`. Lưu kích hoạt, tạm dừng, tiếp tục, chuyển gói, đổi địa chỉ hoặc khẩu vị, quá hạn và hủy. Dashboard dùng sự kiện đã có hiệu lực. |
| `payment_method` | `id`, `subscription_id`, `token_ref` UQ, `scenario`, `status`, `created_at`, `revoked_at`. Một token hiệu lực trên một thuê bao, ba kịch bản `SUCCESS`, `RECOVER_ON_RETRY`, `DECLINE`. Khách được trả mã phương thức và trạng thái. Token mô phỏng lưu tại backend. |
| `payment_attempt` | `id`, `period_id`, `attempt_no`, `trigger` (`CHECKOUT`, `AUTO`, `MANUAL`), `auto_slot` (`D0`, `D2`, `D5` hoặc NULL), `provider` (`VNPAY`, `SIMULATOR`), `txn_ref` UQ, `payment_method_id` cho bộ mô phỏng, `expected_amount_vnd`, `provider_txn_no`, `status`, `review_state`, `created_at`, `started_at`, `resolved_at`, `review_resolved_at`, `failure_code`. Thêm `review_opened_at`, `review_reason` và `review_version bigint NOT NULL DEFAULT 0` cho hàng chờ. Tăng phiên bản khi thay đổi trạng thái xử lý. Lý do gồm `RESULT_UNKNOWN`, `LATE_SUCCESS`, `EXTRA_CAPTURE` hoặc `STOCK_RELEASED`. Mỗi lần thử mới có mã tham chiếu mới. |
| `payment_reconciliation` | `id` PK, `attempt_id` FK, `requested_by` FK tới `app_user` (NULL khi hệ thống chạy), `requested_at`, `status` (`QUEUED`, `RUNNING`, `SUCCEEDED`, `FAILED`), `finished_at`, `result_code`. Mỗi dòng là một yêu cầu tra cứu. Trạng thái thành công của yêu cầu chỉ cho biết đã nhận phản hồi hợp lệ. Kết quả thu nằm ở `payment_notice` và `payment_attempt`. |
| `payment_notice` | `id`, `attempt_id`, `source` (`IPN`, `QUERY`, `SIMULATOR`), `notice_key`, `received_at`, `response_code`, `transaction_status`, `amount_vnd`. Lưu kết quả hợp lệ đã chuẩn hóa để đối soát. Khóa chống lặp theo `(attempt_id, source, notice_key)`. |
| `period_payment` | `period_id` PK/FK, `attempt_id` UQ, `applied_at`. Đây là lần thu đã được dùng để chốt kỳ. FK ghép `(period_id, attempt_id)` tham chiếu `payment_attempt(period_id, id)` để khóa đúng quan hệ. |
| `payment_refund` | `id`, `attempt_id`, `amount_vnd`, `merchant_ref` UQ, `provider_ref`, `status`, `requested_at`, `confirmed_at`, `reason_code`. Một lần thu đến muộn có thể được hoàn dù chưa sinh đơn. Khóa lần thu khi kiểm tổng số tiền hoàn. |
| `delivery_order` | `id`, `order_no` UQ, `period_id` FK/UQ tham chiếu `period_payment`, `status`, `promised_delivery_on`, `delivered_at`. Danh sách SKU và giá lấy từ `period_item` và kỳ đã chốt. Ngày giao thực tế được lưu riêng để áp khoảng cách giao tối thiểu khi trễ. |
| `invoice_document` | `id`, `order_id` FK/UQ, `document_no` UQ, `verification_code` UQ ngẫu nhiên, `status`, `issued_at`, `revoked_at`. Tạo bản ghi chứng từ cùng đơn và sinh PDF từ dữ liệu đã chốt. Thu hồi sau khi xác nhận hoàn đủ cho đơn. |

### Báo cáo và các bảng hỗ trợ

| Bảng | Vai trò |
|---|---|
| `campaign`, `campaign_cost` | Chiến dịch chứa `utm_source`, `utm_medium`, `utm_campaign`. Chi phí khóa theo `(campaign_id, spent_on)`. |
| `browser_session`, `web_event` | Theo dõi phiên ẩn danh, UTM của phiên và loại thiết bị. Gắn phiên ẩn danh với tài khoản khi đăng nhập để lưu first-touch. `purchase` hộp đầu dùng khóa duy nhất theo đơn. `renewal_paid` là sự kiện phía máy chủ và có thể không có phiên trình duyệt. |
| `customer_acquisition` | `customer_id` PK/FK, `campaign_id` có thể NULL, `first_order_id` FK/UQ, `acquired_at`. Cố định first-touch khi khách thanh toán hộp đầu. Nguồn thiếu UTM được ghi dưới nhóm Direct/Unattributed. Đơn gia hạn và khoản hoàn truy ngược qua thuê bao về nguồn gốc này. |
| `auth_event` | `id`, `user_id` FK có thể NULL, `principal_key` là định danh băm có khóa của email đã chuẩn hóa, `client_ip`, `event_type`, `outcome`, `reason_code`, `occurred_at`, `request_id`. Dùng riêng loại `LOGIN` để đếm lượt đăng nhập thất bại. Ghi cả khi chưa tìm thấy tài khoản để nhóm sự kiện nhất quán. Ghi thêm sự kiện đăng ký, đăng xuất, yêu cầu đặt lại và hoàn tất đặt lại mật khẩu. |
| `audit_log` | `id`, `actor_type` (`USER`, `SYSTEM`, `PROVIDER_REQUEST`), `actor_user_id` có thể NULL, `action`, `object_type`, `object_id` có thể NULL, `request_id`, `occurred_at`, `outcome`, `reason_code`, `before_state`, `after_state`. Ghi đối soát, chấp nhận giao bù, hoàn tiền, đổi quyền, điều chỉnh kho và IPN bị từ chối. Chỉ lưu trường cần đối chiếu trong trước/sau, không lưu token, khóa ký, dữ liệu thẻ hoặc nguyên văn query IPN. |
| `quiz_result` | `id`, `browser_session_id` FK, `customer_id` có thể NULL, `quiz_version`, `answers` JSONB, `preference_profile` JSONB, `recommended_plan_version_id` FK có thể NULL, `completed_at`. Nếu không khớp gói nào thì lưu kết quả và trả danh mục gợi ý chung. |
| `marketing_consent_event` | `id` PK, `customer_id` FK, `purpose` = `FARM_STORY`, `granted boolean`, `revision bigint`, `recorded_at`, `notice_version`, `source` (`REGISTER`, `SETTINGS`, `EMAIL_LINK`). Lịch sử chỉ thêm mới. Khóa tài khoản để cấp số phiên bản tiếp theo cho từng mục đích. Dùng `revision` lớn nhất làm lựa chọn hiện tại, mặc định false nếu chưa có bản ghi. `notice_version` định danh nội dung thông báo khách đã xem. |
| `marketing_unsubscribe_link` | `id` PK ngẫu nhiên, `grant_event_id` FK tới sự kiện đồng ý, `created_at`, `expires_at`, `used_at` có thể NULL. Mỗi thư nông trại gắn với một lần đồng ý cụ thể. Chỉ tạo liên kết khi `granted = true` và đó là lựa chọn mới nhất. Không lưu chuỗi token hoặc URL. |
| `api_idempotency`, `outbox_event` | Khóa lặp theo `(actor_id, operation, idempotency_key)` và lưu dấu vết nội dung yêu cầu. Outbox lưu `event_type`, `dedupe_key` UQ, thời điểm xử lý, `attempt_count` và `status`. Với email, lưu dấu thời gian phản hồi, `provider_message_id` hoặc `last_error_code` từ Resend. Riêng thông điệp đặt lại mật khẩu có thể dùng `encrypted_payload` có hạn để chuyển link cho job gửi thư. Kiểm quyền nhận tiếp thị trước lúc gửi chuỗi kể chuyện nông trại. |

### Ràng buộc bắt buộc

| Ràng buộc | Tác dụng |
|---|---|
| Quyền sở hữu địa chỉ | `UNIQUE (customer_id, id)` trên `customer_address`. Cả `(customer_id, replaces_address_id)` của địa chỉ mới và `(customer_id, delivery_address_id)` của thuê bao tham chiếu cặp này. `UNIQUE (replaces_address_id)` ngăn hai bản kế tiếp của cùng địa chỉ. Lập chỉ mục `(customer_id, created_at, id) WHERE superseded_at IS NULL`. |
| Lựa chọn tiếp thị | `UNIQUE (customer_id, purpose, revision)`, `CHECK (revision > 0)`. Lập chỉ mục `marketing_unsubscribe_link(grant_event_id)`, kiểm `expires_at > created_at`. Mọi đường thay đổi lựa chọn dùng cùng khóa tài khoản và kiểm lại phiên bản hiện tại. |
| Quyết định ưu đãi | `CHECK ((promotion_eligible AND promotion_reason = 'APPLIED') OR (NOT promotion_eligible AND promotion_reason = 'ALREADY_USED'))` trên checkout. Trong giao dịch tạo phiên, kiểm mức giảm của kỳ tương ứng theo mục 3. |
| Hàng chờ đối soát | Chỉ mục `payment_attempt(review_opened_at, id) WHERE review_opened_at IS NOT NULL AND review_resolved_at IS NULL`. Trên `payment_reconciliation`, lập chỉ mục `(attempt_id, requested_at)` và unique index trên `attempt_id` với điều kiện `status IN ('QUEUED','RUNNING')`. |
| `UNIQUE (subscription_id, sequence_no)` trên `subscription_period` | Cùng mốc xử lý chỉ sinh một kỳ. Khóa hàng thuê bao khi tạo kỳ và tiến con trỏ lịch trong cùng transaction. |
| `checkout_session.period_id` UQ và hai partial unique index trên `checkout_intent_id` | Một checkout thuộc một kỳ `INITIAL` riêng. Trong một lượt mua, tối đa một checkout `OPEN` và một checkout `COMPLETED`. IPN hoặc quản trị viên vẫn phải kiểm khóa lượt mua trước khi chốt. |
| `UNIQUE (period_id, attempt_no)` và `UNIQUE (period_id, auto_slot)` | Cho phép nhiều lần thử với số thứ tự riêng. Mỗi mốc tự động chỉ khởi tạo một lần. Lần thủ công có `auto_slot = NULL`. |
| Unique index một attempt đang mở trên mỗi kỳ | Predicate trên `CREATED`, `PENDING`, `VERIFYING`. Cấm mở lần thu mới nếu kỳ `NEEDS_REVIEW` hoặc có khoản `SUCCEEDED` chưa xử lý xong. Kiểm hai điều kiện này khi đang khóa kỳ, dùng chung cho checkout, Quartz và thử thủ công. |
| `UNIQUE (period_id, id)` trên `payment_attempt` và `UNIQUE (subscription_id, id)` trên `payment_method` | Làm đích cho FK ghép của `period_payment` và phương thức đang dùng của thuê bao. |
| `period_payment.period_id` là PK, `delivery_order.period_id` là UQ | Một kết quả được áp dụng vào kỳ và một đơn giao. Hai bản ghi được tạo trong cùng transaction. |
| `CHECK (total_vnd = box_vnd + addons_vnd + shipping_vnd - discount_vnd)` | Năm cột tiền dùng `NOT NULL DEFAULT 0`, số tiền không âm và `discount_vnd <= box_vnd`. Kỳ chưa chốt hoặc bỏ qua dùng 0. Lần thanh toán chỉ được mở sau khi đã chốt giá. |
| Unique index một token `ACTIVE` trên mỗi thuê bao và một phiếu `HELD` trên mỗi kỳ | Thay token và cấp phát hàng theo thứ tự nhất quán. Phiếu đã trả kho giữ được lịch sử. |
| `CHECK (0 <= reserved_qty AND reserved_qty <= on_hand_qty)` | Khóa các SKU theo cùng thứ tự, kiểm đủ tồn và cập nhật tất cả dòng giữ hàng trong một transaction. |
| Index `subscription.next_cutoff_at`, `subscription_period.next_action_at`, `checkout_session.expires_at` | Tách truy vấn tìm mốc chốt, lần thử/đối soát đã đến hạn và phiên phải trả hàng về kho. |
| Index bổ sung theo đường truy vấn | `web_event(occurred_at)`, `web_event(browser_session_id, occurred_at)`, `web_event(order_id)`, `payment_attempt(created_at)`, `subscription_event(subscription_id, effective_at)`, `audit_log(action, occurred_at)`, `payment_refund(attempt_id)`. Tra lần thu theo kỳ dùng tiền tố của `UNIQUE (period_id, attempt_no)`. Rà các FK còn lại theo truy vấn join trước khi thêm index trùng. |
| Index cho danh mục và xác thực | `catalog_sku(category, active, name, id)` cho duyệt và sắp xếp, UQ của `slug` cho chi tiết, `password_reset_token(user_id, created_at)`, `auth_event(principal_key, event_type, occurred_at)` và `auth_event(client_ip, event_type, occurred_at)` cho cảnh báo và tra cứu. |

PostgreSQL hỗ trợ unique index có điều kiện và khóa hàng khi nhiều tiến trình lấy việc từ danh sách chờ. Khai báo FK không tự tạo index trên cột tham chiếu. Quartz có thể dùng `FOR UPDATE SKIP LOCKED` để lấy lô nhỏ. Commit bản ghi lần thử trước khi gọi dịch vụ bên ngoài, rồi hoàn tất qua transaction khác sau khi biết kết quả. Khi chạy lại, tra cứu lần thử đã lưu theo mã tham chiếu. [Partial indexes](https://www.postgresql.org/docs/current/indexes-partial.html) · [Khóa hàng](https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE) · [Ràng buộc FK](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK)

### Trạng thái và nguyên tắc cập nhật

| Thực thể | Trạng thái |
|---|---|
| `checkout_session` | `OPEN`, `COMPLETED`, `EXPIRED`. Tiền về sau khi hết hạn đưa kỳ liên quan vào `NEEDS_REVIEW`, giữ lại `expired_at`. Khi chấp nhận giao bù và chốt kỳ, phiên chuyển sang `COMPLETED`. |
| `subscription_period` | `SCHEDULED`, `WAITING_STOCK`, `AWAITING_PAYMENT`, `VERIFYING`, `PAYMENT_FAILED`, `PAST_DUE`, `NEEDS_REVIEW`, `PAID`, `SKIPPED`, `CLOSED`. `NEEDS_REVIEW` giữ kỳ chưa chốt ở trạng thái chờ xử lý tiền đã về. Khi kỳ đã có `period_payment`, giữ `PAID` và gắn đối soát cho lần thu thừa. |
| `payment_attempt` | `CREATED`, `PENDING`, `VERIFYING`, `FAILED`, `SUCCEEDED`. Lần thu `SUCCEEDED` có thể đang chờ đối soát nghiệp vụ. Lưu thêm `review_state` để phân biệt `PENDING`, `ACCEPTED`, `REFUND_PENDING` và `REFUNDED` trong ngoại lệ. |
| `delivery_order` | `PREPARING`, `PACKING`, `SHIPPING`, `DELIVERED`, `DELIVERY_FAILED`. Bộ phận giao hàng cập nhật trạng thái độc lập với lần thu tiền. |

Với hộp đầu hoặc checkout thay thế, khóa hàng tài khoản trước để tuần tự hóa cả lượt mua. Sau đó dùng thứ tự chung cho IPN, hết hạn và Quartz là thuê bao → kỳ → lần thu/phiếu giữ hàng → ưu đãi nếu có → các SKU theo mã. Khi thao tác chạm nhiều thuê bao trong cùng lượt mua, lấy các hàng cùng loại theo thứ tự mã. Job phục hồi lần `CREATED` dùng đúng mã đã cấp. Với lần `PENDING` hoặc `VERIFYING`, đối soát theo cùng mã trước khi mở lần khác.

Khi ghi nhận một lần `SUCCEEDED` chờ đối soát, cập nhật trạng thái kỳ `NEEDS_REVIEW` trong cùng transaction nếu kỳ chưa chốt. Trong lúc đó, checkout, Quartz và API thử lại đều chặn khởi tạo lần thu mới. Giữ trạng thái chờ cho đến khi khoản tiền được chấp nhận vào kỳ hoặc hoàn tiền đã được xác nhận. Các lần thu đang mở khi phát hiện tiền về muộn chỉ tiếp tục đối soát, bao gồm trường hợp đã có một yêu cầu đang ở bên VNPAY.

### Vòng đời checkout hết hạn

1. `POST /checkouts` xác thực chủ địa chỉ, tính phí, chốt giá và trong một transaction tạo thuê bao `PENDING_ACTIVATION`, kỳ `INITIAL` số 1, các dòng SKU, checkout `OPEN`, phiếu giữ hàng và claim ưu đãi nếu đủ điều kiện. Lần thu chỉ được tạo ở API thanh toán.
2. Job định kỳ quét phiên `OPEN` có `expires_at <= now`. Trong một transaction, đặt checkout `EXPIRED`, thuê bao chưa kích hoạt `ABANDONED`, trả giữ hàng và trả claim chưa dùng. Đóng kỳ chưa chốt, riêng kỳ đã vào `NEEDS_REVIEW` giữ trạng thái đó. Giữ mã tham chiếu và lịch sử để xử lý IPN đến muộn. Một lần thu chưa rõ vẫn phải đối soát dù phiên đã hết hạn.
3. Checkout thay thế nhận `replacesCheckoutId` của phiên hết hạn thuộc cùng tài khoản. Nó giữ `checkout_intent_id` nhưng tạo thuê bao chờ kích hoạt, kỳ đầu, checkout và giữ hàng mới. Trước khi phát URL cho phiên thay thế, khóa lượt mua theo hàng tài khoản và kiểm không có lần thu cũ chưa rõ, khoản đã thu chờ đối soát hoặc checkout đã hoàn tất trong lượt đó.
4. Nếu xác nhận thu tiền đến sau khi checkout cũ hết hạn, đưa kỳ cũ vào `NEEDS_REVIEW` và giữ thuê bao `ABANDONED` đến khi có quyết định. Chặn giao bù khi checkout thay thế có khoản đã áp dụng, còn chờ xác minh hoặc đang đối soát. Để giao bù, phải giữ lại được hàng, có xác nhận lịch mới của khách và còn quyền ưu đãi nếu đã giảm giá. Với phiên nguyên giá, đối chiếu giá đã chốt và bỏ qua bước kiểm claim. Nếu checkout thay thế còn mở và chưa thu, đóng phiên đó và trả giữ hàng trong cùng transaction khi chấp nhận giao bù. Claim chưa dùng của phiên thay thế có thể chuyển sang checkout cũ trong transaction này. Thuê bao chỉ chuyển `ACTIVE` sau khi ghi nhận kỳ thanh toán.

## 3. API mua hộp đầu qua VNPAY Sandbox

API của ứng dụng dùng tiền tố `/api/v1`. IPN giữ đường dẫn `/api/payments/vnpay/ipn` để khớp URL đăng ký với VNPAY và cấu hình demo trong bản Word. API của khách dùng cookie phiên và kiểm quyền sở hữu ở Spring Boot. Gửi CSRF token cho thao tác ghi từ trình duyệt, kể cả khi chưa đăng nhập. IPN là giao tiếp máy chủ riêng. Với API yêu cầu phiên, trả `401` khi chưa xác thực, `403` khi thiếu quyền chức năng và `404` khi không tìm thấy đối tượng trong phạm vi được phép. Các danh sách phân trang nhận `page` từ 0 và `size` từ 1 đến 100, mặc định 20. Kết quả gồm `items`, `page`, `size`, `total`. Các lệnh tạo checkout, yêu cầu thanh toán, đổi phương thức, thử lại và xử lý đối soát dùng `Idempotency-Key`. Cùng khóa, cùng nội dung trả lại kết quả đã lưu. Cùng khóa khác nội dung trả `409 IDEMPOTENCY_CONFLICT`. Mã lỗi nghiệp vụ trả theo dạng `{ "code": "...", "message": "..." }`.

| API | Yêu cầu và kết quả |
|---|---|
| `GET /api/v1/plans` | Trả `planVersionId`, chu kỳ, giá định kỳ và tùy chọn khẩu vị đang mở bán. |
| `GET /api/v1/addons` | Trả SKU phụ kiện đang bán kèm, giá VND và tình trạng khả dụng. Checkout kiểm lại tồn khi giữ hàng. |
| `POST /api/v1/addresses` | Khách gửi `recipientName`, `phone`, `addressLine`. Spring Boot định vị với Goong, trả `201` với `addressId`, `shippingZoneCode` và `shippingVnd` dự kiến. Checkout đối chiếu địa chỉ thuộc tài khoản và tính phí từ vùng giao. |
| `POST /api/v1/checkouts` | Nhận `planVersionId`, `addressId`, `preferences`, `addons[]` gồm `skuId` và `quantity`, cùng `consentToSimulatedRenewal`. Khi mở lại phiên hết hạn, gửi `replacesCheckoutId`. Trả `201` với `checkoutId`, `expiresAt`, `price` gồm cả quyết định ưu đãi, và lịch dự kiến. Trả `409 OUT_OF_STOCK`, `PROMOTION_RESERVED` hoặc `CHECKOUT_INTENT_COMPLETED` khi xung đột. Trả `422` khi dữ liệu hoặc đồng ý liên kết phương thức không hợp lệ. |
| `POST /api/v1/checkouts/{checkoutId}/payments/vnpay` | Dùng checkout còn hạn và số tiền đã lưu. Trả `paymentAttemptId`, `txnRef`, `redirectUrl`. Nếu lần đang chờ còn có thể tiếp tục, trả đường dẫn hiện hành và mã cũ. Phiên hết hạn trả `409 CHECKOUT_EXPIRED`. Lần thu trước đang xác minh trong cùng lượt mua trả `409 PREVIOUS_PAYMENT_UNRESOLVED`. Khoản đã thu còn chờ xử lý trả `409 PAYMENT_REVIEW_PENDING`. |
| `GET /api/payments/vnpay/ipn` | Địa chỉ HTTPS công khai của Spring Boot đã đăng ký với VNPAY. Nhận query từ VNPAY, xác minh chữ ký và trả JSON `RspCode`, `Message` theo giao thức nhà cung cấp. |
| `GET /api/v1/payments/vnpay/{txnRef}/status` | Next.js gọi từ `/checkout/result` bằng `vnp_TxnRef` sau khi khách quay lại. Chỉ chủ checkout đọc được `attemptStatus`, trạng thái chung `status`, `totalVnd`, `subscriptionId` và `orderId` khi có. |
| `GET /api/v1/checkouts/{checkoutId}` | Dùng khi khách quay lại website hoặc mất phiên trình duyệt thanh toán. Trả trạng thái, `expiresAt`, `price` đã lưu và lần thử hiện hành sau khi xác thực quyền sở hữu. Việc tải lại giữ nguyên hạn và quyết định giá. |
| `GET /api/v1/admin/payment-attempts` | Quản trị viên có quyền đối soát. Mặc định `queue=OPEN`, nhận `txnRef`, `reviewState`, `attemptStatus`, `from`, `to` theo ngày mở UTC+7, `page`, `size`. Sắp xếp tăng dần theo thời điểm mở và mã lần thu. Trả `attemptId`, `txnRef`, `checkoutId`, `periodId`, `subscriptionId`, `openedAt`, `expectedAmountVnd`, `receivedAmountVnd` (từ xác nhận thành công đã kiểm tra, NULL nếu chưa biết), `attemptStatus`, `reviewState`, `reviewReason`. |
| `GET /api/v1/admin/payment-attempts/{attemptId}` | Quản trị viên có quyền đối soát. Trả dữ liệu một dòng, `reviewVersion`, `attempts`, `reconciliations`, `notices`, `periodStatus`, `orderId`, `stockBySku`, `promotion`, `replacementCheckouts`, `proposedDeliveryOn`, `refunds` và `actions` kèm lý do khóa. Cho đọc lại hồ sơ đã đóng. |
| `POST /api/v1/admin/payment-attempts/{attemptId}/reconcile` | Quản trị viên có quyền đối soát gửi `reviewVersion`. Lưu yêu cầu `QUEUED` và outbox cùng giao dịch. Trả `202` với `reconciliationId`, `status`. Yêu cầu mới khi đã có truy vấn đang chạy trả `409 RECONCILIATION_IN_PROGRESS`. Job truy vấn VNPAY theo đúng `txn_ref`. Hai yêu cầu cùng lúc chỉ có một truy vấn đang mở. Đọc lại hồ sơ để lấy kết quả. |
| `POST /api/v1/admin/payment-attempts/{attemptId}/resolution` | Quản trị viên có quyền đối soát gửi `reviewVersion`, `decision` và `reason` bắt buộc. Giao bù cần thêm `deliveryOn` và `customerAgreedAt`. Trả `200` kèm `orderId` khi chấp nhận, hoặc `202` kèm `refundId` và `reviewState = REFUND_PENDING` khi đã ghi yêu cầu hoàn. Thiếu lý do hoặc ngày xác nhận không hợp lệ trả `422 INVALID_RESOLUTION`. |

### Quyết định ưu đãi hộp đầu

Máy chủ kiểm `FIRST_BOX_50` khi tạo checkout dưới khóa tài khoản. Hai API tạo và đọc checkout trả cùng cấu trúc `price`. Frontend hiển thị đúng tổng đã chốt và đợi khách xác nhận trước khi chuyển sang VNPAY.

| Tình huống | Kết quả | Hành vi giao diện |
|---|---|---|
| Đủ điều kiện và giữ được ưu đãi | `201`, `promotionEligible = true`, `promotionReason = APPLIED` | Giảm 50% riêng giá hộp, làm tròn xuống VND. |
| Tài khoản đã dùng ưu đãi | `201`, `promotionEligible = false`, `promotionReason = ALREADY_USED`, `discountVnd = 0` | Hiện “Đã dùng ưu đãi 50%”. Với cùng giỏ bên dưới, tổng là 305.000 đ. Giữ nguyên claim đã dùng của lượt trước. |
| Ưu đãi đang được giữ ở phiên khác | `409 PROMOTION_RESERVED` | Hướng dẫn quay lại hoặc chờ hết hạn. Hủy toàn bộ thay đổi của lần tạo bị từ chối. |

Chỉ `ALREADY_USED` cho phép hiện thông báo đã dùng. `discountVnd` chỉ thể hiện số tiền. Khi mở phiên thay thế sau khi hết hạn, kiểm quyền ưu đãi lại. Mỗi phiên giữ kết quả của chính nó.

Ví dụ rút gọn kết quả checkout với đơn vị VND. Khách mua hộp 240.000 đồng, phụ kiện 45.000 đồng và phí giao 20.000 đồng. Giảm hộp đầu 120.000 đồng, tổng thanh toán 185.000 đồng.

```json
{
  "checkoutId": "6b12dd40-6682-4cda-89cc-55d94cecf120",
  "status": "OPEN",
  "expiresAt": "2026-12-13T09:15:00+07:00",
  "price": {
    "boxVnd": 240000,
    "addonsVnd": 45000,
    "shippingVnd": 20000,
    "promotionEligible": true,
    "promotionReason": "APPLIED",
    "discountVnd": 120000,
    "totalVnd": 185000,
    "recurringBoxVnd": 240000
  }
}
```

Với tài khoản đã sử dụng ưu đãi, cùng giỏ hàng cho kết quả `price` sau.

```json
{
  "boxVnd": 240000,
  "addonsVnd": 45000,
  "shippingVnd": 20000,
  "promotionEligible": false,
  "promotionReason": "ALREADY_USED",
  "discountVnd": 0,
  "totalVnd": 305000,
  "recurringBoxVnd": 240000
}
```

### Xử lý IPN và Return URL

1. Kiểm HMAC-SHA512 của thông điệp theo quy tắc ký và mã hóa của VNPAY. Đối chiếu `vnp_TmnCode`, `vnp_TxnRef` và `vnp_Amount` với bản ghi lần thử. VNPAY biểu diễn số tiền bằng VND nhân 100. Thành công khi cả `vnp_ResponseCode` và `vnp_TransactionStatus` là `00`. Kết quả chưa rõ hoặc mâu thuẫn với kết quả đã lưu được ghi để đối soát trước khi thử tiếp. [VNPAY PAY và IPN](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html)
2. Với IPN thành công, khóa theo thứ tự ở mục 2 và kiểm phiên, phiếu giữ hàng, khoản chờ đối soát cùng lượt mua và checkout đã hoàn tất. Nếu đủ điều kiện, trong một transaction ghi kết quả, tạo `period_payment`, xuất kho đã giữ, đổi claim của phiên sang `REDEEMED` nếu có, sinh token mô phỏng, kích hoạt thuê bao, lưu đơn và chứng từ, cố định nguồn first-touch nếu là đơn đầu của khách, rồi ghi outbox. Ngày giao dự kiến của hộp đầu là ngày thanh toán cộng hai ngày lịch. Lưu ngày này làm mốc cho lịch định kỳ.
3. Với IPN thành công sau khi phiên hết hạn, hàng đã trả về kho hoặc lượt mua chưa đủ điều kiện chốt, lưu `payment_attempt.status = SUCCEEDED`, đặt `review_state = PENDING` và kỳ chưa chốt sang `NEEDS_REVIEW`. Nếu kỳ đã có `period_payment`, giữ kỳ `PAID` và chuyển khoản thu thừa vào đối soát/hoàn. Khi xác nhận hoàn hết khoản chưa được áp dụng và mọi lần thu của kỳ đã được đối soát xong, đóng kỳ chưa chốt. Doanh thu ghi nhận từ khoản đã áp dụng vào kỳ.
4. Phản hồi `00` sau khi đã lưu lần xử lý hợp lệ đầu tiên, kể cả khi cần đối soát tiếp. Phản hồi `02` khi thông báo đã được xử lý. Dùng `01` cho tham chiếu không tìm thấy, `04` cho lệch tiền, `97` cho chữ ký sai và `99` cho lỗi hệ thống. Với `01`, `04` hoặc `97`, lưu `audit_log` với mã lý do, thời điểm và request ID. Nếu xác định được đối tượng từ thông báo đã xác thực chữ ký, gắn mã lần thu. Phản hồi bị từ chối giữ nguyên trạng thái thu, kỳ và đơn. [Mã phản hồi VNPAY IPN](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html)
5. Trang Return URL chỉ tra cứu và hiển thị một trong các kết quả `PENDING`, `VERIFYING`, `PAID`, `FAILED`, `EXPIRED` hoặc `NEEDS_REVIEW`. Nếu VNPAY quay về trước IPN, hiển thị đang xác minh và đọc lại trạng thái. Hồ sơ giao dịch được cập nhật bởi IPN hoặc kết quả đối soát từ máy chủ.

### Trình tự xử lý hồ sơ đối soát

1. **Mở hồ sơ.** Dùng `attemptId` làm mã hồ sơ. Lần thu VNPAY có kết quả chưa rõ cần tra cứu chuyển sang `VERIFYING`. Tiền về muộn hoặc thu thừa dùng `SUCCEEDED` với `review_state = PENDING`. Trong cùng giao dịch, ghi lý do và thời điểm mở, tăng `review_version`. Danh sách `OPEN` lấy lần có `review_opened_at` và chưa có `review_resolved_at`, bao gồm khoản đang hoàn. Cho chọn `queue=CLOSED` hoặc `ALL`. Khi chưa biết đã thu tiền hay chưa, `review_state` là NULL. Giao diện dùng nhãn “Đang xác minh” khi `VERIFYING`, “Cần đối soát” khi chờ quyết định. Lỗi `409 PAYMENT_REVIEW_PENDING` chặn thanh toán lại.
2. **Tra cứu.** Chỉ cho phép `reconcile` với lần VNPAY cần xác minh hoặc chờ quyết định. Khi truy vấn đang chạy, khóa thao tác lặp và quyết định mới. Lưu phản hồi hợp lệ vào `payment_notice` với `source = QUERY` rồi xử lý như IPN. Nếu IPN đã hoàn tất trước, đọc lại trạng thái dưới khóa, không ghi nhận tiền lần hai. Lỗi mạng giữ hồ sơ mở để truy vấn lại. Kết quả xác định thất bại hoặc đã áp dụng bình thường đóng hồ sơ. Khoản thành công chưa áp dụng vẫn chờ quyết định.
3. **Kiểm tra lại khi xác nhận.** `actions` gồm `RECONCILE`, `ACCEPT_WITH_NEW_STOCK`, `REFUND_FULL`, mỗi mục có `enabled` và `blockedReason`. Khóa theo thứ tự mục 2, đối chiếu `reviewVersion` rồi kiểm lại trạng thái, tồn, claim và cả lượt mua. Chỉ xử lý quyết định khi đã xác minh `SUCCEEDED`, `review_state = PENDING` và lần đó chưa áp dụng. Dữ liệu cũ trả `409 REVIEW_CHANGED`, lựa chọn bị khóa trả `409 RESOLUTION_BLOCKED` kèm lý do. Frontend tải lại chi tiết.
4. **Giao bù.** Với `ACCEPT_WITH_NEW_STOCK`, áp dụng đủ điều kiện ở mục 2, lưu lịch khách đồng ý trong đơn và bằng chứng xác nhận trong audit. Thiếu hàng, hết quyền ưu đãi của phiên đã giảm, thiếu đồng ý hoặc có giao dịch cạnh tranh thì khóa nút. Nếu đã có đơn của kỳ, chỉ xét hoàn khoản thừa. Khi hợp lệ, hoàn tất đúng một lần như IPN, đặt `ACCEPTED` và đóng hồ sơ.
5. **Hoàn tiền.** `REFUND_FULL` hoàn toàn bộ khoản chưa áp dụng, ghi `payment_refund` và outbox trước khi gọi nhà cung cấp. Chặn yêu cầu hoàn thứ hai khi đang chờ. Chỉ xác nhận hoàn thành công mới chuyển `REFUNDED` và đóng hồ sơ. Lỗi chưa rõ giữ trạng thái chờ để tra cứu cùng mã. Nếu xác nhận hoàn thất bại dứt điểm, đưa về `PENDING` để xử lý lại sau khi kiểm tra số tiền còn được hoàn. Hoàn khoản thừa giữ nguyên đơn, chứng từ và doanh thu của lần thu đã áp dụng.
6. **Lưu vết.** Hai lệnh POST kiểm `Idempotency-Key` theo mục 3 trước khi kiểm phiên bản cho yêu cầu mới. Ghi quyết định, lý do, người thao tác và trước/sau vào `audit_log`. Mỗi lần chuyển trạng thái cập nhật phiên bản. Khi kết thúc, ghi `review_resolved_at`. Hồ sơ chỉ trả dữ liệu nghiệp vụ đã chuẩn hóa, loại bỏ bí mật và nội dung IPN gốc.

## 4. Gia hạn tự động và API tra cứu

| API | Yêu cầu và kết quả |
|---|---|
| `GET /api/v1/subscriptions/{subscriptionId}` | Trả gói, trạng thái, `cancelRequestedAt`, `cancelledAt`, ngày giao dự kiến, mốc chốt tiếp theo và trạng thái phương thức thanh toán của chủ thuê bao. Khi đã yêu cầu hủy nhưng chưa có ngày hủy thực tế, hiển thị “Đã yêu cầu hủy” và khóa thu mới. |
| `GET /api/v1/subscriptions/{subscriptionId}/periods` | Trả danh sách kỳ có phân trang, gồm mốc bỏ qua, lý do và trạng thái đơn giao. |
| `GET /api/v1/subscriptions/{subscriptionId}/periods/{sequenceNo}` | Trả `d0At`, `nextActionAt`, `pastDueAt`, `pastDueUntil`, `retryAllowed`, `retryBlockedReason`, các lần thử, kết quả và mã đơn giao nếu có. Banner dùng ngày giờ `pastDueUntil` theo UTC+7, độc lập với giờ chốt 09:00. |
| `POST /api/v1/subscriptions/{subscriptionId}/payment-methods` | Nhận xác nhận đổi phương thức mô phỏng. Vô hiệu token cũ, tạo token mới và cập nhật phương thức đang dùng trong cùng transaction. Trả mã phương thức và trạng thái. Nếu kỳ đang xác minh, phương thức mới được lưu và lần thu tiếp theo chờ đối soát. |
| `POST /api/v1/subscriptions/{subscriptionId}/periods/{sequenceNo}/retry` | Chủ thuê bao yêu cầu thử lại trong 7 ngày quá hạn. Khóa kỳ và kiểm tồn, lần cũ cùng trạng thái đối soát. Trả `202` khi đã ghi yêu cầu. Trả `409 PAYMENT_REVIEW_PENDING` nếu có khoản thành công chưa đối soát xong, `PAYMENT_VERIFYING` nếu kết quả lần trước chưa rõ, `PERIOD_ALREADY_PAID` hoặc `RETRY_WINDOW_CLOSED` ở các trường hợp còn lại. Job kiểm lại điều kiện trước khi thực hiện lệnh đã ghi. |

Khi `retryAllowed = false`, trả lý do như `PAYMENT_VERIFYING`, `PAYMENT_REVIEW_PENDING`, `PERIOD_ALREADY_PAID`, `RETRY_WINDOW_CLOSED` hoặc `CANCEL_REQUESTED`. Sau yêu cầu hủy, endpoint thử lại trả `409 CANCEL_REQUESTED`. Khi đang xác minh, banner giữ hạn gốc và giải thích việc hoãn tự hủy.

### Quy trình Quartz

Quartz gọi `RenewalService.processDue(now, batchSize)` trong Spring Boot. API thử thủ công chỉ ghi yêu cầu xử lý kỳ của khách vào PostgreSQL. Các lần thử tự động được điều phối từ lịch của backend.

1. **Chốt lịch.** Quartz lấy thuê bao đã kích hoạt có `next_cutoff_at <= now`. Khi khóa được thuê bao, kiểm tra yêu cầu hủy, tạm dừng, kỳ đã chốt còn treo, kỳ `NEEDS_REVIEW` và tình trạng giao hộp trễ. Ghi `SKIPPED` nếu có điều kiện bỏ qua rồi tiến con trỏ lịch gốc. Hộp giao trễ và khoảng cách đến kỳ tiếp theo được xử lý theo mục 4.3 của đặc tả. Các mốc đã qua được xét theo thứ tự khi backend khởi động lại.
2. **Giữ hàng và thu.** Với kỳ đủ điều kiện, chốt gói, giá, địa chỉ và các dòng SKU. Thiếu hàng đặt `WAITING_STOCK`. Khi đủ hàng, tạo lần thử D0, đặt `d0_at` lúc bộ mô phỏng thực hiện lần đầu và lưu mốc D+2, D+5 dựa trên D0. Bộ mô phỏng dùng cùng mã lần thử để trả lại cùng kết quả nếu job bị chạy lại.
3. **Thử lại và quá hạn.** Kịch bản `RECOVER_ON_RETRY` thành công ở lần thử thứ hai của kỳ. Mốc đến hạn trong khi lần trước còn xác minh được bỏ qua. Hết lịch tự động và đã xác nhận chưa thu được tiền thì trả hàng giữ, chuyển `PAST_DUE` và đặt `past_due_until = past_due_at + interval '7 days'` theo UTC+7. Lần thử thủ công thất bại giữ nguyên hạn này. Tự hủy khi hết hạn và đã đối soát xong.
4. **Hoàn tất kỳ.** Khi mô phỏng thành công, dùng chung logic ghi `period_payment`, tạo đơn, phát hành chứng từ và ghi outbox. Nếu hộp giao trễ, cập nhật ngày giao dự kiến của đơn và giữ mốc lịch gốc của thuê bao. Khi có yêu cầu hủy trong lúc xác minh, dừng tạo lần thử mới và giải quyết lần đang mở trước khi thực thi hủy.
5. **Trình diễn.** VNPAY Sandbox xử lý hộp đầu. Tài khoản thử nhận token `RECOVER_ON_RETRY`. Dùng profile demo đặt kỳ kế đến hạn sau khoảng một phút, mô phỏng D+2 sau D0 một phút và D+5 sau D0 hai phút. Quartz gọi service nghiệp vụ bên trong Spring Boot. Kết quả cần thấy là hai bản ghi lần thử, một lần ghi nhận tiền, một đơn giao và lịch tiếp theo đã lưu.

## 5. API bổ sung theo đặc tả

### Xác thực và khôi phục mật khẩu

Next.js gọi các API này qua cùng origin với website. Spring Boot xác thực bằng Spring Security, lưu phiên phía máy chủ qua Spring Session JDBC và cấu hình cookie phiên `HttpOnly`, `Secure`, `SameSite=Lax`. Sau khi đăng nhập hoặc đăng xuất, frontend lấy CSRF token mới trước yêu cầu ghi tiếp theo. Phản hồi chứa phiên, thông tin cá nhân hoặc CSRF token dùng `Cache-Control: no-store`. [CSRF với Spring Security](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)

| API | Yêu cầu và kết quả |
|---|---|
| `GET /api/v1/auth/csrf` | Cho phép truy cập trước đăng nhập. Trả `token` và `headerName`. Frontend gửi token dưới header do API trả cho yêu cầu ghi từ trình duyệt. |
| `POST /api/v1/auth/register` | Nhận `email`, `displayName`, `password` và `marketingConsent` tùy chọn, gồm `granted` và `noticeVersion`. Chỉ ghi lựa chọn cho tài khoản tạo mới theo quy tắc bên dưới. Chuẩn hóa email, kiểm tra đầu vào và tạo tài khoản `CUSTOMER` nếu đủ điều kiện. Gửi phản hồi `200` chung cho email mới và đã tồn tại. Người dùng đăng nhập sau khi gửi form. |
| `POST /api/v1/auth/login` | Nhận email và mật khẩu. Khi thành công, đổi mã phiên, đặt cookie và trả `200` với `id`, `displayName`, `role`. Khi thất bại, trả `401 INVALID_CREDENTIALS` chung và ghi `auth_event`. Giới hạn tần suất theo IP và định danh tài khoản. |
| `POST /api/v1/auth/logout` | Hủy phiên hiện tại, dọn cookie phiên và ghi sự kiện đăng xuất. Trả `204`. |
| `GET /api/v1/auth/me` | Trả `id`, `email`, `displayName`, `role` của tài khoản hiện tại. Trả `401` nếu phiên đã hết hạn hoặc bị thu hồi. |
| `PUT /api/v1/me/password` | Chủ tài khoản đang đăng nhập gửi `currentPassword`, `newPassword`. Khóa tài khoản, kiểm mật khẩu hiện tại và quy tắc mật khẩu mới. Sai trả `422 CURRENT_PASSWORD_INVALID` hoặc `422 NEW_PASSWORD_INVALID`. Thành công trả `204`, yêu cầu đăng nhập lại. |
| `POST /api/v1/auth/forgot-password` | Nhận email, kiểm giới hạn tần suất rồi xử lý yêu cầu bất đồng bộ. Luôn trả thông báo `202` chung cho email hợp lệ, dù có tài khoản hay chưa. Chỉ cấp token và gửi link qua Resend khi tài khoản đủ điều kiện. |
| `POST /api/v1/auth/reset-password` | Nhận `token` và `newPassword`. Khóa hàng tài khoản và token, kiểm hạn và trạng thái, cập nhật mật khẩu và đánh dấu token đã dùng trong cùng transaction. Thu hồi các phiên cũ trước khi trả `204`. Token sai, hết hạn hoặc đã dùng trả cùng mã `422 RESET_TOKEN_INVALID_OR_EXPIRED`. |

Token đặt lại mật khẩu dùng một lần, hết hạn sau **30 phút**, và chỉ lưu bản băm trong `password_reset_token`. Nếu gửi qua outbox, dữ liệu chứa link được mã hóa bằng khóa phía máy chủ và xóa sau khi gửi hoặc hết hạn. Job kiểm token còn hiệu lực trước khi gửi. Log chỉ giữ mã yêu cầu và kết quả, không chứa mật khẩu, token hoặc link đặt lại. Cảnh báo đăng nhập đếm từ `auth_event` theo IP hoặc định danh tài khoản và dùng ngưỡng trong đặc tả Word. [OWASP Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)

**Đổi mật khẩu trong tài khoản.** Sau khi xác minh mật khẩu hiện tại, băm mật khẩu mới, cập nhật `password_changed_at`, thu hồi các token đặt lại chưa dùng và tất cả phiên cũ. Ghi `auth_event` loại `PASSWORD_CHANGE` và kết quả, tuyệt đối không ghi mật khẩu hoặc giá trị băm vào nhật ký. Nếu xác minh sai, giữ nguyên thông tin đăng nhập. [OWASP – Change Password Feature](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#change-password-feature)

### Sổ địa chỉ và hiệu lực giao hàng

| API | Quyền và kết quả |
|---|---|
| `GET /api/v1/addresses` | Chủ tài khoản xem các bản hiện hành, sắp xếp theo `createdAt` mới nhất rồi `addressId`. Trả `addressId`, `recipientName`, `phone`, `addressLine`, `shippingZoneCode` và `serviceable`. Sổ trống trả `200` và `items: []`. |
| `GET /api/v1/addresses/{addressId}` | Trả bản thuộc chủ tài khoản để sửa hoặc xem lại địa chỉ thuê bao đang dùng, kèm `superseded`. ID ngoài phạm vi trả `404`. |
| `PATCH /api/v1/addresses/{addressId}` | Nhận các trường thay đổi trong `recipientName`, `phone`, `addressLine`. Định vị lại nếu đổi địa chỉ. Khóa bản cũ, đánh dấu `superseded_at`, tạo bản mới trong cùng giao dịch. Trả `200` với `addressId` mới, `replacesAddressId`, vùng và phí dự kiến. Nếu bản đã được thay thế trả `409 ADDRESS_CHANGED`. |

Tạo địa chỉ qua API ở mục 3. Mỗi lượt sửa thành công trả mã mới để frontend cập nhật lựa chọn trong sổ. Phiên bản đã bị thay thế chỉ dùng để tra cứu và tiếp tục phục vụ thuê bao đã chọn nó trước đó. Spring Boot lấy chủ tài khoản từ phiên. Khi tạo hoặc sửa, trả `422 OUTSIDE_SERVICE_AREA` nếu ngoài vùng, `503 ADDRESS_LOOKUP_UNAVAILABLE` khi chưa xác định được và giữ dữ liệu cũ. Giao diện giữ phần đang nhập để thử lại. Khách chọn địa chỉ hiện hành khi tạo checkout. Nếu muốn dùng địa chỉ mới cho thuê bao, khách xác nhận qua thao tác đổi nơi giao ở mục 5. Hệ thống kiểm lại vùng và phí, trả `effectiveAt` cho kỳ chưa chốt. Các phiên đã chốt giá, kỳ trước và đơn đã tạo giữ nguyên `address_snapshot`.

### Danh mục công khai và SEO

| API | Yêu cầu và kết quả |
|---|---|
| `GET /api/v1/catalog/skus` | Duyệt SKU đang hiển thị và đã đến `published_at`. Tìm theo tên hoặc mã SKU với `q` và kết hợp các bộ lọc `category`, `origin`, `roastLevel`, `brewMethod`, `teaStyle`, `flavor`. Trả `skuId`, `slug`, tên, mô tả ngắn, ảnh đại diện và cách mua. Phân trang bằng `page`, `size`. Giới hạn trường sắp xếp ở tên và ngày công bố. |
| `GET /api/v1/catalog/skus/{slug}` | Trả mô tả, ảnh theo thứ tự, thông tin rang hoặc trà, dữ liệu SEO và các gói tương thích nếu SKU dùng trong hộp. SKU phụ kiện có giá mua kèm nếu đang mở bán. Slug chưa công bố hoặc đã ẩn trả `404`. |
| `GET /api/v1/plans/{slug}` | Trả tên và mô tả gói, ảnh đại diện, SKU thành phần, tùy chọn và các phiên bản đang bán kèm chu kỳ và giá định kỳ. Danh sách phiên bản cung cấp `planVersionId` cho checkout. |

Next.js dùng URL chuẩn `/san-pham/{slug}` và `/goi/{slug}` để hiển thị chi tiết, tạo metadata và đưa trang đã công bố vào sitemap. Sinh `BreadcrumbList` từ đường dẫn điều hướng hiển thị. Đối với trang gói đang bán, `Product` lấy tên, mô tả và ảnh từ dữ liệu công khai. `Offer` dùng giá định kỳ đang hiển thị, đơn vị `VND` và điều kiện mua của phiên bản tương ứng. Với SKU là thành phần trong hộp, trang hiển thị gói tương thích và đường dẫn mua gói. Giá của cả gói thuộc trang gói. Dữ liệu `Review` hoặc `aggregateRating` được lấy từ đánh giá thật đang hiển thị nếu nhóm triển khai tính năng đó. [Product và Offer](https://developers.google.com/search/docs/appearance/structured-data/product-snippet) · [BreadcrumbList](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)

### Thuê bao, chứng từ và trắc nghiệm

| API | Quyền và kết quả |
|---|---|
| `POST /api/v1/subscriptions/{subscriptionId}/pause` | Chủ thuê bao gửi `resumeOn`. Kiểm giới hạn 60 ngày và mốc chốt. Trả ngày hiệu lực và lịch tự tiếp tục. Nếu đang quá hạn, đang xác minh hoặc có kỳ chờ xử lý tiền đã về, trả `409 SUBSCRIPTION_TRANSITION_BLOCKED`. |
| `POST /api/v1/subscriptions/{subscriptionId}/resume` | Chủ thuê bao xác nhận tiếp tục trước hạn. Trả mốc chốt và ngày giao kế tiếp. Tự tiếp tục theo lịch dùng chung quy tắc chọn kỳ. |
| `POST /api/v1/subscriptions/{subscriptionId}/plan-changes` | Chủ thuê bao gửi `newPlanVersionId` và khẩu vị phù hợp. Áp dụng cho kỳ chưa chốt tiếp theo, trả ngày hiệu lực và báo giá. Dùng cùng điều kiện chặn như tạm dừng. |
| `POST /api/v1/subscriptions/{subscriptionId}/cancel` | Chủ thuê bao yêu cầu hủy. Ghi nhận yêu cầu, dừng tạo lần thu mới và trả `202` nếu còn tiền đang xác minh hoặc chờ xử lý. Kỳ đã chốt tiếp tục theo quy tắc của đặc tả. |
| `PATCH /api/v1/subscriptions/{subscriptionId}/delivery` | Chủ thuê bao cập nhật `addressId` hoặc `preferences`. Kiểm vùng giao và lựa chọn gói. Trả mốc hiệu lực cho kỳ chưa chốt, dùng snapshot hiện có cho kỳ đã chốt. |
| `GET /api/v1/invoices/verify/{verificationCode}` | Công khai. Trả số chứng từ, ngày phát hành và trạng thái `VALID` hoặc `REVOKED`. Mã không hợp lệ trả `404`. |
| `GET /api/v1/orders/{orderId}/invoice.pdf` | Chủ đơn đã thanh toán tải PDF. Mã QR trỏ về trang xác thực công khai trên Next.js. |
| `GET /api/v1/quiz` | Công khai. Trả phiên bản đang dùng, câu hỏi và lựa chọn. |
| `POST /api/v1/quiz-results` | Khách ẩn danh hoặc đã đăng nhập gửi `quizVersion` và câu trả lời. Máy chủ lấy phiên từ cookie, lưu kết quả và trả hồ sơ khẩu vị, `resultId` cùng phiên bản gói gợi ý nếu có. |
| `GET /api/v1/me/marketing-consent` | Khách đã đăng nhập lấy `purpose`, `granted`, `noticeVersion`, `recordedAt` để đặt trạng thái ô nhận thư. Chưa có sự kiện thì trả `granted = false`, `recordedAt = null` và phiên bản thông báo hiện hành. |
| `PUT /api/v1/me/marketing-consent` | Khách đã đăng nhập gửi `granted` và `noticeVersion` cho thư nông trại. Kiểm phiên bản hiện hành khi bật lại. Luôn cho phép tắt. Ghi thay đổi với `source = SETTINGS`. Trả `200` với trạng thái hiện hành. Gửi lại cùng lựa chọn và phiên bản giữ nguyên bản ghi. |

### Lựa chọn tiếp thị và trang hủy nhận thư công khai

**Khi đăng ký.** Ô nhận thư bỏ chọn mặc định. Form đăng ký lấy nội dung và mã phiên bản thông báo từ cấu hình công khai của website, dùng chung với backend. Frontend gửi `marketingConsent` ngay trên form đăng ký. Backend lưu tài khoản mới và sự kiện `FARM_STORY` có `source = REGISTER` trong cùng giao dịch. Nếu bỏ trống, lưu `granted = false` với phiên bản thông báo hiện hành. Nếu chọn nhận, yêu cầu đúng `noticeVersion` đã hiển thị. Kiểm tra phiên bản trước khi tra email, trả `422 NOTICE_VERSION_INVALID` nếu không khớp. Với email đã tồn tại, trả cùng thông báo đăng ký chung và giữ nguyên mọi lựa chọn trước đó. Sau đăng nhập, màn cài đặt đọc và đổi bằng hai API `me` ở trên. Đăng nhập không tự ghi đè lựa chọn.

**Khi gửi thư.** Job kiểm lần đồng ý mới nhất ngay trước khi gửi mỗi tập. Nếu còn hiệu lực, tạo mã liên kết ngẫu nhiên, gắn với sự kiện đã cấp quyền và đặt hạn 90 ngày kể từ khi cấp theo quy ước demo. Backend ký mã liên kết, mục đích `FARM_STORY` và hạn dùng bằng HMAC-SHA256 với khóa riêng phía máy chủ. Không đặt email hay thông tin tài khoản trong token. Đường dẫn Next.js có dạng `/huy-nhan-thu#token=…`. Trang chỉ đọc token trong bộ nhớ rồi xóa phần fragment khỏi thanh địa chỉ. Không ghi token vào log, tracking, URL gọi API hay tham số chuyển trang.

| API công khai | Yêu cầu và kết quả |
|---|---|
| `POST /api/v1/marketing/unsubscribe/preview` | Gửi `token` trong JSON. Kiểm chữ ký, mục đích, hạn và liên kết với sự kiện đã cấp quyền. Trả `200` với `status = CONFIRM_REQUIRED` hoặc `ALREADY_UNSUBSCRIBED`. Mở thư hoặc tải trang xác nhận giữ nguyên lựa chọn. |
| `POST /api/v1/marketing/unsubscribe/confirm` | Sau khi khách bấm xác nhận, gửi lại `token`. Kiểm lại dưới khóa tài khoản và liên kết. Nếu quyền vẫn khớp, thêm đúng một sự kiện `granted = false`, `source = EMAIL_LINK`, đánh dấu `used_at` trong cùng giao dịch. Trả `200` với `status = UNSUBSCRIBED`. |

Hai lệnh cho phép khách chưa đăng nhập lấy CSRF token như mục 5. Xác định người nhận từ liên kết, độc lập với phiên có thể đang đăng nhập tài khoản khác. Khi đã tắt, gửi lặp hợp lệ trả `ALREADY_UNSUBSCRIBED`. Nếu người dùng đã bật lại ở phiên bản mới hơn, liên kết cũ không được tắt lựa chọn mới. Liên kết cũ sau khi bật lại, sai chữ ký, hết hạn hoặc sai mục đích cùng trả `422 UNSUBSCRIBE_LINK_INVALID_OR_EXPIRED`. Khi người nhận bật lại, cấp sự kiện đồng ý mới. Hai API công khai chỉ trả trạng thái, dùng `Cache-Control: no-store`. Email giao dịch, thông báo gia hạn và quyền thanh toán vẫn giữ nguyên. [OWASP – CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)

### Hồ sơ thuê bao và đơn giao cho quản trị viên

Spring Boot kiểm tra quyền vận hành trên từng yêu cầu. Tài khoản cơ sở dữ liệu `d1_report` chỉ đọc các view ở mục 6. API hồ sơ dùng tài khoản ứng dụng sau khi kiểm quyền. Mở hồ sơ từ biểu đồ cần quyền xem hồ sơ tương ứng. Ẩn hoặc khóa liên kết nếu thiếu quyền. Không trả token, dữ liệu thẻ hoặc phản hồi thô của nhà cung cấp.

| API | Dữ liệu và thao tác |
|---|---|
| `GET /api/v1/admin/subscriptions` | Danh sách độc lập từ menu, lọc theo `subscriptionId`, `status`, `planId`, `cycle`, `page`, `size`. Mặc định lấy thuê bao từng kích hoạt. Lọc tường minh để tra cứu lượt chờ hoặc bỏ dở. Mỗi dòng có mã, gói, chu kỳ, trạng thái, `activatedAt`, `nextDeliveryOn`. Sắp theo thời điểm kích hoạt giảm dần, NULL cuối, rồi mã. |
| `GET /api/v1/admin/subscriptions/{subscriptionId}` | Thông tin thuê bao, gói, chu kỳ, trạng thái, `pausedUntil`, `cancelRequestedAt`, `cancelledAt`, `nextCutoffAt`, `nextDeliveryOn`, `paidPeriodCount` đếm từ `period_payment`. Mở danh sách kỳ bằng mã thuê bao. |
| `GET /api/v1/admin/subscriptions/{subscriptionId}/periods` | Danh sách kỳ phân trang, `sequenceNo` giảm dần. Trả `periodId`, `sequenceNo`, `kind`, `status`, `scheduledDeliveryOn`, `totalVnd`, `skipReason`, `orderId` có thể NULL. Kỳ bỏ qua hiển thị lý do và ẩn nút mở đơn. |
| `GET /api/v1/admin/subscriptions/{subscriptionId}/periods/{sequenceNo}` | Tra đúng cặp thuê bao và số kỳ. Trả gói, giá đã chốt, `pastDueUntil`, `attempts[]` tăng theo `attemptNo` gồm `attemptId`, `attemptNo`, `trigger`, `startedAt`, `expectedAmountVnd`, `status`, `reviewState`, `failureCode`. Trả riêng `appliedAttemptId`, `orderId` và `noOrderReason` khi chưa có đơn. |
| `GET /api/v1/admin/orders` | Bảng vận hành ngoài Dashboard. Lọc theo `subscriptionId`, `orderNo`, `status`, `from`, `to`, `page`, `size` trên thời điểm ghi nhận thanh toán. Trả cùng các cột bảng đơn mục 6, sắp theo `appliedAt` giảm dần rồi `orderId`. |
| `GET /api/v1/admin/orders/{orderId}` | Trả `orderId`, `orderNo`, `subscriptionId`, `periodId`, `sequenceNo`, `appliedAt`, `items`, `totalVnd`, `status`, `promisedDeliveryOn`, `deliveredAt`. Chỉ trả thông tin người nhận từ snapshot nếu có quyền giao hàng. Thay đổi trạng thái cần quyền cập nhật riêng. |

**Cách nối màn hình.** Từ Sankey, dùng API danh sách theo phân đoạn ở mục 6 thay cho danh sách toàn hệ thống. Giữ bộ lọc, số trang và vị trí cuộn khi mở hồ sơ. Truy vấn đúng `subscriptionId`, chọn kỳ theo `sequenceNo`, đi tới đơn theo `orderId` của kỳ. Lịch sử trong hồ sơ là lịch sử của thuê bao đó. Nút xem toàn bộ đơn của phân đoạn vẫn dùng API báo cáo theo ngày áp dụng thanh toán. Khi quay lại, khôi phục đúng danh sách trước đó. Xóa bộ lọc thì bỏ phân đoạn ở cả MRR và các danh sách báo cáo.

**Ví dụ rút gọn về kỳ gia hạn đã phục hồi.** Giao diện hiện hai lần thu, đánh dấu lần thứ hai đã được ghi nhận và chỉ mở một đơn. `orderId` thuộc kỳ, vì thế không tạo một nút mở đơn cho mỗi lần thử.

```json
{
  "sequenceNo": 2,
  "status": "PAID",
  "totalVnd": 260000,
  "attempts": [
    {
      "attemptId": "f9bc3246-1b88-4cb5-af03-1896519ceb71",
      "attemptNo": 1,
      "trigger": "AUTO",
      "startedAt": "2026-06-10T09:00:00+07:00",
      "expectedAmountVnd": 260000,
      "status": "FAILED",
      "reviewState": null,
      "failureCode": "DECLINED"
    },
    {
      "attemptId": "44ea1b3e-b1aa-4eed-826d-c8522c72ee32",
      "attemptNo": 2,
      "trigger": "AUTO",
      "startedAt": "2026-06-12T09:00:00+07:00",
      "expectedAmountVnd": 260000,
      "status": "SUCCEEDED",
      "reviewState": null,
      "failureCode": null
    }
  ],
  "appliedAttemptId": "44ea1b3e-b1aa-4eed-826d-c8522c72ee32",
  "orderId": "1922bba2-b070-4aa4-9de1-aed517745051",
  "noOrderReason": null
}
```

### Vận hành và tracking

| API | Quyền và kết quả |
|---|---|
| `PATCH /api/v1/admin/orders/{orderId}/status` | Quản trị viên cập nhật trạng thái giao và lý do giao thất bại. Máy chủ lưu thời điểm giao thực tế khi chuyển sang `DELIVERED`. |
| `POST /api/v1/admin/inventory/{skuId}/adjustments` | Quản trị viên nhập kho hoặc điều chỉnh `deltaQty` kèm lý do. Tạo `inventory_movement`, cập nhật tồn và ghi audit cùng transaction. Từ chối khi tồn mới thấp hơn phần đang giữ. |
| `PUT /api/v1/admin/campaigns/{campaignId}/costs/{spentOn}` | Quản trị viên nhập chi phí theo ngày, đơn vị VND. Thay giá trị tại cùng khóa chiến dịch/ngày và ghi audit trước/sau. |
| `PATCH /api/v1/admin/users/{userId}/role` | Chỉ tài khoản có quyền quản lý người dùng được đổi quyền. Ghi audit trước/sau và hủy phiên của tài khoản được đổi quyền để áp quyền mới. |
| `POST /api/v1/events` | Thu thập sự kiện trình duyệt thuộc danh sách cho phép như `page_view`, `product_view`, `add_to_cart`, `begin_checkout`. Dùng mã sự kiện để bỏ lặp, kèm phiên, UTM và loại thiết bị. Hoàn tất trắc nghiệm do API trắc nghiệm ghi. Sự kiện `purchase` và `renewal_paid` do máy chủ ghi khi đã chốt kỳ. |

Các API ghi cho đổi gói, hủy, nhập kho và đối soát dùng `Idempotency-Key`. Với các thay đổi nhạy cảm thành công, ghi audit cùng transaction với thay đổi. Ghi từ chối IPN trước khi trả mã lỗi. Nhật ký audit là dữ liệu chỉ nối thêm đối với vai trò ứng dụng.

## 6. Dashboard và cấu hình Supabase

### API biểu đồ và truy vấn chi tiết

Dashboard gọi từng API biểu đồ khi cần. Backend kiểm quyền quản trị rồi dùng datasource `d1_report`. Các biểu đồ nhận bộ lọc `from`, `to`, `cycle`, `planId`, `source` khi phù hợp. Hai ngày `from` và `to` đều được tính theo ngày lịch UTC+7. Máy chủ truy vấn đến trước đầu ngày sau `to`.

| API | Kết quả |
|---|---|
| `GET /api/v1/admin/dashboard/mrr` | Chuỗi MRR theo tháng và số thuê bao hoạt động tại từng mốc cuối tháng. Nhận thêm phân đoạn chuyển gói để lọc chéo từ Sankey. |
| `GET /api/v1/admin/dashboard/churn` | Nhận `groupBy=CYCLE` hoặc `PAID_PERIOD`. Mỗi nhóm trả `cycle` hoặc `paidPeriodNo`, `eligibleCount`, `voluntaryCount`, `involuntaryCount`, `churnRate`, `pendingCount`, `pausedCount` và `asOf`. Trả tỷ lệ dạng số từ 0 đến 1, NULL khi mẫu số bằng 0. |
| `GET /api/v1/admin/dashboard/plan-transitions` | Trả nút và luồng Sankey theo phiên bản gói. Mỗi luồng gồm `changeCount`, `subscriptionCount` và `drilldownFilter` để lấy nhóm thuê bao tương ứng. |
| `GET /api/v1/admin/dashboard/funnel` | Trả số phiên theo từng bước của phễu, nguồn UTM và loại thiết bị. |
| `GET /api/v1/admin/dashboard/cac-ltv` | Trả chi phí, khách mới, CAC và LTV 90 ngày theo chiến dịch và tháng thu hút. Gắn `cacSampleSize` và `ltvSampleSize` cho từng chỉ số. Nhóm chưa đủ cửa sổ trả `ltv90Vnd = null` và `observationComplete = false`. |
| `GET /api/v1/admin/dashboard/inventory` | Trả lượng xuất kho theo SKU, tồn khả dụng và số kỳ đang chờ hàng. |
| `GET /api/v1/admin/dashboard/alerts` | Trả lịch sử cảnh báo có phân trang, gồm đăng nhập thất bại, từ chối IPN, biến động hủy hoặc tạm dừng và kết quả thu. |
| `GET /api/v1/admin/dashboard/drill-down/subscriptions` | Dùng phân đoạn từ biểu đồ và `page`, `size` để trả các thuê bao phù hợp. Trả `subscriptionId`, gói, chu kỳ, trạng thái và ngày chuyển gần nhất trong phân đoạn hoặc ngày hủy tương ứng. Mỗi thuê bao một dòng. |
| `GET /api/v1/admin/dashboard/drill-down/orders` | Dùng cùng phân đoạn để trả các đơn liên quan trong khoảng ngày ghi nhận thanh toán được chọn. Phân trang theo thứ tự ổn định và trả `orderId`, `orderNo`, `subscriptionId`, `sequenceNo`, `appliedAt`, `totalVnd` và `status` giao hàng. |

**Lọc và xem chi tiết một luồng Sankey.** Phản hồi biểu đồ trả `drilldownFilter` gồm `segmentType=PLAN_TRANSITION`, `fromPlanVersionId`, `toPlanVersionId`, `transitionFrom`, `transitionTo` và các bộ lọc thành viên nếu có dưới tên `segmentCycle`, `segmentPlanId`, `segmentSource`. Chu kỳ và mã gói trong phân đoạn lấy theo gói đích của lần chuyển. Next.js gửi cùng phân đoạn khi lọc MRR, xem danh sách thuê bao hoặc xem đơn. Spring Boot lấy các `subscription_id` duy nhất từ sự kiện đổi gói đã có hiệu lực. Khoảng ngày chuyển gói xác định nhóm thuê bao. Khoảng ngày biểu đồ MRR hoặc ngày áp dụng thanh toán xác định các dòng báo cáo trong nhóm đó. Khi một thuê bao chuyển cùng luồng nhiều lần, `changeCount` đếm lượt chuyển và `subscriptionCount` đếm thuê bao duy nhất.

Drill-down thuê bao cũng nhận `segmentType=CHURN_COHORT` cùng chu kỳ, số kỳ đã trả và trạng thái quan sát. API báo cáo kiểm kiểu phân đoạn và các tham số tương ứng trước khi truy vấn. Mỗi trang trả `total`, `page`, `size`, `items` và giữ thứ tự ổn định bằng mã bản ghi làm tiêu chí phụ. API phân đoạn trả `subscriptionId` và `orderId` ở các dòng tương ứng để mở hồ sơ theo mục 5. Với một thuê bao chuyển cùng luồng nhiều lần, chọn lần mới nhất theo `effective_at`, rồi `id` trong khoảng lọc để hiển thị ngày chuyển.

### Cách đếm trên biểu đồ churn

- **Theo chu kỳ.** Dùng nhóm thuê bao hoạt động đầu tháng theo chu kỳ tại đầu tháng. `eligibleCount` là số thuê bao thuộc nhóm đầu kỳ. Trả thêm `month` để tách các tháng trong khoảng chọn. Đếm số thuê bao hủy có hiệu lực trong tháng đến ngày báo cáo. `pendingCount` bằng 0 vì cách tính này không dùng cửa sổ sau kỳ đã trả.
- **Theo kỳ đã trả.** Mỗi thuê bao có tối đa một quan sát cho mỗi số kỳ đã trả trong nhóm được chọn. Chọn kỳ đã trả thứ n có `applied_at` trong khoảng báo cáo. Lấy `eligibleCount` từ quan sát đủ cửa sổ và `pendingCount` từ quan sát còn chờ, theo view bên dưới. Đếm hủy trên tập đủ điều kiện. Tính `churnRate = (voluntaryCount + involuntaryCount) / eligibleCount` cho cả hai cách nhóm khi mẫu số dương.
- **Tạm dừng.** `pausedCount` đếm `COUNT(DISTINCT subscription_id)` có trạng thái `PAUSED` ở cuối ngày `asOf` (UTC+7) trong nhóm gốc trước khi lọc đủ cửa sổ. Dùng snapshot cùng ngày, giới hạn ở ngày gần nhất đã có dữ liệu trong kỳ báo cáo. Một thuê bao có thể vừa tạm dừng vừa chờ đánh giá. Hai số này hiển thị riêng trên biểu đồ, không cộng vào số hủy hoặc cộng lại để tính mẫu số.

Ví dụ nhóm sau hộp đầu có 11 thuê bao. Trong 10 ca đủ cửa sổ có 1 ca khách chủ động hủy và 1 ca tự hủy. Ca còn lại tạm dừng và chưa có D0.

```json
{
  "paidPeriodNo": 1,
  "asOf": "2026-06-30",
  "eligibleCount": 10,
  "voluntaryCount": 1,
  "involuntaryCount": 1,
  "churnRate": 0.2,
  "pendingCount": 1,
  "pausedCount": 1
}
```

### View và quyền truy cập

| View PostgreSQL | Cách tính |
|---|---|
| `reporting.v_subscription_daily` | Một dòng theo ngày và thuê bao đã kích hoạt tại thời điểm chốt ngày UTC+7. Dùng trạng thái và phiên bản gói từ `subscription_event` có hiệu lực trước mốc chốt. Giữ cả các dòng `PAUSED` để tính `pausedCount`. MRR tổng hợp từ thuê bao `ACTIVE` theo giá định kỳ và hệ số chu kỳ trong đặc tả. Loại `PENDING_ACTIVATION` và `ABANDONED` khỏi thuê bao, MRR, CAC và churn. Tiền đến muộn chờ đối soát chưa ghi nhận vào các chỉ số này. |
| `reporting.v_period_churn_observation` | Một dòng cho mỗi kỳ đã trả, xếp theo `period_payment.applied_at` rồi `period_id` trong từng thuê bao. Khi chốt số liệu ở `asOf`, chỉ dùng các sự kiện đã phát sinh đến hết ngày đó. Lấy D0 thực tế của lần thu kế tiếp và mở cửa sổ D0 + 12 ngày. Nếu đối soát hoặc hạn quá hạn kết thúc muộn, dùng mốc muộn hơn. Nếu khách chủ động hủy trước D0 thì dựa trên mốc chốt kế tiếp đã lưu cộng 12 ngày. Ca chưa đủ cửa sổ hoặc đang xác minh vào nhóm `PENDING`, tạm loại khỏi mẫu số. Lưu trong kết quả truy vấn ngày đủ điều kiện và lý do rời để kiểm tra. |
| `reporting.v_campaign_cohort` | Tổng hợp chi phí và khách mới theo chiến dịch, tháng thu hút. Doanh thu tiền hàng gồm các kỳ đã áp dụng thanh toán, trừ khoản hoàn thành công thuộc các giao dịch đó. LTV quan sát theo cửa sổ 90 ngày của khách, tách phí giao. |
| `reporting.v_plan_transitions` | Dòng sự kiện chuyển gói đã có hiệu lực gồm `subscription_id`, hai mã phiên bản gói, thời điểm chuyển, chu kỳ và nguồn chiến dịch. Sankey, MRR lọc chéo và drill-down dùng chung cách chọn phân đoạn từ view này. |
| `reporting.v_traffic_funnel`, `reporting.v_sku_demand` | View phễu đếm theo phiên và loại bước. View nhu cầu SKU tổng hợp lượng xuất kho theo ngày và lấy tồn khả dụng theo SKU. |
| `reporting.v_dashboard_subscriptions`, `reporting.v_dashboard_orders` | View chi tiết giới hạn cột theo các API drill-down. Ghép đơn với kỳ đã thanh toán và mã thuê bao. Địa chỉ, điện thoại và chi tiết phiên đăng nhập chỉ truy cập qua API nghiệp vụ có kiểm quyền riêng. |
| `reporting.v_security_alerts` | Tổng hợp đăng nhập thất bại và biến động hủy/tạm dừng theo ngưỡng của đặc tả. Bổ sung đếm IPN bị từ chối theo mã lý do và thời gian, phục vụ kiểm tra vận hành. |

- **Quyền truy cập.** Chọn tắt **Data API** cho project D.1 vì mọi truy cập từ trình duyệt đi qua Spring Boot. Tách bảng nghiệp vụ vào `app_data`, view báo cáo vào `reporting`. Flyway dùng tài khoản migration riêng. Tài khoản ứng dụng thực thi nghiệp vụ và chỉ có quyền thêm dòng vào bảng audit. Một datasource đọc riêng dùng role `d1_report`, chỉ được `USAGE` trên `reporting` và `SELECT` các view cần thiết. Nếu về sau có bảng được mở qua Data API, cấp quyền tường minh và bật RLS với chính sách theo đối tượng dùng. [Bảo vệ Data API Supabase](https://supabase.com/docs/guides/api/securing-your-api)
- **Kết nối.** Trên Render dùng **Session Pooler, cổng 5432**, với JDBC TLS `sslmode=verify-full` và CA của Supabase. Session Pooler phù hợp với backend kết nối qua IPv4 và hỗ trợ prepared statements. Transaction Pooler dùng cho kết nối ngắn và có giới hạn về prepared statements cùng trạng thái phiên. JPA, Spring Session và Quartz dùng kết nối phía máy chủ. [Chế độ kết nối Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres)
- **Demo.** Supabase Free có thể tạm dừng project sau một tuần không hoạt động. Trước bảo vệ, kiểm tra project trong Dashboard, bật lại nếu đang tạm dừng và thử cả kết nối ghi nghiệp vụ lẫn kết nối đọc Dashboard. [Gói Supabase](https://supabase.com/pricing)

## 7. Ca xác nhận thiết kế

| Ca | Kết quả mong đợi |
|---|---|
| Hai checkout cạnh tranh lượng tồn cuối hoặc cùng ưu đãi | Giữ hàng và xác nhận quyền giảm giá trong transaction. Chỉ phiên đủ điều kiện được cấp phát. |
| Hết hạn checkout rồi mở phiên thay thế | Job trả kho và claim, kỳ cũ `CLOSED`, thuê bao cũ `ABANDONED`. Checkout mới có kỳ đầu và thuê bao riêng, cùng `checkout_intent_id`. Khách vẫn tra được mã giao dịch cũ và Dashboard không đếm thuê bao bỏ dở. |
| Trình duyệt quay về trước IPN | Hiển thị đang xác minh. Sau IPN hợp lệ, cùng API trả `PAID` và mã đơn. |
| IPN hợp lệ gửi hai lần | Một `period_payment`, một đơn, một chứng từ và một sự kiện mua hộp đầu. |
| Hai IPN giống nhau đến đồng thời | Gửi song song vào cùng kỳ. Một tiến trình ghi kết quả và trả `00`, tiến trình còn lại trả `02` sau khi đọc kết quả đã lưu. Mỗi đơn, chứng từ và outbox tương ứng xuất hiện đúng một lần. |
| Xác nhận đến sau khi phiên hết hạn và kho đã trả hàng | Lưu kết quả thu, chuyển đối soát. Đơn giao chỉ hình thành sau khi quản trị viên chấp nhận phương án giao mới. |
| Khách bấm thử lại khi có khoản `SUCCEEDED` chờ đối soát | API trả `409 PAYMENT_REVIEW_PENDING` khi kỳ `NEEDS_REVIEW`. Quartz cũng bỏ qua lần thu mới. Số `payment_attempt` giữ nguyên và khoản đang chờ chỉ được áp dụng hoặc hoàn theo quyết định đã ghi. |
| IPN bị từ chối hoặc admin xử lý tiền đến muộn | IPN sai chữ ký, sai mã hoặc lệch tiền giữ nguyên trạng thái tài chính và ghi đúng lý do trong audit. Quyết định giao bù hoặc hoàn tiền ghi người thao tác, đối tượng và trạng thái trước/sau. |
| Kỳ trước đang quá hạn tại mốc mới | Ghi kỳ mới `SKIPPED`, giữ mã kỳ cũ cho lần xử lý khoản quá hạn. |
| Quartz khởi động lại giữa lần thất bại và lần thử lại | Đọc lại thời điểm xử lý đã lưu. Lấy đúng lần thử đang chờ và vẫn chỉ sinh một đơn khi thành công. |
| Chốt hộp giao tháng ngày 31 | Xử lý ngày cuối tháng Hai và quay lại ngày 31 tháng Ba. Ngày giao thực tế lưu trên đơn. |
| Kiểm quyền Dashboard và đồng ý nhận email | Role báo cáo đọc được view, thao tác ghi thất bại. Khách rút đồng ý rồi chạy lại job email thì thư kể chuyện nông trại không được gửi. Email giao dịch vẫn đi theo sự kiện nghiệp vụ. |
| Đăng ký, đăng nhập và đăng xuất | Hai lần đăng ký cùng email chỉ tạo một tài khoản khách. Đăng nhập đúng đổi mã phiên. Đăng nhập sai ghi `auth_event`. Sau đăng xuất, `me` trả `401` và frontend lấy CSRF token mới trước thao tác ghi. |
| Quên và đặt lại mật khẩu | Email đã đăng ký và chưa đăng ký nhận cùng phản hồi `202`. Token hợp lệ chỉ dùng được một lần trong 30 phút. Sau khi đặt lại, mật khẩu cũ và các phiên trước đều bị từ chối. |
| Danh mục và SEO theo slug | Lọc cà phê theo mức rang và trà theo dòng trà, kiểm đội hình 60 SKU bằng dữ liệu seed. SKU ẩn trả `404`. Trang gói đang bán có `Product` và `Offer` khớp giá hiển thị, breadcrumb khớp đường dẫn trên trang. |
| Lọc chéo và drill-down Sankey | Một luồng có ba lượt chuyển từ hai thuê bao. Biểu đồ trả `changeCount=3`, `subscriptionCount=2`. MRR áp đúng tập hai thuê bao, danh sách chi tiết có hai thuê bao và các đơn đã thanh toán chỉ thuộc nhóm đó trong khoảng ngày đã chọn. |
| Giá hộp đầu theo tài khoản | Cùng giỏ 240.000 + 45.000 + 20.000 đ, khách đủ điều kiện trả 185.000 đ và `APPLIED`, khách đã dùng trả 305.000 đ và `ALREADY_USED`. Phiên đọc lại giữ nguyên giá. Nếu ưu đãi đang được giữ ở phiên khác thì trả `409 PROMOTION_RESERVED`. |
| Đăng ký và quyền tiếp thị | Bỏ chọn tạo `false`, chọn hợp lệ tạo `true` với nguồn `REGISTER`. Đăng ký lại email có sẵn trả cùng phản hồi nhưng không đổi lựa chọn của chủ tài khoản. Đổi lựa chọn sau đăng nhập không đổi quyền gia hạn. |
| Hủy nhận thư từ email | Mở trang và xem trước giữ nguyên lựa chọn. Xác nhận khi chưa đăng nhập tạo một sự kiện tắt. Gửi lại trả `ALREADY_UNSUBSCRIBED`. Token bị sửa, quá hạn hoặc thuộc lần đồng ý trước khi bật lại trả `422`. Thư giao dịch vẫn gửi. |
| Sửa sổ địa chỉ | Người khác đọc hoặc sửa trả `404`. Hai yêu cầu cùng sửa bản cũ chỉ tạo một bản mới, yêu cầu còn lại nhận `409`. Sau khi chọn địa chỉ mới cho thuê bao, chỉ kỳ chưa chốt đổi địa chỉ. Lỗi định vị giữ nguyên bản cũ. |
| Đổi mật khẩu | Sai mật khẩu hiện tại trả `422`, không thu hồi phiên. Đổi đúng trả `204`, các phiên và liên kết đặt lại cũ đều hết hiệu lực. Đăng nhập lại bằng mật khẩu mới thành công. |
| Mở hồ sơ quản trị từ Sankey | Chọn một trong hai thuê bao, mở kỳ có hai lần thu và chỉ một đơn. Kỳ `SKIPPED` có lý do và `orderId = null`. Trở lại giữ phân đoạn và số trang. Chỉ có quyền báo cáo thì mở hồ sơ trả `403`. |
| Hàng chờ và truy vấn lặp | Khoản chưa rõ cho tra cứu, khóa quyết định. Hai yêu cầu đang tranh chấp chỉ tạo một truy vấn đang mở. Nếu IPN đến trước khi truy vấn xong, không tạo thêm đơn. Hồ sơ đã đóng biến mất khỏi danh sách `OPEN`. |
| Hai quản trị viên cùng quyết định | Một người chấp nhận giao bù, người còn lại yêu cầu hoàn với bản cũ. Chỉ một quyết định được ghi. Thao tác sau nhận `409 REVIEW_CHANGED` và tải lại hồ sơ. Nếu thiếu tồn, khóa giao bù dù nút từng được bật. |
| Hoàn khoản thu thừa | Trả `202` và `REFUND_PENDING`. Khi nhà cung cấp xác nhận, chuyển `REFUNDED`. Kỳ đã thu đúng vẫn `PAID`, còn một đơn và chứng từ hợp lệ. |
| Banner quá hạn theo giờ phát sinh | Quá hạn lúc 14:35 ngày 10/06/2026 (UTC+7) cho hạn 14:35 ngày 17/06/2026. Thử lại thất bại giữ nguyên hạn. Đang xác minh thì hoãn tự hủy. |
| Tạm dừng và churn sau kỳ 1 | 11 thuê bao, 10 đủ cửa sổ, 2 hủy và 1 tạm dừng đang chờ. Kết quả `churnRate = 0.2`, `pendingCount = 1`, `pausedCount = 1`. Đếm theo thuê bao duy nhất, kể cả khi có nhiều sự kiện. |
