# D.1 — Design System & Bộ thành phần dùng chung (T2.1 – T2.5 — Trang Figma `Thành phần`)

Tài liệu này hoàn thiện toàn bộ **Giai đoạn 2 (`T2.1` → `T2.5`)** trong [D1 - Ke hoach va Tien do Thiet ke UI.md](./D1%20-%20Ke%20hoach%20va%20Tien%20do%20Thiet%20ke%20UI.md), dùng làm chuẩn chung để dựng trang **`Thành phần`** trên Figma và cấu hình **Tailwind CSS / Next.js**.

---

## T2.1 — Color Styles & Typography

### 1. Bảng màu thương hiệu & Bề mặt (Brand & Surface)
Định hướng thẩm mỹ: **Ấm áp, thủ công (Cà phê rang xay & Trà)** cho Storefront; **Sạch, rõ dữ liệu** cho Admin Dashboard. Tất cả cặp chữ/nền đều đạt tương phản **WCAG AA `≥ 4,5:1`**.

| Token | Vai trò | Mã HEX | Tương phản chuẩn |
|---|---|---|---|
| `brand/primary` | Nút chính, CTA, điểm nhấn cà phê rang | `#6F3B24` | `9,02:1` trên `#FFFFFF` |
| `brand/primary-hover` | Trạng thái hover nút chính | `#552B19` | `11,4:1` trên `#FFFFFF` |
| `brand/primary-soft` | Nền badge/tag nhẹ của gói | `#F5EBE4` | Chữ `#552B19` (`9,8:1`) |
| `brand/tea` | Điểm nhấn dòng sản phẩm Trà | `#2B5B44` | `7,9:1` trên `#FFFFFF` |
| `brand/tea-soft` | Nền tag Trà | `#E7F3EC` | Chữ `#1E4331` (`10,1:1`) |
| `surface/store-bg` | Nền trang cửa hàng (Storefront) | `#FAF7F2` | Chữ chính `#1F1B18` (`15,8:1`) |
| `surface/admin-bg` | Nền trang Quản trị (Admin) | `#F4F5F7` | Chữ chính `#111827` (`16,3:1`) |
| `surface/card` | Nền thẻ, bảng, modal | `#FFFFFF` | Viền `#E5E0D8` (Store) / `#E5E7EB` (Admin) |
| `text/primary` | Tiêu đề, nội dung chính | `#1F1B18` | `16,9:1` trên `#FFFFFF` |
| `text/secondary` | Mô tả phụ, nhãn trường | `#57504B` | `7,6:1` trên `#FFFFFF` |
| `text/muted` | Chú thích nhỏ, placeholder | `#6E6660` | `5,63:1` trên `#FFFFFF` |

### 2. Bảng màu ngữ nghĩa (Semantic Status Colors)
| Token | Nền (Soft) | Chữ / Icon (Strong) | Viền (Border) | Tương phản chữ/nền |
|---|---|---|---|---|
| `status/success` | `#ECFDF3` | `#065F46` | `#A7F3D0` | `7,4:1` |
| `status/warning` | `#FFFBEB` | `#92400E` | `#FDE68A` | `6,8:1` |
| `status/danger` | `#FEF2F2` | `#991B1B` | `#FECACA` | `7,9:1` |
| `status/info` | `#EFF6FF` | `#1E40AF` | `#BFDBFE` | `8,2:1` |
| `status/neutral` | `#F3F4F6` | `#374151` | `#D1D5DB` | `9,3:1` |

### 3. Bảng màu biểu đồ Apache ECharts (Admin Dashboard)
- **MRR / Doanh thu:** `#6F3B24` (Primary) & `#C07A52` (So sánh).
- **Sankey chuyển gói:** Gói Cà phê `#6F3B24`, Gói Trà `#2B5B44`, Gói Mix `#B45309`, luồng chuyển dùng opacity `0.35` (active `0.75`).
- **Churn:** Hủy tự nguyện `#D97706`, Tự hủy do quá hạn `#DC2626`, Chờ đánh giá `#6B7280`, Đang tạm dừng `#2563EB`.

