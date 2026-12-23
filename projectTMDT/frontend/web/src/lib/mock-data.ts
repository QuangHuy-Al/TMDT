import type {
  CatalogSku,
  CustomerAddress,
  DeliveryOrder,
  PlanVersion,
  ReconciliationCase,
  SubscriptionRecord,
} from "@/types/d1";

// =========================================================
// 1. 3 GÓI THUÊ BAO CHUẨN (Đồng bộ 240.000 đ / 220.000 đ / 260.000 đ)
// =========================================================
export const PLANS: PlanVersion[] = [
  {
    planVersionId: "pv-coffee-biweekly",
    planId: "plan-coffee",
    slug: "hop-ca-phe-dac-san",
    name: "Hộp Cà Phê Đặc Sản",
    category: "COFFEE",
    summary:
      "2 gói 250g cà phê rang xay đặc sản Cầu Đất & Đắk Lắk rang mới mỗi tuần, tùy chỉnh mức rang và cỡ xay theo cách pha.",
    cycle: "BIWEEKLY",
    recurringPriceVnd: 240000,
    firstBoxPriceVnd: 120000,
    flavorTags: ["Cam chanh · Mật ong", "Sô-cô-la đen", "Hậu ngọt cân bằng"],
    components: [
      { skuCode: "CF-01", skuName: "Arabica Cầu Đất Washed", weightGrams: 250, qty: 1 },
      { skuCode: "CF-08", skuName: "Robusta Đắk Lắk Honey", weightGrams: 250, qty: 1 },
    ],
  },
  {
    planVersionId: "pv-tea-biweekly",
    planId: "plan-tea",
    slug: "hop-tra-thu-cong",
    name: "Hộp Trà Thủ Công",
    category: "TEA",
    summary:
      "Tuyển chọn 2 dòng trà nguyên lá từ Bảo Lộc & Hà Giang, hương thanh dịu, ngọt hậu tự nhiên.",
    cycle: "BIWEEKLY",
    recurringPriceVnd: 220000,
    firstBoxPriceVnd: 110000,
    flavorTags: ["Hoa lài", "Ô long thanh mát", "Ngọt hậu tự nhiên"],
    components: [
      { skuCode: "TE-01", skuName: "Ô Long Tứ Quý Bảo Lộc", weightGrams: 150, qty: 1 },
      { skuCode: "TE-04", skuName: "Trà Shan Tuyết Cổ Thụ", weightGrams: 150, qty: 1 },
    ],
  },
  {
    planVersionId: "pv-mix-monthly",
    planId: "plan-mix",
    slug: "hop-mix-ca-phe-tra",
    name: "Hộp Mix Cà Phê & Trà",
    category: "MIX",
    summary:
      "Kết hợp 1 gói cà phê đặc sản 250g cho buổi sáng tỉnh táo và 1 gói trà thủ công 150g cho buổi chiều thư giãn.",
    cycle: "MONTHLY",
    recurringPriceVnd: 260000,
    firstBoxPriceVnd: 130000,
    flavorTags: ["Caramel · Hạnh nhân", "Trà hoa thanh mát", "Cân bằng sáng & chiều"],
    components: [
      { skuCode: "CF-01", skuName: "Arabica Cầu Đất Washed", weightGrams: 250, qty: 1 },
      { skuCode: "TE-01", skuName: "Ô Long Tứ Quý Bảo Lộc", weightGrams: 150, qty: 1 },
    ],
  },
];

// =========================================================
// 2. ĐỦ 60 SKU CHUẨN CƠ CẤU: 30 CÀ PHÊ · 18 TRÀ · 12 PHỤ KIỆN
// =========================================================
const coffeeRegions = ["Cầu Đất (Lâm Đồng)", "Đắk Lắk", "Khe Sanh (Quảng Trị)", "Sơn La", "Gia Lai", "Di Linh"];
const coffeeRoasts: ("Nhẹ" | "Vừa" | "Đậm")[] = ["Nhẹ", "Vừa", "Đậm"];
const coffeeFlavors = [
  ["Cam chanh", "Mật ong"],
  ["Sô-cô-la đen", "Hạnh nhân"],
  ["Caramel", "Hạt phỉ"],
  ["Việt quất", "Hoa trắng"],
  ["Đường nâu", "Ca cao"],
];

