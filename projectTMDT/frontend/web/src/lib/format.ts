export function formatVnd(amount: number): string {
  const abs = Math.abs(Math.trunc(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${amount < 0 ? "-" : ""}${formatted} đ`;
}

export function formatCycle(cycle: "BIWEEKLY" | "MONTHLY"): string {
  return cycle === "BIWEEKLY" ? "Mỗi 2 tuần (14 ngày)" : "Mỗi tháng (theo ngày neo)";
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
