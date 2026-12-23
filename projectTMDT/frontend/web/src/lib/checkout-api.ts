import type { BillingCycle } from "@/types/d1";
import { ApiClientError } from "./api";

export const API_CHECKOUT_ENABLED = process.env.NEXT_PUBLIC_CHECKOUT_MODE === "api";
export const UUID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export interface ApiAccount {
  id: string;
  displayName: string;
  email: string;
}

export interface ApiPlan {
  planVersionId: string;
  slug: string;
  name: string;
  cycle: BillingCycle;
  recurringPriceVnd: number;
}

export interface ApiAddon {
  skuId: string;
  code: string;
  name: string;
  addonPriceVnd: number;
}

export interface ApiAddress {
  addressId: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  shippingZoneCode: "ZONE_A" | "ZONE_B";
  shippingVnd: number;
}

export interface ApiCheckoutView {
  checkoutId: string;
  subscriptionId: string;
  status: "OPEN" | "EXPIRED" | "COMPLETED";
  expiresAt: string;
  cycle: BillingCycle;
  price: {
    boxVnd: number;
    addonsVnd: number;
    shippingVnd: number;
    discountVnd: number;
    totalVnd: number;
    recurringBoxVnd: number;
    promotionEligible: boolean;
    promotionReason: "APPLIED" | "ALREADY_USED";
  };
  schedule: {
    firstDeliveryOn: string;
    nextDeliveryOn: string;
    nextCutoffAt: string;
  };
  payment: {
    txnRef: string;
    attemptStatus: "PENDING" | "VERIFYING" | "FAILED" | "SUCCEEDED";
    reviewState: string | null;
  } | null;
  orderId: string | null;
}

export interface ApiPaymentStatus {
  txnRef: string;
  status: "PENDING" | "VERIFYING" | "FAILED" | "EXPIRED" | "NEEDS_REVIEW" | "PAID";
  totalVnd: number;
  checkoutId: string;
  subscriptionId: string;
  orderId: string | null;
  promisedDeliveryOn: string | null;
  documentNo: string | null;
  verificationCode: string | null;
}

export interface ApiOrder {
  orderId: string;
  orderNo: string;
  subscriptionId: string;
  planName: string;
  cycle: BillingCycle;
  status: "PREPARING" | "PACKING" | "SHIPPING" | "DELIVERED" | "DELIVERY_FAILED";
  address: Pick<ApiAddress, "recipientName" | "phone" | "addressLine">;
  items: { name: string; quantity: number; kind: string; weightGrams: number | null }[];
  boxVnd: number;
  addonsVnd: number;
  shippingVnd: number;
  discountVnd: number;
  totalVnd: number;
  promisedDeliveryOn: string;
  documentNo: string;
  verificationCode: string;
}

export interface ApiInvoiceStatus {
  documentNo: string;
  issuedAt: string;
  status: "VALID" | "REVOKED";
}

export function invoiceHref(orderId: string) {
  return `/api/v1/orders/${encodeURIComponent(orderId)}/invoice.pdf`;
}

export function paymentStatusHref(txnRef: string) {
  return `/checkout/result?vnp_TxnRef=${encodeURIComponent(txnRef)}`;
}

export function errorMessage(error: unknown) {
  return error instanceof ApiClientError ? error.message : "Không kết nối được máy chủ. Vui lòng thử lại.";
}

const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function formatVietnamDateTime(value: string) {
  return `${dateTime.format(new Date(value))} (UTC+7)`;
}

export function formatCalendarDay(value: string) {
  return value.split("-").reverse().join("/");
}
