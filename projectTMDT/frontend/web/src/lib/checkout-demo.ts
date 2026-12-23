import type { CartState } from "@/context/CartContext";
import type { BillingCycle, CustomerAddress, DeliveryOrder } from "@/types/d1";
import { DELIVERY_ORDERS, PLANS } from "./mock-data";
import { generateIdempotencyKey } from "./format";
import { createSessionState } from "./session-state";

type DemoOutcome = "PAID" | "FAILED" | "LATE_SUCCESS";
type DemoAttempt = {
  txnRef: string;
  status: "VERIFYING" | "PAID" | "FAILED" | "NEEDS_REVIEW";
  order?: DeliveryOrder;
};

type CheckoutAddress = CustomerAddress & { shippingZoneCode: "ZONE_A" | "ZONE_B" };

export type DemoCheckout = {
  id: string;
  expiresAt: number;
  cart: CartState;
  address: CheckoutAddress;
  promotionAlreadyUsed: boolean;
  attempts: DemoAttempt[];
};

const checkoutStore = createSessionState<DemoCheckout[]>("d1_checkout_v1", []);
export const useDemoCheckouts = checkoutStore.useValue;
const sampleOrder = DELIVERY_ORDERS.find((order) => order.orderId === "ORD-001")!;

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric",
});
const expiryFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", second: "2-digit",
  day: "2-digit", month: "2-digit", year: "numeric", hourCycle: "h23",
});

export function formatCheckoutExpiry(expiresAt: number) {
  return expiryFormatter.format(expiresAt);
}

// Delivery dates are calendar days in Vietnam. UTC day arithmetic keeps them independent of the browser's time zone.
export function getDemoSchedule(cycle: BillingCycle, paidOn = new Date(Date.UTC(2026, 11, 13))) {
  const firstDelivery = new Date(paidOn);
  firstDelivery.setUTCDate(firstDelivery.getUTCDate() + 2);

  const nextDelivery = new Date(firstDelivery);
  if (cycle === "BIWEEKLY") {
    nextDelivery.setUTCDate(nextDelivery.getUTCDate() + 14);
  } else {
    const year = firstDelivery.getUTCFullYear();
    const month = firstDelivery.getUTCMonth();
    const lastDay = new Date(Date.UTC(year, month + 2, 0)).getUTCDate();
    nextDelivery.setUTCMonth(month + 1, Math.min(firstDelivery.getUTCDate(), lastDay));
  }

  const nextCharge = new Date(nextDelivery);
  nextCharge.setUTCDate(nextCharge.getUTCDate() - 2);

  return {
    paidOn: dateFormatter.format(paidOn),
    firstDeliveryOn: dateFormatter.format(firstDelivery),
    nextChargeOn: dateFormatter.format(nextCharge),
    nextDeliveryOn: dateFormatter.format(nextDelivery),
  };
}

export function getCheckoutPrice(cart: CartState, shippingVnd: number, promotionAlreadyUsed: boolean) {
  const boxVnd = cart.recurringBoxVnd;
  const addonsVnd = cart.addons.reduce((sum, item) => sum + item.unitPriceVnd * item.quantity, 0);
  const discountVnd = promotionAlreadyUsed ? 0 : Math.floor(boxVnd / 2);

  return { boxVnd, addonsVnd, shippingVnd, discountVnd, totalVnd: boxVnd + addonsVnd + shippingVnd - discountVnd };
}

export function getBlockingCheckout(checkouts: DemoCheckout[] = checkoutStore.get()) {
  return checkouts.findLast((checkout) => {
    const status = checkout.attempts.at(-1)?.status;
    return status === "VERIFYING" || status === "NEEDS_REVIEW";
  });
}

export function createDemoCheckout(cart: CartState, address: CustomerAddress, promotionAlreadyUsed: boolean) {
  if (getBlockingCheckout() || !address.serviceable || address.shippingZoneCode === "OUTSIDE") return;

  const checkout: DemoCheckout = {
    id: generateIdempotencyKey(),
    expiresAt: Date.now() + 15 * 60 * 1000,
    cart,
    address: { ...address, shippingZoneCode: address.shippingZoneCode },
    promotionAlreadyUsed,
    attempts: [],
  };
  checkoutStore.set((previous) => [...previous, checkout]);
  return checkout;
}