const teaRegions = ["Bảo Lộc", "Hà Giang", "Thái Nguyên", "Mộc Châu", "Tà Xùa", "Suối Giàng"];
const teaStyles = ["Ô Long", "Shan Tuyết", "Trà Xanh", "Hồng Trà", "Trà Hoa Lài", "Trà Sen"];

const accessoryList: [string, string, number][] = [
  ["Phin nhôm truyền thống", "Phin pha cà phê chuẩn vị Việt, giữ nhiệt đều.", 45000],
  ["Giấy lọc V60 (100 tờ)", "Giấy lọc không tẩy trắng cho bình Pour-over V60.", 65000],
  ["Phễu lọc V60 gốm sứ", "Phễu gốm giữ nhiệt ổn định khi chiết xuất.", 185000],
  ["Muỗng định lượng cà phê 10g", "Muỗng inox 304 đo chính xác khẩu phần pha.", 35000],
  ["Ấm pha trà thủy tinh 450ml", "Lưới lọc inox tháo rời, chịu nhiệt cao.", 160000],
  ["Hũ đựng cà phê van 1 chiều", "Giữ trọn hương cà phê rang mới suốt 4 tuần.", 145000],
  ["Ly sứ thưởng trà thủ công", "Men gốm mộc dung tích 180ml.", 75000],
  ["Lọc trà inox lưới mịn", "Phù hợp pha trà lá nguyên chất ngay tại ly.", 40000],
  ["Cân tiểu ly pha chế mini", "Độ chính xác 0.1g kèm đồng hồ bấm giờ.", 220000],
  ["Nhiệt kế pha trà & pour-over", "Đo chuẩn nhiệt độ nước 80–95°C.", 95000],
  ["Khay lót gỗ tre tự nhiên", "Đế lót ly và phin pha chống nóng.", 55000],
  ["Túi vải canvas Roast & Leaf", "Túi vải đựng hộp quà và dụng cụ pha.", 60000],
];

