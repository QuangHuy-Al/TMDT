"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminShell } from "./AdminShell";
import { AdminApiAccess, adminControl, adminLink, adminPanel, ReportStatus } from "./AdminApiAccess";
import { EChartBox } from "./EChartBox";
import {
  dashboard, queryValue, readReport, reportUrl, todayInVietnam, useAdminData, withoutSegment,
  type AdminQuery, type QueryValues, type ResultPage,
} from "@/lib/admin-api";
import { formatCalendarDay, formatVietnamDateTime } from "@/lib/checkout-api";
import { formatVnd } from "@/lib/format";

const tabs = [
  ["overview", "Tổng quan"], ["churn", "Rời bỏ"], ["traffic", "Phễu và CAC/LTV"],
  ["stock", "Tồn kho"], ["alerts", "Cảnh báo"],
] as const;
const alerts: Record<string, string> = {
  LOGIN_IP: "Đăng nhập thất bại theo IP", LOGIN_ACCOUNT: "Đăng nhập thất bại theo tài khoản",
  IPN_REJECTED: "IPN bị từ chối", PAUSE_SURGE: "Tăng lượt tạm dừng", CANCEL_SURGE: "Tăng lượt hủy",
  PAYMENT_FAILED: "Thu tiền thất bại", PAYMENT_RECOVERED: "Gia hạn phục hồi",
};
const table = "w-full text-left text-sm [&_th]:p-2 [&_td]:p-2 [&_thead]:bg-[#F9FAFB] [&_tbody_tr]:border-t [&_tbody_tr]:border-[#E5E7EB]";
const labels = { BIWEEKLY: "Mỗi 2 tuần", MONTHLY: "Mỗi tháng" };

export function ApiAdminDashboard({ query }: { query: AdminQuery }) {
  return <AdminShell title="Dashboard phân tích thuê bao">
    <AdminApiAccess><DashboardContent query={query} /></AdminApiAccess>
  </AdminShell>;
}

