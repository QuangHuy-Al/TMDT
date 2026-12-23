"use client";

import Link from "next/link";
import { AdminShell } from "./AdminShell";
import { AdminApiAccess, adminLink, adminPanel, ReportStatus } from "./AdminApiAccess";
import { StatusBadge } from "./StatusBadge";
import {
  admin, dashboard, queryValue, readReport, reportUrl, useAdminData, withoutSegment, type AdminQuery, type AdminOrder,
  type AdminSubscription, type PeriodDetail, type AdminPeriod, type OrderDetail, type QueryValues, type ResultPage,
} from "@/lib/admin-api";
import { formatCalendarDay, formatVietnamDateTime, UUID_PATTERN } from "@/lib/checkout-api";
import { formatCycle, formatVnd } from "@/lib/format";

const table = "w-full text-left text-sm [&_th]:p-2 [&_td]:p-2 [&_thead]:bg-[#F9FAFB] [&_tbody_tr]:border-t [&_tbody_tr]:border-[#E5E7EB]";
const segments: Record<string, string> = { PLAN_TRANSITION: "Luồng chuyển gói", CHURN_COHORT: "Nhóm quan sát rời bỏ",
  RENEWAL_PAID: "Các kỳ gia hạn đã thanh toán", RENEWAL_RECOVERED: "Các kỳ gia hạn phục hồi" };
const attemptNames: Record<string, string> = { D0: "D0", D2: "D+2", D5: "D+5", CHECKOUT: "VNPAY", MANUAL: "Thử thủ công" };
const attemptStatuses: Record<string, string> = { CREATED: "Đã tạo", PENDING: "Đang chờ", VERIFYING: "Đang xác minh",
  FAILED: "Thất bại", SUCCEEDED: "Thành công" };
const skipReasons: Record<string, string> = { SUBSCRIPTION_PAUSED: "Thuê bao đang tạm dừng", RESUME_NOTICE_WINDOW: "Chưa đủ thời gian báo trước",
  PREVIOUS_PERIOD_PAST_DUE: "Kỳ trước đang quá hạn", PREVIOUS_PERIOD_UNRESOLVED: "Kỳ trước chưa xử lý xong",
  PREVIOUS_BOX_NOT_DELIVERED: "Hộp trước chưa giao", PREVIOUS_BOX_DELIVERED_LATE: "Khoảng cách giao chưa đủ 7 ngày" };

function idFrom(query: AdminQuery, key: string) {
  const value = queryValue(query, key);
  return value && UUID_PATTERN.test(value) ? value : undefined;
}

function navigator(query: AdminQuery) {
  const scope = readReport(query);
  const common = { ...scope, via: queryValue(query, "via"), returnView: queryValue(query, "returnView") };
  const backView = common.returnView ?? (scope.segmentType === "CHURN_COHORT" ? "churn" : undefined);
  return { scope, common, back: reportUrl("/admin/dashboard", {
    ...(scope.segmentType === "PLAN_TRANSITION" ? scope : withoutSegment(scope)), view: backView,
  }) };
}

function Pagination({ result, href }: { result: ResultPage<unknown>; href: (page: number) => string }) {
  if (result.page === 0 && result.total <= result.size) return null;
  return <nav className="mt-3 flex gap-3 text-sm" aria-label="Phân trang">
    {result.page > 0 && <Link className={adminLink} href={href(result.page - 1)}>Trang trước</Link>}
    {(result.page + 1) * result.size < result.total && <Link className={adminLink} href={href(result.page + 1)}>Trang sau</Link>}
  </nav>;
}

export function ApiAdminSubscriptions({ query }: { query: AdminQuery }) {
  return <AdminShell title="Thuê bao & Kỳ"><AdminApiAccess><Subscriptions query={query} /></AdminApiAccess></AdminShell>;
}

function Subscriptions({ query }: { query: AdminQuery }) {
  const { scope, common, back } = navigator(query);
  const sub = idFrom(query, "sub");
  const page = queryValue(query, "page");
  const sequence = queryValue(query, "period");
  const endpoint = scope.segmentType ? `${dashboard}/drill-down/subscriptions` : `${admin}/subscriptions`;
  const response = useAdminData<ResultPage<AdminSubscription>>(reportUrl(endpoint, { ...scope, page }));
  return (
    <div className="space-y-4">
      <section className={adminPanel}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">{scope.segmentType ? segments[scope.segmentType] ?? "Phân đoạn thuê bao" : "Danh sách thuê bao"}</h2>
          <Link href={back} className={`${adminLink} text-sm`}>Về dashboard</Link>
        </div>
        <ReportStatus response={response} />
        {response?.data && <>
          <p className="mb-2 text-sm">{response.data.total} thuê bao</p>
          {response.data.total > 0 && <div className="overflow-x-auto"><table className={table}>
            <thead><tr><th>Mã thuê bao</th><th>Gói</th><th>Chu kỳ</th><th>Trạng thái</th><th>Mốc báo cáo</th><th>Hồ sơ</th></tr></thead>
            <tbody>{response.data.items.map(item => <tr key={item.subscriptionId}>
              <td className="break-all">{item.subscriptionId}</td><td>{item.planName}</td><td>{formatCycle(item.cycle)}</td>
              <td><StatusBadge status={item.status} /></td>
              <td>{item.segmentAt || item.activatedAt ? formatVietnamDateTime((item.segmentAt ?? item.activatedAt)!) : "—"}</td>
              <td><Link className={adminLink} href={reportUrl("/admin/thue-bao", { ...common, page, sub: item.subscriptionId }) + "#ho-so-thue-bao"}>Mở thuê bao</Link></td>
            </tr>)}</tbody>
          </table></div>}
          <Pagination result={response.data} href={target => reportUrl("/admin/thue-bao", { ...common, page: String(target) })} />
        </>}
      </section>
      {sub && <SubscriptionHistory sub={sub} sequence={sequence} periodsPage={queryValue(query, "periodsPage")} common={{ ...common, page }} />}
    </div>
  );
}