export const CATALOG_SKUS: CatalogSku[] = [
  // 30 Cà phê
  ...Array.from({ length: 30 }, (_, i) => {
    const idx = i + 1;
    const code = `CF-${String(idx).padStart(2, "0")}`;
    const region = coffeeRegions[i % coffeeRegions.length];
    const roast = coffeeRoasts[i % coffeeRoasts.length];
    const flavors = coffeeFlavors[i % coffeeFlavors.length];
    const name =
      idx === 1
        ? "Arabica Cầu Đất Washed"
        : idx === 8
          ? "Robusta Đắk Lắk Honey"
          : `Cà phê ${idx % 2 === 0 ? "Robusta" : "Arabica"} ${region.split(" ")[0]} Lô #${idx}`;
    return {
      skuId: `sku-${code.toLowerCase()}`,
      code,
      slug: `${code.toLowerCase()}-${name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")}`,
      name,
      shortDescription: `Rang ${roast.toLowerCase()} · Vùng trồng ${region} · Hương ${flavors.join(", ")}.`,
      description: `Hạt cà phê tuyển chọn từ ${region}, rang mẻ nhỏ mỗi tuần ở mức ${roast.toLowerCase()} để giữ trọn nốt hương ${flavors.join(" và ")}.`,
      category: "COFFEE" as const,
      originRegion: region,
      roastLevel: roast,
      brewMethods: roast === "Nhẹ" ? ["Pour-over", "Cold Brew"] : roast === "Vừa" ? ["Phin", "Pour-over", "Espresso"] : ["Phin", "Espresso"],
      flavorTags: flavors,
      weightGrams: 250,
      onHandQty: idx === 1 ? 48 : idx === 8 ? 36 : 20 + ((i * 7) % 40),
      reservedQty: idx <= 4 ? 6 : 2,
      waitingPeriods: idx === 12 ? 2 : 0,
      compatiblePlanSlugs: ["hop-ca-phe-dac-san", "hop-mix-ca-phe-tra"],
    };
  }),
  // 18 Trà
  ...Array.from({ length: 18 }, (_, i) => {
    const idx = i + 1;
    const code = `TE-${String(idx).padStart(2, "0")}`;
    const region = teaRegions[i % teaRegions.length];
    const style = teaStyles[i % teaStyles.length];
    const name =
      idx === 1
        ? "Ô Long Tứ Quý Bảo Lộc"
        : idx === 4
          ? "Trà Shan Tuyết Cổ Thụ"
          : `${style} ${region} Tuyển chọn #${idx}`;
    return {
      skuId: `sku-${code.toLowerCase()}`,
      code,
      slug: `${code.toLowerCase()}-${name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")}`,
      name,
      shortDescription: `Dòng ${style} · Thu hái thủ công tại ${region}.`,
      description: `Trà nguyên lá ${style} từ ${region}, sao chế giữ vị thanh ngọt và hương thơm tự nhiên.`,
      category: "TEA" as const,
      originRegion: region,
      teaStyle: style,
      flavorTags: [style, "Ngọt hậu tự nhiên"],
      weightGrams: 150,
      onHandQty: 25 + ((i * 5) % 35),
      reservedQty: i < 3 ? 4 : 1,
      waitingPeriods: 0,
      compatiblePlanSlugs: ["hop-tra-thu-cong", "hop-mix-ca-phe-tra"],
    };
  }),
  // 12 Phụ kiện
  ...accessoryList.map(([name, shortDesc, price], i) => {
    const idx = i + 1;
    const code = `AC-${String(idx).padStart(2, "0")}`;
    return {
      skuId: `sku-${code.toLowerCase()}`,
      code,
      slug: `${code.toLowerCase()}-${name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-")}`,
      name,
      shortDescription: shortDesc,
      description: `${shortDesc} Chỉ bán kèm một lần trong đơn hộp đầu tiên và tự động loại khỏi các kỳ gia hạn.`,
      category: "ACCESSORY" as const,
      originRegion: "Việt Nam",
      flavorTags: ["Phụ kiện mua 1 lần"],
      weightGrams: 150,
      addonPriceVnd: price,
      onHandQty: 30 + ((i * 3) % 25),
      reservedQty: i === 0 ? 5 : 1,
      waitingPeriods: 0,
      compatiblePlanSlugs: [],
    };
  }),
];

// =========================================================
// 3. SỔ ĐỊA CHỈ MẪU (Đồng bộ 100% Phường Bến Nghé · 0909 123 456)
// =========================================================
export const SAMPLE_ADDRESSES: CustomerAddress[] = [
  {
    addressId: "addr-001",
    recipientName: "Nguyễn Văn A",
    phone: "0909 123 456",
    addressLine: "123 Lê Lợi, Phường Bến Nghé, Quận 1, TP.HCM",
    shippingZoneCode: "ZONE_A",
    shippingVnd: 20000,
    serviceable: true,
    distanceKm: 1.4,
  },
  {
    addressId: "addr-002",
    recipientName: "Nguyễn Văn A",
    phone: "0909 123 456",
    addressLine: "450 Võ Văn Kiệt, Quận 5, TP.HCM",
    shippingZoneCode: "ZONE_B",
    shippingVnd: 35000,
    serviceable: true,
    distanceKm: 6.8,
  },
];