export function demoResultHref(txnRef: string) {
  return `/checkout/result?vnp_TxnRef=${encodeURIComponent(txnRef)}`;
}

export function startDemoPayment(checkoutId: string) {
  const checkouts = checkoutStore.get();
  const checkout = checkouts.at(-1);
  if (!checkout || checkout.id !== checkoutId || checkout.expiresAt <= Date.now()) return;

  const lastAttempt = checkout.attempts.at(-1);
  if (lastAttempt?.status === "VERIFYING") return lastAttempt.txnRef;
  if (getBlockingCheckout(checkouts) || lastAttempt?.status === "PAID") return;

  const { cart, address, promotionAlreadyUsed } = checkout;
  const [addon] = cart.addons;
  // Preserve the original D1 fixture for its exact cart. Other purchases get their own receipt.
  const useSample = cart.planSlug === PLANS[0].slug && cart.cycle === sampleOrder.cycle
    && cart.roastLevel === "Vừa" && cart.brewMethod === "Phin truyền thống"
    && cart.recurringBoxVnd === sampleOrder.boxVnd && address.addressId === "addr-001"
    && !promotionAlreadyUsed && cart.addons.length === 1 && addon.skuId === "sku-ac-01"
    && addon.quantity === 1 && addon.unitPriceVnd === sampleOrder.addonsVnd
    && !checkouts.some((session) => session.attempts.some((attempt) => attempt.txnRef === sampleOrder.txnRef));

  const txnRef = useSample ? sampleOrder.txnRef : `DEMO-${checkout.id}-${checkout.attempts.length + 1}`;
  const attempt: DemoAttempt = { txnRef, status: "VERIFYING" };
  checkoutStore.set([...checkouts.slice(0, -1), { ...checkout, attempts: [...checkout.attempts, attempt] }]);
  return txnRef;
}

function createDemoOrder(checkout: DemoCheckout, txnRef: string): DeliveryOrder {
  if (txnRef === sampleOrder.txnRef) return sampleOrder;

  const { cart, address, promotionAlreadyUsed } = checkout;
  const schedule = getDemoSchedule(cart.cycle);
  const timestamp = `09:05 ngày ${schedule.paidOn} (UTC+7)`;
  const orderId = `ORD-${txnRef}`;
  const plan = PLANS.find((entry) => entry.slug === cart.planSlug);
  const documentNo = `CT-${txnRef}`;

  return {
    orderId, orderNo: `#${orderId}`, subscriptionId: `SUB-${checkout.id}`,
    sequenceNo: 1, planName: cart.planName, cycle: cart.cycle,
    recipientName: address.recipientName, phone: address.phone, addressLine: address.addressLine,
    shippingZoneCode: address.shippingZoneCode, paidAt: timestamp, confirmedAt: timestamp,
    promisedDeliveryOn: schedule.firstDeliveryOn, status: "PREPARING", txnRef, documentNo,
    verificationCode: `VERIFY-${documentNo}`,
    ...getCheckoutPrice(cart, address.shippingVnd, promotionAlreadyUsed),
    items: [
      ...(plan?.components ?? []).map((item) => ({
        skuName: item.skuName, weightGrams: item.weightGrams, quantity: item.qty, kind: "BOX_COMPONENT" as const,
      })),
      ...cart.addons.map((item) => ({ skuName: item.name, quantity: item.quantity, kind: "ADDON" as const })),
    ],
  };
}

export function resolveDemoPayment(txnRef: string, outcome: DemoOutcome) {
  checkoutStore.set((checkouts) => checkouts.map((checkout) => {
    const attempt = checkout.attempts.at(-1);
    if (attempt?.txnRef !== txnRef || attempt.status !== "VERIFYING") return checkout;

    const status = outcome === "LATE_SUCCESS" || (outcome === "PAID" && checkout.expiresAt <= Date.now())
      ? "NEEDS_REVIEW" : outcome;
    const order = status === "PAID" ? createDemoOrder(checkout, txnRef) : undefined;
    return { ...checkout, attempts: [...checkout.attempts.slice(0, -1), { txnRef, status, order }] };
  }));
}

export function demoOrders(checkouts: DemoCheckout[]) {
  return checkouts.flatMap((checkout) => checkout.attempts.flatMap((attempt) => attempt.order ? [attempt.order] : []));
}