function SubscriptionHistory({ sub, sequence, periodsPage, common }: {
  sub: string; sequence?: string; periodsPage?: string; common: QueryValues;
}) {
  const root = `${admin}/subscriptions/${sub}`;
  const profile = useAdminData<AdminSubscription>(root);
  const periods = useAdminData<ResultPage<AdminPeriod>>(reportUrl(`${root}/periods`, { page: periodsPage }));
  const selected = sequence && /^[1-9]\d*$/.test(sequence) ? sequence : undefined;
  const detail = useAdminData<PeriodDetail>(selected ? `${root}/periods/${selected}` : null);
  const orderUrl = (order?: string) => reportUrl("/admin/don-hang", { ...common, page: undefined, sub, order, period: selected });
  const subscriptionUrl = (extra: QueryValues) => reportUrl("/admin/thue-bao", { ...common, sub, periodsPage, ...extra });
  return <section id="ho-so-thue-bao" className={`${adminPanel} space-y-3`}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-bold">Hồ sơ thuê bao</h2>
      <Link className={`${adminLink} text-sm`} href={orderUrl()}>Đơn giao của thuê bao{common.segmentType ? " trong phân đoạn" : ""}</Link>
    </div>
    <ReportStatus response={profile} />
    {profile?.data && <>
      <p className="break-all text-sm">{profile.data.subscriptionId}</p>
      <p className="text-sm">{profile.data.planName} · {formatCycle(profile.data.cycle)} · {profile.data.paidPeriodCount} kỳ đã thanh toán</p>
      <StatusBadge status={profile.data.status} />
      {profile.data.nextCutoffAt && <p className="text-sm">Chốt kỳ kế tiếp {formatVietnamDateTime(profile.data.nextCutoffAt)}</p>}
    </>}
    <ReportStatus response={periods} />
    {periods?.data && <>
      <div className="overflow-x-auto"><table className={table}>
        <thead><tr><th>Kỳ</th><th>Trạng thái</th><th>Giao dự kiến</th><th>Tổng tiền</th><th>Đơn giao</th></tr></thead>
        <tbody>{periods.data.items.map(period => <tr key={period.periodId}>
          <td><Link className={adminLink} href={subscriptionUrl({ period: String(period.sequenceNo) }) + "#chi-tiet-ky"}>
            Kỳ #{period.sequenceNo} · {period.kind === "INITIAL" ? "Hộp đầu" : "Gia hạn"}
          </Link></td>
          <td><StatusBadge status={period.status} />{period.skipReason && <p className="mt-1">{skipReasons[period.skipReason] ?? period.skipReason}</p>}</td>
          <td>{formatCalendarDay(period.scheduledDeliveryOn)}</td><td>{formatVnd(period.totalVnd)}</td>
          <td className="break-all">{period.orderNo ?? "—"}</td>
        </tr>)}</tbody>
      </table></div>
      <Pagination result={periods.data} href={target => subscriptionUrl({ periodsPage: String(target) }) + "#ho-so-thue-bao"} />
    </>}
    {selected && <section id="chi-tiet-ky" aria-label={`Chi tiết kỳ #${selected}`} className="space-y-3 rounded-xl border border-[#E5E7EB] p-4">
      <h3 className="font-bold">Chi tiết kỳ #{selected}</h3>
      <ReportStatus response={detail} />
      {detail?.data && <>
        <p className="text-sm">{detail.data.planName} · {formatVnd(detail.data.totalVnd)}</p>
        {detail.data.pastDueUntil && <p className="text-sm">Hạn quá hạn {formatVietnamDateTime(detail.data.pastDueUntil)}</p>}
        {detail.data.attempts.length > 0 && <div className="overflow-x-auto"><table className={table}>
          <thead><tr><th>Lần thu</th><th>Thời điểm</th><th>Kết quả</th><th>Số tiền</th></tr></thead>
          <tbody>{detail.data.attempts.map(attempt => <tr key={attempt.attemptId}>
            <td>{attemptNames[attempt.autoSlot ?? attempt.trigger] ?? `Lần ${attempt.attemptNo}`}</td>
            <td>{formatVietnamDateTime(attempt.startedAt)}</td>
            <td>{attemptStatuses[attempt.status] ?? attempt.status}{attempt.attemptId === detail.data?.appliedAttemptId && " · Đã ghi nhận tiền"}
              {attempt.failureCode && <p className="text-xs text-[#6B7280]">{attempt.failureCode}</p>}
              {attempt.reviewState === "PENDING" && <p>Cần đối soát</p>}</td>
            <td>{formatVnd(attempt.expectedAmountVnd)}</td>
          </tr>)}</tbody>
        </table></div>}
        {detail.data.orderId ? <Link className={`${adminLink} inline-block text-sm`} href={orderUrl(detail.data.orderId) + "#chi-tiet-don"}>
          Mở đơn giao
        </Link> : <p className="text-sm">{detail.data.noOrderReason === "SKIPPED" ? "Kỳ bỏ qua." : "Chưa có đơn giao."}</p>}
      </>}
    </section>}
  </section>;
}