// =========================================================
// 4. 4 KỊCH BẢN ĐỒNG BỘ 100% (SUB-001, SUB-003, SUB-004, SUB-005 & SUB-006)
// =========================================================
export const SUBSCRIPTIONS: SubscriptionRecord[] = [
  {
    subscriptionId: "SUB-001",
    customerName: "Nguyễn Văn A",
    phone: "0909 123 456",
    addressLine: "123 Lê Lợi, Phường Bến Nghé, Quận 1, TP.HCM",
    shippingZoneCode: "ZONE_A",
    planName: "Hộp Cà Phê Đặc Sản",
    planSlug: "hop-ca-phe-dac-san",
    cycle: "BIWEEKLY",
    recurringBoxVnd: 240000,
    shippingVnd: 20000,
    preferencesLabel: "Rang vừa · Pha phin",
    status: "ACTIVE",
    nextCutoffAt: "09:00 ngày 10/01/2027 (UTC+7)",
    nextDeliveryOn: "12/01/2027",
    paymentMethodCode: "PM-SIM-001",
    paymentScenario: "RECOVER_ON_RETRY",
    paidPeriodCount: 2,
    periods: [
      {
        periodId: "per-sub001-3",
        sequenceNo: 3,
        kind: "RENEWAL",
        status: "SKIPPED",
        scheduledDeliveryOn: "12/01/2027",
        cutoffAt: "09:00 ngày 10/01/2027 (UTC+7)",
        boxVnd: 0,
        addonsVnd: 0,
        shippingVnd: 0,
        discountVnd: 0,
        totalVnd: 0,
        skipReason: "Hộp trước giao trễ nên kỳ này được bỏ qua. Bạn không bị thu tiền và sẽ không nhận thêm hộp cho kỳ này.",
        attempts: [],
      },
      {
        periodId: "per-sub001-2",
        sequenceNo: 2,
        kind: "RENEWAL",
        status: "PAID",
        scheduledDeliveryOn: "31/12/2026",
        cutoffAt: "09:00 ngày 27/12/2026 (UTC+7)",
        boxVnd: 240000,
        addonsVnd: 0,
        shippingVnd: 20000,
        discountVnd: 0,
        totalVnd: 260000,
        appliedAttemptId: "att-sub001-2-2",
        orderId: "ORD-002",
        documentNo: "CT-2026-0002",
        attempts: [
          {
            attemptId: "att-sub001-2-1",
            attemptNo: 1,
            trigger: "AUTO",
            autoSlot: "D0",
            startedAt: "09:00 ngày 27/12/2026 (UTC+7)",
            expectedAmountVnd: 260000,
            status: "FAILED",
            failureCode: "DECLINED",
          },
          {
            attemptId: "att-sub001-2-2",
            attemptNo: 2,
            trigger: "AUTO",
            autoSlot: "D2",
            startedAt: "09:00 ngày 29/12/2026 (UTC+7)",
            expectedAmountVnd: 260000,
            status: "SUCCEEDED",
          },
        ],
      },
      {
        periodId: "per-sub001-1",
        sequenceNo: 1,
        kind: "INITIAL",
        status: "PAID",
        scheduledDeliveryOn: "15/12/2026",
        cutoffAt: "09:05 ngày 13/12/2026 (UTC+7)",
        boxVnd: 240000,
        addonsVnd: 45000,
        shippingVnd: 20000,
        discountVnd: 120000,
        totalVnd: 185000,
        appliedAttemptId: "att-sub001-1-1",
        orderId: "ORD-001",
        documentNo: "CT-2026-0001",
        attempts: [
          {
            attemptId: "att-sub001-1-1",
            attemptNo: 1,
            trigger: "CHECKOUT",
            startedAt: "09:05 ngày 13/12/2026 (UTC+7)",
            expectedAmountVnd: 185000,
            status: "SUCCEEDED",
          },
        ],
      },
    ],
  },
  {
    subscriptionId: "SUB-003",
    customerName: "Trần Minh Quân",
    phone: "0912 345 678",
    addressLine: "88 Pasteur, Phường Bến Nghé, Quận 1, TP.HCM",
    shippingZoneCode: "ZONE_A",
    planName: "Hộp Cà Phê Đặc Sản",
    planSlug: "hop-ca-phe-dac-san",
    cycle: "BIWEEKLY",
    recurringBoxVnd: 240000,
    shippingVnd: 20000,
    preferencesLabel: "Rang đậm · Pha phin",
    status: "PAST_DUE",
    nextCutoffAt: "Đang tạm dừng chốt kỳ mới do kỳ #2 quá hạn",
    nextDeliveryOn: "Chưa lên lịch",
    paymentMethodCode: "PM-SIM-003",
    paymentScenario: "DECLINE",
    paidPeriodCount: 1,
    periods: [
      {
        periodId: "per-sub003-2",
        sequenceNo: 2,
        kind: "RENEWAL",
        status: "PAST_DUE",
        scheduledDeliveryOn: "07/06/2026",
        cutoffAt: "09:00 ngày 05/06/2026 (UTC+7)",
        boxVnd: 240000,
        addonsVnd: 0,
        shippingVnd: 20000,
        discountVnd: 0,
        totalVnd: 260000,
        pastDueUntil: "14:35 ngày 17/06/2026 (UTC+7)",
        retryAllowed: true,
        retryBlockedReason: null,
        orderId: null,
        attempts: [
          {
            attemptId: "att-sub003-2-1",
            attemptNo: 1,
            trigger: "AUTO",
            autoSlot: "D0",
            startedAt: "14:35 ngày 05/06/2026 (UTC+7)",
            expectedAmountVnd: 260000,
            status: "FAILED",
            failureCode: "DECLINED",
          },
          {
            attemptId: "att-sub003-2-2",
            attemptNo: 2,
            trigger: "AUTO",
            autoSlot: "D2",
            startedAt: "14:35 ngày 07/06/2026 (UTC+7)",
            expectedAmountVnd: 260000,
            status: "FAILED",
            failureCode: "DECLINED",
          },
          {
            attemptId: "att-sub003-2-3",
            attemptNo: 3,
            trigger: "AUTO",
            autoSlot: "D5",
            startedAt: "14:35 ngày 10/06/2026 (UTC+7)",
            expectedAmountVnd: 260000,
            status: "FAILED",
            failureCode: "DECLINED",
          },
        ],
      },
    ],
  },
  {
    subscriptionId: "SUB-005",
    customerName: "Lê Thu Hà",
    phone: "0938 222 111",
    addressLine: "25 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM",
    shippingZoneCode: "ZONE_A",
    planName: "Hộp Mix Cà Phê & Trà",
    planSlug: "hop-mix-ca-phe-tra",
    cycle: "MONTHLY",
    recurringBoxVnd: 260000,
    shippingVnd: 20000,
    preferencesLabel: "Rang vừa · Ô Long Bảo Lộc",
    status: "ACTIVE",
    nextCutoffAt: "09:00 ngày 10/07/2026 (UTC+7)",
    nextDeliveryOn: "12/07/2026",
    paymentMethodCode: "PM-SIM-005",
    paymentScenario: "RECOVER_ON_RETRY",
    paidPeriodCount: 2,
    lastTransitionOn: "12/06/2026",
    periods: [
      {
        periodId: "per-sub005-3",
        sequenceNo: 3,
        kind: "RENEWAL",
        status: "SKIPPED",
        scheduledDeliveryOn: "12/07/2026",
        cutoffAt: "09:00 ngày 10/07/2026 (UTC+7)",
        boxVnd: 0,
        addonsVnd: 0,
        shippingVnd: 0,
        discountVnd: 0,
        totalVnd: 0,
        skipReason: "Thuê bao đang tạm dừng trong mốc chốt kỳ 10/07/2026.",
        attempts: [],
      },
      {
        periodId: "per-sub005-2",
        sequenceNo: 2,
        kind: "RENEWAL",
        status: "PAID",
        scheduledDeliveryOn: "14/06/2026",
        cutoffAt: "09:00 ngày 10/06/2026 (UTC+7)",
        boxVnd: 260000,
        addonsVnd: 0,
        shippingVnd: 20000,
        discountVnd: 0,
        totalVnd: 280000,
        appliedAttemptId: "att-sub005-2-2",
        orderId: "ORD-005",
        documentNo: "CT-2026-0005",
        attempts: [
          {
            attemptId: "att-sub005-2-1",
            attemptNo: 1,
            trigger: "AUTO",
            autoSlot: "D0",
            startedAt: "09:00 ngày 10/06/2026 (UTC+7)",
            expectedAmountVnd: 280000,
            status: "FAILED",
            failureCode: "DECLINED",
          },
          {
            attemptId: "att-sub005-2-2",
            attemptNo: 2,
            trigger: "AUTO",
            autoSlot: "D2",
            startedAt: "09:00 ngày 12/06/2026 (UTC+7)",
            expectedAmountVnd: 280000,
            status: "SUCCEEDED",
          },
        ],
      },
    ],
  },
  {
    subscriptionId: "SUB-006",
    customerName: "Phạm Quốc Bảo",
    phone: "0903 777 888",
    addressLine: "14 Hai Bà Trưng, Phường Bến Nghé, Quận 1, TP.HCM",
    shippingZoneCode: "ZONE_A",
    planName: "Hộp Mix Cà Phê & Trà",
    planSlug: "hop-mix-ca-phe-tra",
    cycle: "MONTHLY",
    recurringBoxVnd: 260000,
    shippingVnd: 20000,
    preferencesLabel: "Rang nhẹ · Shan Tuyết",
    status: "ACTIVE",
    nextCutoffAt: "09:00 ngày 08/07/2026 (UTC+7)",
    nextDeliveryOn: "10/07/2026",
    paymentMethodCode: "PM-SIM-006",
    paymentScenario: "SUCCESS",
    paidPeriodCount: 2,
    lastTransitionOn: "10/06/2026",
    periods: [
      {
        periodId: "per-sub006-2",
        sequenceNo: 2,
        kind: "RENEWAL",
        status: "PAID",
        scheduledDeliveryOn: "12/06/2026",
        cutoffAt: "09:00 ngày 10/06/2026 (UTC+7)",
        boxVnd: 260000,
        addonsVnd: 0,
        shippingVnd: 20000,
        discountVnd: 0,
        totalVnd: 280000,
        appliedAttemptId: "att-sub006-2-1",
        orderId: "ORD-006",
        documentNo: "CT-2026-0006",
        attempts: [
          {
            attemptId: "att-sub006-2-1",
            attemptNo: 1,
            trigger: "AUTO",
            autoSlot: "D0",
            startedAt: "09:00 ngày 10/06/2026 (UTC+7)",
            expectedAmountVnd: 280000,
            status: "SUCCEEDED",
          },
        ],
      },
    ],
  },
];