### 4. Typography (Hỗ trợ đầy đủ dấu tiếng Việt)
- **Font chính:** `Be Vietnam Pro` (hoặc `Plus Jakarta Sans`), fallback `system-ui, sans-serif`.
- **Quy tắc số liệu:** Bật `font-variant-numeric: tabular-nums` cho toàn bộ **giá tiền (`185.000 đ`)**, **đồng hồ (`14:32`)**, **ngày giờ (`14:35 17/06/2026`)** và **bảng số liệu Dashboard** để căn thẳng cột.

| Style | Cỡ chữ (Desktop / Mobile) | Weight | Line-height | Ứng dụng |
|---|---|---|---|---|
| `Display / H1` | `36px` / `28px` | `700` | `1.2` | Hero trang đích |
| `Heading / H2` | `24px` / `20px` | `700` | `1.3` | Tiêu đề trang, mục lớn |
| `Heading / H3` | `18px` / `16px` | `600` | `1.35` | Tiêu đề thẻ, modal, biểu đồ |
| `Body / Default` | `15px` / `15px` | `400` | `1.5` | Nội dung mô tả, bảng |
| `Body / Medium` | `15px` / `15px` | `500` | `1.5` | Nhãn form, nút bấm |
| `Caption` | `13px` / `13px` | `400` | `1.4` | Mốc chốt 09:00, ghi chú, badge |

---

## T2.2 — Spacing, Radius, Shadow & Layout Grid

- **Spacing Scale (bội số 4px):** `4 · 8 · 12 · 16 · 20 · 24 · 32 · 48 · 64 px`.
- **Border Radius:** `sm: 6px` (badge/input) · `md: 10px` (button/alert) · `lg: 14px` (card/modal) · `full: 9999px` (chip/pill).
- **Elevation:** `shadow-sm` (card mặc định), `shadow-md` (dropdown/popover), `shadow-lg` (modal/drawer).
- **Layout Grid:**
  - **Mobile (`390px`):** 4 cột, lề trái/phải `16px`, khoảng cách cột (gutter) `12px`.
  - **Desktop Storefront (`1440px`):** 12 cột, container tối đa `1280px` căn giữa, gutter `24px`.
  - **Desktop Admin (`1440px`):** Sidebar cố định `240px` + vùng nội dung chính fluid (`padding: 24px`, grid 12 cột, gutter `20px`).

---

## T2.3 — Core UI Components (Auto Layout & Ma trận biến thể)

Mọi component dùng Auto Layout trên Figma, đặt vùng bấm tối thiểu **`44 × 44 px`** trên Mobile (`390px`) và `40px` trên Desktop.

| Component | Kiểu (Variants) | Trạng thái bắt buộc | Ghi chú nghiệp vụ D.1 |
|---|---|---|---|
| **Button** | `Primary`, `Secondary`, `Ghost`, `Destructive` | `Default`, `Hover`, `Focus`, `Loading`, `Disabled` | Luôn có trạng thái `Loading` chống bấm đúp khi gọi API có `Idempotency-Key`. |
| **Input / Textarea / Select** | `Text`, `Password`, `Search`, `Date`, `Select` | `Default`, `Focus`, `Error`, `Disabled`, `ReadOnly` | Hiện lỗi inline ngay dưới ô nhập (vd lỗi `422`, ngoài vùng 10 km). |
| **Checkbox / Radio / Switch** | `Unchecked`, `Checked` | `Default`, `Focus`, `Disabled`, `Error` | Checkbox nhận thư nông trại mặc định `Unchecked`; tách riêng checkbox đồng ý gia hạn. |
| **Card** | `Product/SKU`, `Plan`, `Period`, `KPI` | `Default`, `Hover`, `Selected`, `Empty` | Thẻ gói đặt giá hộp đầu cạnh giá định kỳ. |
| **Table & Pagination** | `Standard`, `Selectable Row` | `Loading (Skeleton)`, `Empty`, `Error` | Hỗ trợ phân trang `page`, `size`, `total` và cuộn ngang trên màn hẹp. |
| **Filter Chip** | `Active Filter`, `Clear All` | `Default`, `Hover`, `Focus` | Dùng trên Dashboard (Sankey/Ngày/Gói/Chu kỳ/Kênh), có nút `(×)` bỏ từng mục. |
| **Modal / Confirmation Dialog** | `Standard`, `Destructive (Hủy/Hoàn tiền)` | `Open`, `Submitting`, `Action Blocked` | Dùng cho 6 thao tác thuê bao & xác nhận đối soát (có ô lý do bắt buộc + ngày hiệu lực). |
| **Alert Banner** | `Info`, `Warning`, `Danger`, `Success` | `Dismissible`, `Persistent + CTA` | Dùng cho Banner quá hạn `PAST_DUE` (2 nút CTA), 8 nhánh lỗi Checkout & thông báo giỏ tạm. |
| **Countdown Timer** | `Active (>3p)`, `Urgent (<=3p)`, `Expired` | Đếm ngược `MM:SS` từ `expiresAt` | Chỉ hiển thị sau khi `POST /checkouts` thành công `201`. |

