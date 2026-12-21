export type SubscriptionStatus =
  | "PENDING_ACTIVATION"
  | "ABANDONED"
  | "ACTIVE"
  | "PAUSED"
  | "PAST_DUE"
  | "CANCEL_REQUESTED"
  | "CANCELLED";

export type PeriodStatus =
  | "SCHEDULED"
  | "WAITING_STOCK"
  | "AWAITING_PAYMENT"
  | "PAYMENT_FAILED"
  | "PAST_DUE"
  | "VERIFYING"
  | "NEEDS_REVIEW"
  | "SKIPPED"
  | "PAID"
  | "CLOSED";

export type DeliveryStatus =
  | "PREPARING"
  | "PACKING"
  | "SHIPPING"
  | "DELIVERED"
  | "DELIVERY_FAILED";

export type ReconciliationStatus =
  | "ACCEPT_WITH_NEW_STOCK"
  | "REFUND_FULL"
  | "REFUND_PENDING"
  | "REFUNDED";

export type BillingCycle = "BIWEEKLY" | "MONTHLY";
export type SkuCategory = "COFFEE" | "TEA" | "ACCESSORY";

export interface CatalogSku {
  skuId: string;
  code: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  category: SkuCategory;
  originRegion: string;
  roastLevel?: "Nhẹ" | "Vừa" | "Đậm";
  brewMethods?: string[];
  teaStyle?: string;
  flavorTags: string[];
  weightGrams: number;
  addonPriceVnd?: number;
  onHandQty: number;
  reservedQty: number;
  waitingPeriods: number;
  compatiblePlanSlugs: string[];
}

export interface PlanVersion {
  planVersionId: string;
  planId: string;
  slug: string;
  name: string;
  category: "COFFEE" | "TEA" | "MIX";
  summary: string;
  cycle: BillingCycle;
  recurringPriceVnd: number;
  firstBoxPriceVnd: number;
  flavorTags: string[];
  components: { skuCode: string; skuName: string; weightGrams: number; qty: number }[];
}

export interface CustomerAddress {
  addressId: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  shippingZoneCode: "ZONE_A" | "ZONE_B" | "OUTSIDE";
  shippingVnd: number;
  serviceable: boolean;
  distanceKm: number;
}

export interface PaymentAttempt {
  attemptId: string;
  attemptNo: number;
  trigger: "CHECKOUT" | "AUTO" | "MANUAL";
  autoSlot?: "D0" | "D2" | "D5" | null;
  startedAt: string;
  expectedAmountVnd: number;
  status: "CREATED" | "PENDING" | "VERIFYING" | "FAILED" | "SUCCEEDED";
  reviewState?: "PENDING" | "ACCEPTED" | "REFUND_PENDING" | "REFUNDED" | null;
  failureCode?: string | null;
}

export interface SubscriptionPeriod {
  periodId: string;
  sequenceNo: number;
  kind: "INITIAL" | "RENEWAL";
  status: PeriodStatus;
  scheduledDeliveryOn: string;
  cutoffAt: string;
  boxVnd: number;
  addonsVnd: number;
  shippingVnd: number;
  discountVnd: number;
  totalVnd: number;
  skipReason?: string | null;
  pastDueUntil?: string | null;
  retryAllowed?: boolean;
  retryBlockedReason?: string | null;
  appliedAttemptId?: string | null;
  orderId?: string | null;
  documentNo?: string | null;
  attempts: PaymentAttempt[];
}

export interface SubscriptionRecord {
  subscriptionId: string;
  customerName: string;
  phone: string;
  addressLine: string;
  shippingZoneCode: "ZONE_A" | "ZONE_B";
  planName: string;
  planSlug: string;
  cycle: BillingCycle;
  recurringBoxVnd: number;
  shippingVnd: number;
  preferencesLabel: string;
  status: SubscriptionStatus;
  cancelRequestedAt?: string | null;
  pausedUntil?: string | null;
  nextCutoffAt: string;
  nextDeliveryOn: string;
  paymentMethodCode: string;
  paymentScenario: "SUCCESS" | "RECOVER_ON_RETRY" | "DECLINE";
  paidPeriodCount: number;
  lastTransitionOn?: string | null;
  periods: SubscriptionPeriod[];
}

export interface DeliveryOrder {
  orderId: string;
  orderNo: string;
  subscriptionId: string;
  sequenceNo: number;
  planName: string;
  cycle: BillingCycle;
  recipientName: string;
  phone: string;
  addressLine: string;
  shippingZoneCode: "ZONE_A" | "ZONE_B";
  paidAt: string;
  confirmedAt: string;
  shippedAt?: string | null;
  promisedDeliveryOn: string;
  status: DeliveryStatus;
  failureReason?: string | null;
  boxVnd: number;
  addonsVnd: number;
  shippingVnd: number;
  discountVnd: number;
  totalVnd: number;
  txnRef: string;
  documentNo: string;
  verificationCode: string;
  items: { skuName: string; weightGrams?: number; quantity: number; kind: "BOX_COMPONENT" | "ADDON" }[];
}

export interface ReconciliationCase {
  attemptId: string;
  txnRef: string;
  checkoutId: string;
  subscriptionId: string;
  sequenceNo: number;
  reviewVersion: number;
  openedAt: string;
  checkoutExpiredAt: string;
  ipnReceivedAt: string;
  verifiedAt: string;
  expectedAmountVnd: number;
  receivedAmountVnd: number;
  attemptStatus: "VERIFYING" | "SUCCEEDED";
  reviewState: "PENDING" | "ACCEPTED" | "REFUND_PENDING" | "REFUNDED";
  reviewReason: string;
  stockAvailable: boolean;
  promoValid: boolean;
  hasCompetingCheckout: boolean;
  acceptedOrderNo?: string | null;
}

export interface ApiErrorBody {
  code: string;
  message: string;
}