// =========================================================
// 5. ĐƠN GIAO ĐỒNG BỘ (ORD-001, ORD-002, ORD-005, ORD-009 Giao thất bại)
// =========================================================
export const DELIVERY_ORDERS: DeliveryOrder[] = [
  {
    orderId: "ORD-001",
    orderNo: "#ORD-001",
    subscriptionId: "SUB-001",
    sequenceNo: 1,
    planName: "Hộp Cà Phê Đặc Sản",
    cycle: "BIWEEKLY",
    recipientName: "Nguyễn Văn A",
    phone: "0909 123 456",
    addressLine: "123 Lê Lợi, Phường Bến Nghé, Quận 1, TP.HCM",
    shippingZoneCode: "ZONE_A",
    paidAt: "09:05 ngày 13/12/2026 (UTC+7)",
    confirmedAt: "09:05 ngày 13/12/2026 (UTC+7)",
    shippedAt: "14:00 ngày 14/12/2026 (UTC+7)",
    promisedDeliveryOn: "15/12/2026",
    status: "DELIVERED",
    boxVnd: 240000,
    addonsVnd: 45000,
    shippingVnd: 20000,
    discountVnd: 120000,
    totalVnd: 185000,
    txnRef: "VNP2026121301",
    documentNo: "CT-2026-0001",
    verificationCode: "VERIFY-CT-2026-0001",
    items: [
      { skuName: "Arabica Cầu Đất Washed (Rang vừa · Pha phin)", weightGrams: 250, quantity: 1, kind: "BOX_COMPONENT" },
      { skuName: "Robusta Đắk Lắk Honey (Rang vừa · Pha phin)", weightGrams: 250, quantity: 1, kind: "BOX_COMPONENT" },
      { skuName: "Phin nhôm truyền thống (Mua kèm 1 lần)", quantity: 1, kind: "ADDON" },
    ],
  },
  {
    orderId: "ORD-002",
    orderNo: "#ORD-002",
    subscriptionId: "SUB-001",
    sequenceNo: 2,
    planName: "Hộp Cà Phê Đặc Sản",
    cycle: "BIWEEKLY",
    recipientName: "Nguyễn Văn A",
    phone: "0909 123 456",
    addressLine: "123 Lê Lợi, Phường Bến Nghé, Quận 1, TP.HCM",
    shippingZoneCode: "ZONE_A",
    paidAt: "09:00 ngày 29/12/2026 (UTC+7)",
    confirmedAt: "09:01 ngày 29/12/2026 (UTC+7)",
    shippedAt: "14:00 ngày 29/12/2026 (UTC+7)",
    promisedDeliveryOn: "31/12/2026",
    status: "SHIPPING",
    boxVnd: 240000,
    addonsVnd: 0,
    shippingVnd: 20000,
    discountVnd: 0,
    totalVnd: 260000,
    txnRef: "SIM2026122902",
    documentNo: "CT-2026-0002",
    verificationCode: "VERIFY-CT-2026-0002",
    items: [
      { skuName: "Arabica Cầu Đất Washed (Rang vừa · Pha phin)", weightGrams: 250, quantity: 1, kind: "BOX_COMPONENT" },
      { skuName: "Robusta Đắk Lắk Honey (Rang vừa · Pha phin)", weightGrams: 250, quantity: 1, kind: "BOX_COMPONENT" },
    ],
  },
  {
    orderId: "ORD-005",
    orderNo: "#ORD-005",
    subscriptionId: "SUB-005",
    sequenceNo: 2,
    planName: "Hộp Mix Cà Phê & Trà",
    cycle: "MONTHLY",
    recipientName: "Lê Thu Hà",
    phone: "0938 222 111",
    addressLine: "25 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP.HCM",
    shippingZoneCode: "ZONE_A",
    paidAt: "09:00 ngày 12/06/2026 (UTC+7)",
    confirmedAt: "09:01 ngày 12/06/2026 (UTC+7)",
    shippedAt: "13:30 ngày 12/06/2026 (UTC+7)",
    promisedDeliveryOn: "14/06/2026",
    status: "SHIPPING",
    boxVnd: 260000,
    addonsVnd: 0,
    shippingVnd: 20000,
    discountVnd: 0,
    totalVnd: 280000,
    txnRef: "SIM2026061205",
    documentNo: "CT-2026-0005",
    verificationCode: "VERIFY-CT-2026-0005",
    items: [
      { skuName: "Arabica Cầu Đất Washed (Rang vừa)", weightGrams: 250, quantity: 1, kind: "BOX_COMPONENT" },
      { skuName: "Ô Long Tứ Quý Bảo Lộc", weightGrams: 150, quantity: 1, kind: "BOX_COMPONENT" },
    ],
  },
  {
    orderId: "ORD-006",
    orderNo: "#ORD-006",
    subscriptionId: "SUB-006",
    sequenceNo: 2,
    planName: "Hộp Mix Cà Phê & Trà",
    cycle: "MONTHLY",
    recipientName: "Phạm Quốc Bảo",
    phone: "0903 777 888",
    addressLine: "14 Hai Bà Trưng, Phường Bến Nghé, Quận 1, TP.HCM",
    shippingZoneCode: "ZONE_A",
    paidAt: "09:00 ngày 10/06/2026 (UTC+7)",
    confirmedAt: "09:01 ngày 10/06/2026 (UTC+7)",
    promisedDeliveryOn: "12/06/2026",
    status: "DELIVERED",
    boxVnd: 260000,
    addonsVnd: 0,
    shippingVnd: 20000,
    discountVnd: 0,
    totalVnd: 280000,
    txnRef: "SIM2026061006",
    documentNo: "CT-2026-0006",
    verificationCode: "VERIFY-CT-2026-0006",
    items: [
      { skuName: "Arabica Cầu Đất Washed (Rang nhẹ)", weightGrams: 250, quantity: 1, kind: "BOX_COMPONENT" },
      { skuName: "Trà Shan Tuyết Cổ Thụ", weightGrams: 150, quantity: 1, kind: "BOX_COMPONENT" },
    ],
  },
  {
    orderId: "ORD-009",
    orderNo: "#ORD-009",
    subscriptionId: "SUB-009",
    sequenceNo: 2,
    planName: "Hộp Trà Thủ Công",
    cycle: "BIWEEKLY",
    recipientName: "Võ Hoàng Nam",
    phone: "0977 654 321",
    addressLine: "310 Cách Mạng Tháng 8, Quận 3, TP.HCM",
    shippingZoneCode: "ZONE_B",
    paidAt: "09:00 ngày 18/12/2026 (UTC+7)",
    confirmedAt: "09:01 ngày 18/12/2026 (UTC+7)",
    shippedAt: "11:00 ngày 19/12/2026 (UTC+7)",
    promisedDeliveryOn: "20/12/2026",
    status: "DELIVERY_FAILED",
    failureReason: "Không liên lạc được người nhận sau 2 lần gọi; chờ xác nhận giao lại.",
    boxVnd: 220000,
    addonsVnd: 0,
    shippingVnd: 35000,
    discountVnd: 0,
    totalVnd: 255000,
    txnRef: "SIM2026121809",
    documentNo: "CT-2026-0009",
    verificationCode: "VERIFY-CT-2026-0009",
    items: [
      { skuName: "Ô Long Tứ Quý Bảo Lộc", weightGrams: 150, quantity: 1, kind: "BOX_COMPONENT" },
      { skuName: "Trà Shan Tuyết Cổ Thụ", weightGrams: 150, quantity: 1, kind: "BOX_COMPONENT" },
    ],
  },
];