---

## T2.4 — Bộ Status Badge tiếng Việt chuẩn hóa (Đủ 4 nhóm)

Quy tắc đặt tên biến thể Figma: `StatusBadge / <Nhóm> / <MÃ_TRẠNG_THÁI>`. Luôn hiển thị **Icon (Lucide) + Nhãn tiếng Việt**.

### Nhóm 1 — Trạng thái Thuê bao (`Subscription`)
| Mã API / Điều kiện | Nhãn tiếng Việt | Icon gợi ý | Tông màu |
|---|---|---|---|
| `PENDING_ACTIVATION` | Chờ kích hoạt | `Clock` | `status/info` |
| `ABANDONED` | Đã đóng phiên | `XCircle` | `status/neutral` |
| `ACTIVE` | Đang hoạt động | `CheckCircle2` | `status/success` |
| `PAUSED` | Tạm dừng | `PauseCircle` | `status/warning` |
| `PAST_DUE` | Quá hạn | `AlertTriangle` | `status/danger` |
| `CANCEL_REQUESTED` *(suy ra)* | Đã yêu cầu hủy | `Hourglass` | `status/warning` |
| `CANCELLED` | Đã hủy | `Ban` | `status/neutral` |

### Nhóm 2 — Trạng thái Kỳ thuê bao (`SubscriptionPeriod`)
| Mã API | Nhãn tiếng Việt | Icon gợi ý | Tông màu |
|---|---|---|---|
| `SCHEDULED` | Đã lên lịch | `Calendar` | `status/neutral` |
| `WAITING_STOCK` | Chờ hàng | `PackageSearch` | `status/warning` |
| `AWAITING_PAYMENT` | Chờ thanh toán | `CreditCard` | `status/info` |
| `PAYMENT_FAILED` | Thanh toán thất bại | `AlertCircle` | `status/danger` |
| `PAST_DUE` | Quá hạn | `AlertTriangle` | `status/danger` |
| `VERIFYING` | Đang xác minh | `Loader2` | `status/info` |
| `NEEDS_REVIEW` | Cần đối soát | `ShieldAlert` | `status/warning` |
| `SKIPPED` | Đã bỏ qua kỳ này | `SkipForward` | `status/neutral` |
| `PAID` | Đã thanh toán | `CheckCircle` | `status/success` |
| `CLOSED` | Đã đóng kỳ | `Archive` | `status/neutral` |

> **Quy tắc nút thử lại trên kỳ `PAST_DUE`:** Chỉ bật nút *"Thử lại thanh toán"* khi `retryAllowed = true`; khi `retryAllowed = false`, khóa nút và giải thích theo `retryBlockedReason` (`PAYMENT_VERIFYING`, `PAYMENT_REVIEW_PENDING`, `PERIOD_ALREADY_PAID`, `RETRY_WINDOW_CLOSED`, `CANCEL_REQUESTED`). Riêng khi đang xác minh (`VERIFYING`), giữ nguyên hạn gốc `pastDueUntil` và hiển thị giải thích việc hoãn tự hủy.

