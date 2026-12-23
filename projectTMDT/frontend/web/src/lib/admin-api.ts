import { useEffect, useState } from "react";
import { apiRequest } from "./api";
import type { BillingCycle, DeliveryStatus, PeriodStatus, SubscriptionStatus } from "@/types/d1";

export type AdminQuery = Record<string, string | string[] | undefined>;
export type QueryValues = Record<string, string | undefined>;

const reportKeys = [
  "from", "to", "planId", "cycle", "source", "device", "segmentType", "fromPlanVersionId", "toPlanVersionId",
  "transitionFrom", "transitionTo", "segmentCycle", "segmentPlanId", "segmentSource", "paidPeriodNo", "observation",
] as const;
export const segmentKeys = reportKeys.slice(6);
export const dashboard = "/api/v1/admin/dashboard";
export const admin = "/api/v1/admin";

export function readReport(query: AdminQuery): QueryValues {
  const result: QueryValues = {};
  for (const key of reportKeys) {
    const value = queryValue(query, key);
    if (value) result[key] = value;
  }
  return result;
}

export function queryValue(query: AdminQuery, key: string) {
  const value = query[key];
  return typeof value === "string" ? value : undefined;
}

export function reportUrl(path: string, values: QueryValues) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value) params.set(key, value);
  return params.size ? `${path}?${params}` : path;
}

export function withoutSegment(values: QueryValues): QueryValues {
  return Object.fromEntries(Object.entries(values).filter(([key]) => !segmentKeys.some((segment) => segment === key)));
}

export function todayInVietnam() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  return ["year", "month", "day"].map((part) => parts.find(({ type }) => type === part)?.value).join("-");
}

export function useAdminData<T>(path: string | null) {
  const [response, setResponse] = useState<{ path: string; data?: T; error?: unknown }>();
  useEffect(() => {
    if (!path) return;
    let current = true;
    apiRequest<T>(path).then(
      (data) => { if (current) setResponse({ path, data }); },
      (error: unknown) => { if (current) setResponse({ path, error }); },
    );
    return () => { current = false; };
  }, [path]);
  return response?.path === path ? response : undefined;
}

export type ResultPage<T> = { total: number; page: number; size: number; items: T[] };
export type AdminSubscription = {
  subscriptionId: string; planName: string; cycle: BillingCycle; status: SubscriptionStatus;
  activatedAt: string | null; segmentAt: string | null; nextDeliveryOn: string | null; nextCutoffAt: string | null;
  paidPeriodCount: number;
};
export type AdminPeriod = {
  periodId: string; sequenceNo: number; kind: "INITIAL" | "RENEWAL"; status: PeriodStatus;
  scheduledDeliveryOn: string; skipReason: string | null; totalVnd: number; orderId: string | null; orderNo: string | null;
};
export type PeriodDetail = {
  planName: string; totalVnd: number; pastDueUntil: string | null; d0At: string | null; nextActionAt: string | null;
  attempts: { attemptId: string; attemptNo: number; trigger: string; autoSlot: string | null; startedAt: string;
    expectedAmountVnd: number; status: string; reviewState: string | null; failureCode: string | null }[];
  appliedAttemptId: string | null; orderId: string | null; noOrderReason: string | null;
};
export type AdminOrder = {
  orderId: string; orderNo: string; subscriptionId: string; sequenceNo: number; kind: "INITIAL" | "RENEWAL";
  appliedAt: string; totalVnd: number; status: DeliveryStatus; recovered: boolean;
};
export type OrderDetail = Omit<AdminOrder, "kind" | "recovered"> & {
  planName: string; cycle: BillingCycle; boxVnd: number; shippingVnd: number; addonsVnd: number; discountVnd: number;
  promisedDeliveryOn: string; deliveredAt: string | null; documentNo: string | null;
  items: { name: string; kind: string; quantity: number; unitPriceVnd: number }[];
};