function DashboardContent({ query }: { query: AdminQuery }) {
  const router = useRouter();
  const today = todayInVietnam();
  const fromDefault = `${today.slice(0, 7)}-01`;
  const values: QueryValues = { from: fromDefault, to: today, ...readReport(query) };
  const requested = queryValue(query, "view");
  const view = tabs.find(([key]) => key === requested)?.[0] ?? "overview";
  const options = useAdminData<{ plans: { planId: string; name: string }[]; sources: string[] }>(`${dashboard}/options`);
  const href = (changes: QueryValues = {}) => reportUrl("/admin/dashboard", { ...values, view, ...changes });
  function apply(changes: QueryValues) {
    router.replace(reportUrl("/admin/dashboard", { ...withoutSegment(values), view, ...changes }), { scroll: false });
  }
  return (
    <div className="space-y-4">
      <section className={`${adminPanel} space-y-3`} aria-label="Bộ lọc báo cáo">
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">Từ ngày
            <input type="date" className={adminControl} value={values.from} max={values.to}
              onChange={event => { if (event.target.value) apply({ from: event.target.value }); }} />
          </label>
          <label className="grid gap-1 text-sm">Đến ngày
            <input type="date" className={adminControl} value={values.to} min={values.from} max={today}
              onChange={event => { if (event.target.value) apply({ to: event.target.value }); }} />
          </label>
          <label className="grid gap-1 text-sm">Gói thuê bao
            <select className={adminControl} value={values.planId ?? ""} onChange={event => apply({ planId: event.target.value })}>
              <option value="">Tất cả gói</option>
              {options?.data?.plans.map(plan => <option key={plan.planId} value={plan.planId}>{plan.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">Chu kỳ
            <select className={adminControl} value={values.cycle ?? ""} onChange={event => apply({ cycle: event.target.value })}>
              <option value="">Mọi chu kỳ</option>
              {Object.entries(labels).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">Nguồn UTM
            <select className={adminControl} value={values.source ?? ""} onChange={event => apply({ source: event.target.value })}>
              <option value="">Tất cả nguồn</option>
              {options?.data?.sources.map(source => <option key={source} value={source}>{source}</option>)}
            </select>
          </label>
          <Link href={reportUrl("/admin/dashboard", { view })} className={`${adminLink} p-2 text-sm`}>Xóa bộ lọc</Link>
        </div>
        {options?.error ? <ReportStatus response={options} /> : null}
        <p className="text-xs text-[#4B5563]">Ngày báo cáo theo UTC+7.</p>
      </section>
      <nav aria-label="Báo cáo" className="flex flex-wrap gap-2">
        {tabs.map(([id, name]) => <Link key={id} href={href({ view: id })} scroll={false}
          aria-current={view === id ? "page" : undefined}
          className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-semibold aria-current:border-[#6F3B24] aria-current:bg-[#F5EBE4]">{name}</Link>)}
      </nav>
      {view === "overview" && <Overview values={values} />}
      {view === "churn" && <Churn values={values} cycleView={queryValue(query, "groupBy") === "CYCLE"} />}
      {view === "traffic" && <Traffic values={values} />}
      {view === "stock" && <Inventory values={values} />}
      {view === "alerts" && <Alerts values={values} page={queryValue(query, "page")} />}
    </div>
  );
}

type Transition = { changeCount: number; subscriptionCount: number; drilldownFilter: QueryValues };
type Sankey = { nodes: { planVersionId: string; label: string }[]; links: Transition[] };

function Overview({ values }: { values: QueryValues }) {
  const router = useRouter();
  const scope = withoutSegment(values);
  const renewal = useAdminData<{ paidCount: number; recoveredCount: number; failedAttempts: number; totalVnd: number }>(
    reportUrl(`${dashboard}/renewals`, scope));
  const mrr = useAdminData<{ month: string; asOf: string; mrrVnd: number; activeCount: number }[]>(
    reportUrl(`${dashboard}/mrr`, values));
  const transitions = useAdminData<Sankey>(reportUrl(`${dashboard}/plan-transitions`, scope));
  const latest = mrr?.data?.at(-1);
  const selected = values.segmentType === "PLAN_TRANSITION";
  const sankey = transitions?.data;
  const linkedNodes = new Map(sankey?.nodes.map(node => [node.planVersionId, node.label]));
  const links = sankey?.links.map(({ drilldownFilter, changeCount, subscriptionCount }) => ({
    source: `Trước · ${linkedNodes.get(drilldownFilter.fromPlanVersionId ?? "")}`,
    target: `Sau · ${linkedNodes.get(drilldownFilter.toPlanVersionId ?? "")}`,
    value: changeCount, subscriptionCount, drilldownFilter,
  })) ?? [];
  const nodes = [...new Set(links.flatMap(link => [link.source, link.target]))].map(name => ({ name }));
  const drillUrl = (segmentType: string) => reportUrl("/admin/thue-bao", { ...scope, segmentType, via: "dashboard" });
  const selectLink = (filter: QueryValues) => reportUrl("/admin/dashboard", { ...scope, ...filter });
  return (
    <>
      <section className={adminPanel} aria-label="Chỉ số gia hạn">
        <h2 className="mb-3 font-bold">Gia hạn</h2>
        <ReportStatus response={renewal} />
        {renewal?.data && <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div><dt className="text-sm">Kỳ gia hạn đã thanh toán</dt><dd className="text-2xl font-bold">{renewal.data.paidCount}</dd>
            <Link className={`${adminLink} text-sm`} href={drillUrl("RENEWAL_PAID")}>Xem thuê bao đã gia hạn</Link></div>
          <div><dt className="text-sm">Kỳ gia hạn phục hồi sau lần thu lỗi</dt><dd className="text-2xl font-bold">{renewal.data.recoveredCount}</dd>
            <Link className={`${adminLink} text-sm`} href={drillUrl("RENEWAL_RECOVERED")}>Xem thuê bao phục hồi</Link></div>
          <div><dt className="text-sm">Lần thu gia hạn thất bại</dt><dd className="text-2xl font-bold">{renewal.data.failedAttempts}</dd></div>
          <div><dt className="text-sm">Tổng tiền gia hạn đã ghi nhận</dt><dd className="text-2xl font-bold">{formatVnd(renewal.data.totalVnd)}</dd></div>
        </dl>}
      </section>
      <section className={adminPanel}>
        <h2 className="mb-2 font-bold">Sankey chuyển gói</h2>
        <ReportStatus response={transitions} />
        {sankey && !links.length ? <p className="text-sm">Chưa có lượt chuyển gói đã hiệu lực trong khoảng đã chọn.</p> : null}
        {links.length > 0 && <>
          <EChartBox option={{ tooltip: { trigger: "item", renderMode: "richText" },
            series: [{ type: "sankey", data: nodes, links, left: 8, right: 180, label: { width: 160, overflow: "truncate" } }] }}
            onChartClick={point => {
              const edge = point as { dataType?: string; data?: { drilldownFilter?: QueryValues } };
              if (edge.dataType === "edge" && edge.data?.drilldownFilter) router.replace(selectLink(edge.data.drilldownFilter), { scroll: false });
            }} />
          <ul className="space-y-1 text-sm">{links.map(link => <li key={`${link.source}-${link.target}`}>
            <Link className={adminLink} href={selectLink(link.drilldownFilter)} scroll={false}>
              {link.source.slice(8)} → {link.target.slice(6)} · {link.value} lượt, {link.subscriptionCount} thuê bao
            </Link>
          </li>)}</ul>
        </>}
        {selected && <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <Link className={adminLink} href={reportUrl("/admin/thue-bao", { ...values, via: "dashboard" })}>Xem thuê bao trong luồng</Link>
          <Link className={adminLink} href={reportUrl("/admin/don-hang", { ...values, via: "dashboard" })}>Xem đơn trong luồng</Link>
          <Link className={adminLink} href={reportUrl("/admin/dashboard", scope)}>Xóa lọc Sankey</Link>
        </div>}
      </section>
      <section className={adminPanel}>
        <h2 className="mb-2 font-bold">MRR theo tháng {selected ? "· Theo luồng đã chọn" : ""}</h2>
        <ReportStatus response={mrr} />
        {latest && <p className="text-sm">{formatVnd(latest.mrrVnd)} · {latest.activeCount} thuê bao hoạt động đến {formatCalendarDay(latest.asOf)}</p>}
        {mrr?.data && <EChartBox option={{
          tooltip: { trigger: "axis", valueFormatter: value => typeof value === "number" ? formatVnd(value) : "—" },
          grid: { left: 76, right: 20, top: 24, bottom: 32 },
          xAxis: { type: "category", data: mrr.data.map(row => row.month.slice(0, 7)) }, yAxis: { type: "value" },
          series: [{ type: "bar", name: "MRR", data: mrr.data.map(row => row.mrrVnd), itemStyle: { color: "#6F3B24" } }],
        }} />}
      </section>
    </>
  );
}

function Churn({ values, cycleView }: { values: QueryValues; cycleView: boolean }) {
  const scope = withoutSegment(values);
  const response = useAdminData<{ cycle: keyof typeof labels | null; paidPeriodNo: number | null; month: string | null; asOf: string;
    eligibleCount: number; voluntaryCount: number; involuntaryCount: number; churnRate: number | null; pendingCount: number; pausedCount: number }[]>(
    reportUrl(`${dashboard}/churn`, { ...scope, groupBy: cycleView ? "CYCLE" : "PAID_PERIOD" }));
  const rows = response?.data ?? [];
  const label = (row: typeof rows[number]) => row.cycle ? `${row.month?.slice(0, 7)} · ${labels[row.cycle]}` : `Sau kỳ ${row.paidPeriodNo}`;
  return <section className={adminPanel}>
    <h2 className="mb-3 font-bold">Tỷ lệ rời bỏ</h2>
    <div className="flex flex-wrap gap-3 text-sm">
      <Link className={adminLink} href={reportUrl("/admin/dashboard", { ...scope, view: "churn" })}>Theo kỳ đã trả</Link>
      <Link className={adminLink} href={reportUrl("/admin/dashboard", { ...scope, view: "churn", groupBy: "CYCLE" })}>Theo chu kỳ</Link>
    </div>
    <ReportStatus response={response} />
    {response?.data && !rows.length && <p className="mt-3 text-sm">Chưa có nhóm quan sát.</p>}
    {rows.length > 0 && <>
      <EChartBox option={{ tooltip: { trigger: "axis" }, legend: { bottom: 0 }, grid: { bottom: 60, left: 50, right: 18 },
        xAxis: { type: "category", data: rows.map(label) }, yAxis: { type: "value", minInterval: 1 },
        series: [
          { type: "bar", stack: "churn", name: "Hủy tự nguyện", data: rows.map(row => row.voluntaryCount), itemStyle: { color: "#B45309" } },
          { type: "bar", stack: "churn", name: "Tự hủy quá hạn", data: rows.map(row => row.involuntaryCount), itemStyle: { color: "#B91C1C" } },
        ] }} />
      <div className="overflow-x-auto"><table className={table}>
        <thead><tr>{["Nhóm", "Đủ điều kiện", "Hủy tự nguyện", "Tự hủy", "Tỷ lệ", "Chờ đánh giá", "Tạm dừng", "Đến ngày"].map(x => <th key={x}>{x}</th>)}</tr></thead>
        <tbody>{rows.map(row => {
          const cell = (count: number, observation: string) => row.paidPeriodNo && count ? <Link className={adminLink}
            href={reportUrl("/admin/thue-bao", { ...scope, via: "dashboard", segmentType: "CHURN_COHORT",
              paidPeriodNo: String(row.paidPeriodNo), observation })}>{count}</Link> : count;
          return <tr key={label(row)}><th>{label(row)}</th><td>{cell(row.eligibleCount, "ELIGIBLE")}</td>
            <td>{cell(row.voluntaryCount, "VOLUNTARY")}</td><td>{cell(row.involuntaryCount, "INVOLUNTARY")}</td>
            <td>{row.churnRate == null ? "—" : row.churnRate.toLocaleString("vi-VN", { style: "percent", maximumFractionDigits: 1 })}</td>
            <td>{cell(row.pendingCount, "PENDING")}</td><td>{cell(row.pausedCount, "PAUSED")}</td><td>{formatCalendarDay(row.asOf)}</td></tr>;
        })}</tbody>
      </table></div>
    </>}
  </section>;
}

function Traffic({ values }: { values: QueryValues }) {
  const scope = withoutSegment(values);
  const funnel = useAdminData<{ source: string; medium: string | null; campaign: string | null; device: string;
    landingCount: number; quizCount: number; cartCount: number; checkoutCount: number; purchaseCount: number }[]>(
    reportUrl(`${dashboard}/funnel`, scope));
  const cohorts = useAdminData<{ month: string; source: string; medium: string | null; campaign: string | null; costVnd: number | null;
    newCustomers: number; cacVnd: number | null; ltv90Vnd: number | null; cacSampleSize: number; ltvSampleSize: number }[]>(
    reportUrl(`${dashboard}/cac-ltv`, scope));
  const steps = ["Trang đích", "Trắc nghiệm", "Thêm vào giỏ", "Bắt đầu checkout", "Mua hộp đầu"];
  const groups = funnel?.data ?? [];
  const cells = (row: typeof groups[number]) => [row.landingCount, row.quizCount, row.cartCount, row.checkoutCount, row.purchaseCount];
  const sourceLabel = (row: { source: string; medium: string | null; campaign: string | null }) =>
    [row.source, row.medium, row.campaign].filter(Boolean).join(" · ");
  return <>
    <section className={adminPanel}>
      <h2 className="font-bold">Phễu theo phiên</h2>
      <ReportStatus response={funnel} />
      {funnel?.data && !groups.length && <p className="text-sm">Chưa có phiên trong khoảng đã chọn.</p>}
      {groups.length > 0 && <>
        <EChartBox option={{ tooltip: { trigger: "item" }, series: [{ type: "funnel", sort: "none", label: { position: "inside" },
          data: steps.map((name, i) => ({ name, value: groups.reduce((total, row) => total + cells(row)[i], 0) })) }] }} />
        <div className="overflow-x-auto"><table className={table}>
          <thead><tr>{["Nguồn UTM", "Thiết bị", ...steps].map(x => <th key={x}>{x}</th>)}</tr></thead>
          <tbody>{groups.map(row => <tr key={`${sourceLabel(row)}-${row.device}`}>
            <td>{sourceLabel(row)}</td><td>{row.device === "MOBILE" ? "Di động" : row.device === "DESKTOP" ? "Máy tính" : "Chưa rõ"}</td>
            {cells(row).map((value, index) => <td key={steps[index]}>{value}</td>)}
          </tr>)}</tbody>
        </table></div>
      </>}
    </section>
    <section className={adminPanel}>
      <h2 className="mb-2 font-bold">CAC và LTV doanh thu thuần 90 ngày</h2>
      <ReportStatus response={cohorts} />
      {cohorts?.data?.length ? <div className="overflow-x-auto"><table className={table}>
        <thead><tr>{["Tháng", "Nguồn UTM", "Chi phí", "Khách mới", "CAC", "Mẫu CAC", "LTV 90 ngày", "Mẫu LTV"].map(x => <th key={x}>{x}</th>)}</tr></thead>
        <tbody>{cohorts.data.map(row => <tr key={`${row.month}-${sourceLabel(row)}`}><td>{row.month.slice(0, 7)}</td><td>{sourceLabel(row)}</td>
          <td>{row.costVnd == null ? "Chưa nhập" : formatVnd(row.costVnd)}</td><td>{row.newCustomers}</td>
          <td>{row.cacVnd == null ? "—" : formatVnd(Math.round(row.cacVnd))}</td><td>{row.cacSampleSize}</td>
          <td>{row.ltv90Vnd == null ? "Đang tích lũy" : formatVnd(Math.round(row.ltv90Vnd))}</td><td>{row.ltvSampleSize}</td></tr>)}</tbody>
      </table></div> : cohorts?.data && <p className="text-sm">Chưa có nhóm khách hoặc chi phí trong khoảng đã chọn.</p>}
    </section>
  </>;
}

function Inventory({ values }: { values: QueryValues }) {
  const response = useAdminData<{ waitingPeriods: number; items: { code: string; name: string; availableQty: number; issuedQty: number }[] }>(
    reportUrl(`${dashboard}/inventory`, withoutSegment(values)));
  return <section className={adminPanel}>
    <h2 className="mb-2 font-bold">Nhu cầu theo SKU</h2>
    <ReportStatus response={response} />
    {response?.data && <>
      <p className="mb-2 text-sm">Kỳ đang chờ hàng: {response.data.waitingPeriods}. Tồn khả dụng tính tại hiện tại.</p>
      <div className="overflow-x-auto"><table className={table}>
        <thead><tr><th>SKU</th><th>Tên</th><th>Xuất trong kỳ</th><th>Tồn khả dụng</th></tr></thead>
        <tbody>{response.data.items.map(row => <tr key={row.code}><td>{row.code}</td><td>{row.name}</td><td>{row.issuedQty}</td><td>{row.availableQty}</td></tr>)}</tbody>
      </table></div>
    </>}
  </section>;
}

function Alerts({ values, page }: { values: QueryValues; page?: string }) {
  const scope = withoutSegment(values);
  const response = useAdminData<ResultPage<{ alertId: string; kind: string; occurredAt: string; eventCount: number;
    subscriptionId: string | null; orderId: string | null; sequenceNo: number | null; reasonCode: string | null }>>(
    reportUrl(`${dashboard}/alerts`, { from: scope.from, to: scope.to, page }));
  const rows = response?.data;
  return <section className={adminPanel}>
    <h2 className="mb-2 font-bold">Cảnh báo vận hành toàn hệ thống</h2>
    <ReportStatus response={response} />
    {rows && !rows.total && <p className="text-sm">Chưa có cảnh báo trong khoảng đã chọn.</p>}
    {rows && <ul className="divide-y divide-[#E5E7EB] text-sm">{rows.items.map(row => <li key={row.alertId} className="py-3">
      <p className="font-semibold">{alerts[row.kind] ?? row.kind} · {row.eventCount}</p>
      <p>{formatVietnamDateTime(row.occurredAt)} {row.reasonCode && `· ${row.reasonCode}`}</p>
      {row.subscriptionId && <Link className={adminLink} href={reportUrl("/admin/thue-bao", {
        sub: row.subscriptionId, period: row.sequenceNo?.toString(), from: values.from, to: values.to, returnView: "alerts", via: "alert",
      })}>Mở hồ sơ thuê bao</Link>}
    </li>)}</ul>}
    {rows && <nav aria-label="Trang cảnh báo" className="flex gap-3 text-sm">
      {rows.page > 0 && <Link className={adminLink} href={reportUrl("/admin/dashboard", { ...values, view: "alerts", page: String(rows.page - 1) })}>Trang trước</Link>}
      {(rows.page + 1) * rows.size < rows.total && <Link className={adminLink} href={reportUrl("/admin/dashboard", { ...values, view: "alerts", page: String(rows.page + 1) })}>Trang sau</Link>}
    </nav>}
  </section>;
}
