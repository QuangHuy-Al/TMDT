import { PLANS } from "./mock-data";
import type { BillingCycle, DeliveryOrder } from "@/types/d1";

type PlanCategory = (typeof PLANS)[number]["category"];
type ReportQuery = Record<string, string | string[] | undefined>;

export type AdminFilters = {
  segment?: "PLAN_TRANSITION";
  plan?: PlanCategory;
  cycle?: BillingCycle;
  from?: string;
  to?: string;
};

export const DEMO_REPORT_RANGE = { from: "2026-03-01", to: "2026-06-30" };

const demoTransitions = [
  { subscriptionId: "SUB-005", date: "2026-04-11" },
  { subscriptionId: "SUB-006", date: "2026-06-10" },
  { subscriptionId: "SUB-005", date: "2026-06-12" },
];

const cohortByMonth = [
  { date: "2026-03-31", active: [] },
  { date: "2026-04-30", active: ["SUB-005"] },
  { date: "2026-05-31", active: ["SUB-005"] },
  { date: "2026-06-30", active: ["SUB-005", "SUB-006"] },
];

// Aggregate fixtures for the rest of the report, outside the two drill-down subscriptions.
const otherActiveCounts = [
  { plan: "COFFEE", cycle: "BIWEEKLY", counts: [8, 9, 11, 12] },
  { plan: "COFFEE", cycle: "MONTHLY", counts: [15, 16, 18, 20] },
  { plan: "TEA", cycle: "MONTHLY", counts: [9, 10, 11, 12] },
  { plan: "MIX", cycle: "MONTHLY", counts: [1, 1, 1, 0] },
] satisfies { plan: PlanCategory; cycle: BillingCycle; counts: number[] }[];

function calendarDate(value: ReportQuery[string]) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (!Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value) return value;
}

export function readAdminFilters(query: ReportQuery, range?: { from: string; to: string }): AdminFilters {
  const { segment, plan, cycle } = query;
  return {
    segment: segment === "PLAN_TRANSITION" ? segment : undefined,
    plan: plan === "COFFEE" || plan === "TEA" || plan === "MIX" ? plan : undefined,
    cycle: cycle === "BIWEEKLY" || cycle === "MONTHLY" ? cycle : undefined,
    from: calendarDate(query.from) ?? range?.from,
    to: calendarDate(query.to) ?? range?.to,
  };
}

export function adminReportHref(
  page: "dashboard" | "thue-bao" | "don-hang",
  filters: AdminFilters,
  extra: Record<string, string | undefined> = {},
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, ...extra })) {
    if (value) query.set(key, value);
  }
  return `/admin/${page}${query.size ? `?${query}` : ""}`;
}

function inRange(date: string, { from, to }: AdminFilters) {
  return (!from || date >= from) && (!to || date <= to);
}

export function matchesAdminPlan(filters: AdminFilters, plan: PlanCategory | undefined, cycle: BillingCycle) {
  return (!filters.plan || filters.plan === plan) && (!filters.cycle || filters.cycle === cycle);
}

export function getTransitionCohort(filters: AdminFilters) {
  const transitions = matchesAdminPlan(filters, "MIX", "MONTHLY")
    ? demoTransitions.filter((event) => inRange(event.date, filters)) : [];
  return { count: transitions.length, subscriptionIds: new Set(transitions.map((event) => event.subscriptionId)) };
}

function orderPaymentTime(order: DeliveryOrder) {
  const match = order.paidAt.match(/(\d{2}:\d{2}) ngày (\d{2})\/(\d{2})\/(\d{4})/);
  if (!match) return "";
  const [, time, day, month, year] = match;
  return `${year}-${month}-${day}T${time}`;
}

export function filterAdminOrders(orders: DeliveryOrder[], filters: AdminFilters) {
  const cohort = filters.segment ? getTransitionCohort(filters).subscriptionIds : null;
  return orders.map((order) => ({ order, paidAt: orderPaymentTime(order) }))
    .filter(({ order, paidAt }) => {
      const plan = PLANS.find((entry) => entry.name === order.planName);
      const matchesScope = cohort ? cohort.has(order.subscriptionId) : matchesAdminPlan(filters, plan?.category, order.cycle);
      return matchesScope && inRange(paidAt.slice(0, 10), filters);
    })
    .sort((first, second) => second.paidAt.localeCompare(first.paidAt) || first.order.orderId.localeCompare(second.order.orderId))
    .map(({ order }) => order);
}

export function getDemoMrr(filters: AdminFilters) {
  const cohort = filters.segment ? getTransitionCohort(filters).subscriptionIds : null;

  return cohortByMonth.map(({ date, active }, index) => {
    const members = matchesAdminPlan(filters, "MIX", "MONTHLY")
      ? active.filter((id) => !cohort || cohort.has(id)).length : 0;
    const other = cohort ? [] : otherActiveCounts.filter((row) => matchesAdminPlan(filters, row.plan, row.cycle));
    const otherMrr = other.reduce((total, row) => {
      const rate = PLANS.find((plan) => plan.category === row.plan)!.recurringPriceVnd;
      return total + row.counts[index] * rate * (row.cycle === "BIWEEKLY" ? 26 / 12 : 1);
    }, 0);

    return {
      date,
      mrr: Math.round(members * PLANS[2].recurringPriceVnd + otherMrr),
      activeCount: members + other.reduce((total, row) => total + row.counts[index], 0),
    };
  }).filter(({ date }) => inRange(date, filters));
}