// =========================================================
// 6. HỒ SƠ ĐỐI SOÁT TIỀN ĐẾN MUỘN (SUB-004 / VNP12345)
// =========================================================
export const RECONCILIATION_CASES: ReconciliationCase[] = [
  {
    attemptId: "att-vnp12345",
    txnRef: "VNP12345",
    checkoutId: "CHK-004",
    subscriptionId: "SUB-004",
    sequenceNo: 1,
    reviewVersion: 2,
    openedAt: "10:42 ngày 20/12/2026 (UTC+7)",
    checkoutExpiredAt: "10:30 ngày 20/12/2026 (UTC+7)",
    ipnReceivedAt: "10:42 ngày 20/12/2026 (UTC+7)",
    verifiedAt: "10:45 ngày 20/12/2026 (UTC+7)",
    expectedAmountVnd: 185000,
    receivedAmountVnd: 185000,
    attemptStatus: "SUCCEEDED",
    reviewState: "PENDING",
    reviewReason: "Tiền về muộn sau khi phiên giữ hàng 15 phút đã hết hạn",
    stockAvailable: true,
    promoValid: true,
    hasCompetingCheckout: false,
    acceptedOrderNo: null,
  },
];

// =========================================================
// 7. CHỨNG TỪ TRA CỨU QR CÔNG KHAI (CHỈ SỐ CHỨNG TỪ, NGÀY, TRẠNG THÁI)
// =========================================================
export const PUBLIC_INVOICES: Record<
  string,
  { documentNo: string; issuedAt: string; status: "VALID" | "REVOKED" }
> = {
  "CT-2026-0001": { documentNo: "CT-2026-0001", issuedAt: "13/12/2026", status: "VALID" },
  "CT-2026-0002": { documentNo: "CT-2026-0002", issuedAt: "29/12/2026", status: "VALID" },
  "CT-2026-0003": { documentNo: "CT-2026-0003", issuedAt: "01/12/2026", status: "REVOKED" },
};