export function ApiAdminOrders({ query }: { query: AdminQuery }) {
  return <AdminShell title="Đơn giao hàng"><AdminApiAccess><Orders query={query} /></AdminApiAccess></AdminShell>;
}

function Orders({ query }: { query: AdminQuery }) {
  const { scope, common, back } = navigator(query);
  const sub = idFrom(query, "sub");
  const order = idFrom(query, "order");
  const page = queryValue(query, "page");
  const period = queryValue(query, "period");
  const isReport = !!scope.segmentType || common.via === "dashboard";
  const endpoint = isReport ? `${dashboard}/drill-down/orders` : `${admin}/orders`;
  const rows = useAdminData<ResultPage<AdminOrder>>(reportUrl(endpoint, { ...scope, subscriptionId: sub, page }));
  const detail = useAdminData<OrderDetail>(order ? `${admin}/orders/${order}` : null);
  const subscriptionUrl = (id: string, sequence = period) => reportUrl("/admin/thue-bao", { ...common, sub: id, period: sequence });
  const href = (extra: QueryValues) => reportUrl("/admin/don-hang", { ...common, sub, period, page, ...extra });
  return <div className="space-y-4">
    <section className={adminPanel}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">{scope.segmentType ? segments[scope.segmentType] ?? "Đơn trong phân đoạn" : "Danh sách đơn giao"}</h2>
        <div className="flex flex-wrap gap-3 text-sm">
          {sub && <Link className={adminLink} href={subscriptionUrl(sub) + (period ? "#chi-tiet-ky" : "#ho-so-thue-bao")}>Về hồ sơ thuê bao</Link>}
          <Link className={adminLink} href={back}>Về dashboard</Link>
        </div>
      </div>
      <ReportStatus response={rows} />
      {rows?.data && <>
        <p className="mb-2 text-sm">{rows.data.total} đơn giao</p>
        {rows.data.total > 0 && <div className="overflow-x-auto"><table className={table} aria-label="Đơn giao đã thanh toán">
          <thead><tr><th>Mã đơn</th><th>Kỳ</th><th>Ghi nhận tiền</th><th>Tổng tiền</th><th>Trạng thái</th></tr></thead>
          <tbody>{rows.data.items.map(item => <tr key={item.orderId}>
            <td className="break-all"><Link className={adminLink} href={href({ order: item.orderId }) + "#chi-tiet-don"}>{item.orderNo}</Link></td>
            <td>#{item.sequenceNo} · {item.kind === "INITIAL" ? "Hộp đầu" : "Gia hạn"}</td>
            <td>{formatVietnamDateTime(item.appliedAt)}</td><td>{formatVnd(item.totalVnd)}</td><td><StatusBadge status={item.status} /></td>
          </tr>)}</tbody>
        </table></div>}
        <Pagination result={rows.data} href={target => href({ page: String(target) })} />
      </>}
    </section>
    {order && <section id="chi-tiet-don" aria-label="Chi tiết đơn giao" className={`${adminPanel} space-y-3`}>
      <h2 className="break-all font-bold">{detail?.data ? `Đơn giao ${detail.data.orderNo}` : "Chi tiết đơn giao"}</h2>
      <ReportStatus response={detail} />
      {detail?.data && <>
        <StatusBadge status={detail.data.status} />
        <p className="text-sm">{detail.data.planName} · Giao dự kiến {formatCalendarDay(detail.data.promisedDeliveryOn)}</p>
        <p className="text-sm">Ghi nhận tiền {formatVietnamDateTime(detail.data.appliedAt)}</p>
        <p className="text-sm">Tổng tiền {formatVnd(detail.data.totalVnd)}</p>
        {detail.data.documentNo && <p className="break-all text-sm">Chứng từ {detail.data.documentNo}</p>}
        <ul className="list-inside list-disc text-sm">{detail.data.items.map(item => <li key={item.name}>{item.name} × {item.quantity}</li>)}</ul>
        <Link className={`${adminLink} text-sm`} href={subscriptionUrl(detail.data.subscriptionId, String(detail.data.sequenceNo)) + "#chi-tiet-ky"}>
          Xem kỳ #{detail.data.sequenceNo} của thuê bao
        </Link>
      </>}
    </section>}
  </div>;
}