### Nhóm 3 — Trạng thái Đơn giao (`DeliveryOrder`)
| Mã API | Nhãn tiếng Việt | Icon gợi ý | Tông màu |
|---|---|---|---|
| `PREPARING` | Chờ chuẩn bị | `ClipboardList` | `status/neutral` |
| `PACKING` | Đang đóng gói | `Package` | `status/info` |
| `SHIPPING` | Đang giao | `Truck` | `status/info` |
| `DELIVERED` | Đã giao | `PackageCheck` | `status/success` |
| `DELIVERY_FAILED` | Giao thất bại | `PackageX` | `status/danger` |

### Nhóm 4 — Đối soát & Hoàn tiền (`Reconciliation & Refund`)
| Mã API | Nhãn tiếng Việt | Icon gợi ý | Tông màu |
|---|---|---|---|
| `ACCEPT_WITH_NEW_STOCK` | Giữ hàng và xác nhận giao bù | `CheckSquare` | `status/success` |
| `REFUND_FULL` | Hoàn toàn bộ tiền | `RotateCcw` | `status/danger` |
| `REFUND_PENDING` | Đang chờ hoàn tiền | `Clock` | `status/warning` |
| `REFUNDED` | Đã hoàn tiền | `CheckCircle2` | `status/neutral` |

---

## T2.5 — Bộ thành phần Điều hướng (Header, Sidebar, Breadcrumb & Footer)

1. **Header Storefront (`1440px` & `390px`):**
   - *Desktop:* `[Logo]` | Nav (`Các gói`, `Cà phê & Trà`, `Trắc nghiệm khẩu vị`) | Right (`[Giỏ tạm (badge số lượng)]`, `[Đăng nhập]` hoặc `[Avatar + Menu: Thuê bao của tôi, Sổ địa chỉ, Cài đặt, Đăng xuất]`).
   - *Mobile (`390px`):* `[Logo]` | `[Giỏ tạm]` + `[Nút Menu Drawer]` (chạm ≥ `44 × 44 px`).
2. **Breadcrumb:** Dùng ở Danh mục, `/san-pham/{slug}`, `/goi/{slug}` và chuỗi Drill-down Admin; cấu trúc khớp 1:1 với JSON-LD `BreadcrumbList`.
3. **Footer Storefront:** Cột thương hiệu, Cột liên kết nhanh (Các gói, Trắc nghiệm, **Tra cứu QR chứng từ**), Cột hỗ trợ (Chính sách giao vùng A/B, mốc chốt 09:00).
4. **Admin Sidebar (`240px` Desktop / Drawer trên `< 1024px`):**
   - Nhóm Phân tích: `Dashboard`.
   - Nhóm Vận hành: `Thuê bao`, `Đơn giao`, `Đối soát thanh toán` (kèm badge số hồ sơ `OPEN`), `Tồn kho SKU`, `Chi phí chiến dịch`, `Cảnh báo & Nhật ký`.
   - Nhóm Hệ thống (chỉ hiện khi có quyền): `Phân quyền người dùng`.
   - Đường kẻ tách biệt + mục **`Mô phỏng Demo`** (chỉ bật khi `profile=demo`, tách hẳn khỏi menu vận hành).

---

## Phụ lục — Token CSS sẵn dùng cho Tailwind / Next.js (`globals.css`)

```css
:root {
  --brand-primary: #6F3B24;
  --brand-primary-hover: #552B19;
  --brand-primary-soft: #F5EBE4;
  --brand-tea: #2B5B44;
  --brand-tea-soft: #E7F3EC;

  --surface-store-bg: #FAF7F2;
  --surface-admin-bg: #F4F5F7;
  --surface-card: #FFFFFF;

  --text-primary: #1F1B18;
  --text-secondary: #57504B;
  --text-muted: #6E6660;

  --status-success-bg: #ECFDF3;
  --status-success-fg: #065F46;
  --status-warning-bg: #FFFBEB;
  --status-warning-fg: #92400E;
  --status-danger-bg: #FEF2F2;
  --status-danger-fg: #991B1B;
  --status-info-bg: #EFF6FF;
  --status-info-fg: #1E40AF;
  --status-neutral-bg: #F3F4F6;
  --status-neutral-fg: #374151;
}
```
