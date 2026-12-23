"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { StatusBadge } from "@/components/StatusBadge";
import { apiRequest, ApiClientError } from "@/lib/api";
import { errorMessage, formatCalendarDay, formatVietnamDateTime, invoiceHref } from "@/lib/checkout-api";
import { formatCycle, formatVnd } from "@/lib/format";
import type { BillingCycle, DeliveryStatus, PeriodStatus, SubscriptionStatus } from "@/types/d1";

type Scenario = "SUCCESS" | "RECOVER_ON_RETRY" | "DECLINE";
type Slot = "D0" | "D2" | "D5";
type Action = Slot | "FINAL_CHECK" | "MANUAL" | "PAST_DUE_END";
type Subscription = {
  subscriptionId: string;
  planName: string;
  cycle: BillingCycle;
  status: SubscriptionStatus;
  recurringBoxVnd: number;
  nextDeliveryOn: string | null;
  nextCutoffAt: string | null;
  paymentMethodStatus: "ACTIVE" | "REVOKED" | null;
  paymentScenario: Scenario | null;
};
type Summary = {
  periodId: string;
  sequenceNo: number;
  status: PeriodStatus;
  kind: "INITIAL" | "RENEWAL";
  scheduledDeliveryOn: string;
  cutoffAt: string;
  skipReason: string | null;
  totalVnd: number;
  orderStatus: DeliveryStatus | null;
};
type Period = {
  period: Summary;
  nextActionAt: string | null;
  nextActionType: Action | null;
  pastDueUntil: string | null;
  retryAllowed: boolean;
  retryBlockedReason: string | null;
  attempts: {
    attemptId: string;
    autoSlot: Slot | null;
    trigger: "CHECKOUT" | "AUTO" | "MANUAL";
    startedAt: string;
    status: "CREATED" | "PENDING" | "VERIFYING" | "FAILED" | "SUCCEEDED";
    reviewState: "PENDING" | "ACCEPTED" | "REFUND_PENDING" | "REFUNDED" | null;
  }[];
  orderId: string | null;
  appliedAttemptId: string | null;
  documentNo: string | null;
  promisedDeliveryOn: string | null;
};
type Page = { items: Summary[]; hasNext: boolean };

const base = "/api/v1/subscriptions";
const card = "rounded-2xl border border-[#E5E0D8] bg-white p-5 sm:p-6";
const button = "inline-flex min-h-11 items-center rounded-xl border border-[#6F3B24] px-3 text-sm font-semibold text-[#552B19] disabled:opacity-50";
const slotLabels: Record<Slot, string> = { D0: "D0", D2: "D+2", D5: "D+5" };
const actionLabels: Record<Action, string> = {
  ...slotLabels, FINAL_CHECK: "Kiểm tra lại kết quả thu", MANUAL: "Lần thử theo yêu cầu", PAST_DUE_END: "Kiểm tra hết hạn",
};
const attemptLabels = {
  CREATED: "Đã xếp lịch", PENDING: "Đang chờ xác nhận", VERIFYING: "Đang xác minh",
  FAILED: "Thất bại", SUCCEEDED: "Thành công",
};
const scenarios: Record<Scenario, string> = {
  SUCCESS: "Thu thành công", RECOVER_ON_RETRY: "Thành công ở lần thử thứ hai", DECLINE: "Luôn từ chối",
};
const skipReasons: Record<string, string> = {
  SUBSCRIPTION_PAUSED: "Thuê bao đang tạm dừng.",
  RESUME_NOTICE_WINDOW: "Thời gian từ lúc tiếp tục đến mốc chốt chưa đủ ba ngày.",
  PREVIOUS_PERIOD_PAST_DUE: "Kỳ trước đang quá hạn.",
  PREVIOUS_PERIOD_UNRESOLVED: "Kỳ trước còn chờ hàng, thanh toán hoặc đối soát.",
  PREVIOUS_BOX_NOT_DELIVERED: "Hộp trước chưa giao xong vào mốc chốt.",
  PREVIOUS_BOX_DELIVERED_LATE: "Ngày giao dự kiến cách ngày giao hộp trước dưới bảy ngày.",
};

export function ApiSubscriptionHistory({ selectedId }: { selectedId?: string }) {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>();
  const [error, setError] = useState<unknown>();

  useEffect(() => {
    let active = true;
    apiRequest<Subscription[]>(base).then(
      (data) => { if (active) setSubscriptions(data); },
      (failure: unknown) => { if (active) setError(failure); },
    );
    return () => { active = false; };
  }, []);

  const selected = selectedId ? subscriptions?.find((item) => item.subscriptionId === selectedId) : subscriptions?.[0];
  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-4xl space-y-5 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-[#1F1B18]">Lịch sử thuê bao</h1>
        {error ? (
          <div className={card}>
            <p role="alert">{error instanceof ApiClientError && error.status === 401 ? "Đăng nhập để xem lịch sử thuê bao." : errorMessage(error)}</p>
            {error instanceof ApiClientError && error.status === 401 &&
              <Link href="/checkout" className={`mt-3 ${button}`}>Đến trang đăng nhập</Link>}
          </div>
        ) : !subscriptions ? <p role="status">Đang tải thuê bao…</p>
          : subscriptions.length === 0 ? <p className={card}>Bạn chưa có thuê bao đã kích hoạt.</p>
          : !selected ? <p role="alert" className={card}>Không tìm thấy thuê bao. <Link href="/tai-khoan" className="underline">Xem thuê bao của tôi</Link></p>
          : <>
              {subscriptions.length > 1 && (
                <nav aria-label="Chọn thuê bao" className="flex flex-wrap gap-2">
                  {subscriptions.map((item, index) => (
                    <Link key={item.subscriptionId} className={`${button} aria-current:bg-[#F3E9DF]`}
                      aria-current={item.subscriptionId === selected.subscriptionId ? "page" : undefined}
                      href={`/tai-khoan?subscriptionId=${item.subscriptionId}`}>{item.planName} · Thuê bao {index + 1}</Link>
                  ))}
                </nav>
              )}
              <History key={selected.subscriptionId} subscription={selected} />
            </>}
      </main>
      <StoreFooter />
    </div>
  );
}

function History({ subscription }: { subscription: Subscription }) {
  const [current, setCurrent] = useState(subscription);
  const [page, setPage] = useState(0);
  const [loaded, setLoaded] = useState<{ page: number; periods: Period[]; hasNext: boolean }>();
  const [loadError, setLoadError] = useState("");
  const [revision, refresh] = useState(0);
  const [newScenario, setNewScenario] = useState<Scenario | "">("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const path = `${base}/${subscription.subscriptionId}`;

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      try {
        if (document.visibilityState !== "hidden") {
          const [data, response] = await Promise.all([
            apiRequest<Subscription>(path), apiRequest<Page>(`${path}/periods?page=${page}`),
          ]);
          const periods = await Promise.all(response.items.map(({ sequenceNo }) =>
            apiRequest<Period>(`${path}/periods/${sequenceNo}`)));
          if (!active) return;
          setCurrent(data);
          setLoaded({ page, periods, hasNext: response.hasNext });
          setLoadError("");
        }
      } catch (failure) {
        if (active) setLoadError(errorMessage(failure));
      } finally {
        if (active) timer = setTimeout(check, 3000);
      }
    }
    void check();
    return () => { active = false; clearTimeout(timer); };
  }, [path, page, revision]);

  async function submit(endpoint: string, message: string, body?: unknown) {
    setBusy(true);
    setNotice("");
    try {
      await apiRequest(endpoint, { method: "POST", body, idempotent: true });
      setNotice(message);
      setNewScenario("");
      refresh((value) => value + 1);
    } catch (failure) {
      setNotice(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <section className={`${card} space-y-3`} aria-label="Thông tin thuê bao">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{current.planName}</h2>
          <StatusBadge status={current.status} />
        </div>
        <p className="text-sm">{formatCycle(current.cycle)} · {formatVnd(current.recurringBoxVnd)} mỗi hộp, cộng phí giao</p>
        {current.nextDeliveryOn && <p className="text-sm">Ngày giao kỳ kế tiếp {formatCalendarDay(current.nextDeliveryOn)}</p>}
        {current.nextCutoffAt && <p className="text-sm">Chốt kỳ kế tiếp {formatVietnamDateTime(current.nextCutoffAt)}</p>}
        {current.paymentMethodStatus === "ACTIVE" && current.paymentScenario && (
          <details className="border-t border-[#E5E0D8] pt-3 text-sm">
            <summary className="cursor-pointer font-semibold">Phương thức gia hạn mô phỏng</summary>
            <p className="my-2">Đang dùng · {scenarios[current.paymentScenario]}</p>
            {current.status !== "CANCELLED" && (
              <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
                event.preventDefault();
                if (newScenario) void submit(`${path}/payment-methods`, "Đã lưu phương thức gia hạn mới.", { scenario: newScenario });
              }}>
                <label className="flex flex-col gap-1">
                  Kịch bản mới
                  <select className="min-h-11 rounded-xl border border-[#E5E0D8] px-2" value={newScenario}
                    onChange={(event) => setNewScenario(event.target.value as Scenario | "")}>
                    <option value="">Chọn kịch bản</option>
                    {Object.entries(scenarios).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </label>
                <button type="submit" disabled={busy || !newScenario} className={button}>Xác nhận đổi phương thức</button>
              </form>
            )}
          </details>
        )}
        {notice && <p role="status" className="text-sm">{notice}</p>}
      </section>
      <section aria-label="Các kỳ thuê bao" className="space-y-3">
        <h2 className="text-lg font-bold">Các kỳ thuê bao</h2>
        {loadError && <p role="alert" className="text-sm text-[#991B1B]">{loadError}</p>}
        {loaded?.page !== page ? <p role="status">Đang tải các kỳ…</p> : (
          <>
            {loaded.periods.map((detail) => <PeriodCard key={detail.period.periodId} detail={detail} busy={busy}
              retry={() => void submit(`${path}/periods/${detail.period.sequenceNo}/retry`, "Đã xếp lịch thử lại thanh toán.")} />)}
            {(page > 0 || loaded.hasNext) && (
              <nav aria-label="Trang lịch sử thuê bao" className="flex flex-wrap gap-2">
                <button className={button} type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>Trang trước</button>
                <button className={button} type="button" disabled={!loaded.hasNext} onClick={() => setPage(page + 1)}>Trang sau</button>
              </nav>
            )}
          </>
        )}
      </section>
    </>
  );
}

function PeriodCard({ detail, busy, retry }: { detail: Period; busy: boolean; retry: () => void }) {
  const { period, attempts } = detail;
  const title = `Kỳ #${period.sequenceNo} · ${period.kind === "INITIAL" ? "Hộp đầu" : "Gia hạn"}`;
  return (
    <article aria-label={title} className={`${card} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">{title}</h3>
        <StatusBadge status={period.status} />
      </div>
      <p className="text-sm">Giao dự kiến {formatCalendarDay(detail.promisedDeliveryOn ?? period.scheduledDeliveryOn)}</p>
      {period.skipReason && <p className="text-sm">{skipReasons[period.skipReason] ?? "Kỳ này đã được bỏ qua tại mốc chốt."} Chốt {formatVietnamDateTime(period.cutoffAt)}.</p>}
      {period.status !== "SKIPPED" && <p className="text-sm">Tổng tiền {formatVnd(period.totalVnd)}</p>}
      {detail.pastDueUntil && period.status === "PAST_DUE" && (
        <p className="rounded-xl bg-[#FEF2F2] p-3 text-sm text-[#991B1B]">
          Hạn thanh toán {formatVietnamDateTime(detail.pastDueUntil)}.
          {(detail.retryBlockedReason === "PAYMENT_VERIFYING" || detail.retryBlockedReason === "PAYMENT_REVIEW_PENDING") &&
            " Thuê bao chờ đối soát xong trước khi tự hủy."}
        </p>
      )}
      {detail.nextActionType && detail.nextActionAt && (
        <p className="text-sm">{actionLabels[detail.nextActionType]} dự kiến {formatVietnamDateTime(detail.nextActionAt)}</p>
      )}
      {attempts.length > 0 && (
        <ul aria-label="Các lần thu" className="divide-y divide-[#E5E0D8] rounded-xl border border-[#E5E0D8] text-sm">
          {attempts.map((attempt) => (
            <li key={attempt.attemptId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-3 py-2">
              <span className={attempt.status === "FAILED" ? "font-semibold text-[#991B1B]" : "font-semibold"}>
                {attempt.autoSlot ? slotLabels[attempt.autoSlot] : attempt.trigger === "CHECKOUT" ? "VNPAY" : "Thử thủ công"} · {attemptLabels[attempt.status]}
                {attempt.attemptId === detail.appliedAttemptId && " · Đã ghi nhận tiền"}
                {attempt.reviewState === "PENDING" && " · Cần đối soát"}
              </span>
              <time dateTime={attempt.startedAt} className="text-[#57504B]">{formatVietnamDateTime(attempt.startedAt)}</time>
            </li>
          ))}
        </ul>
      )}
      {detail.retryAllowed && <button type="button" disabled={busy} className={button} onClick={retry}>Thử lại thanh toán</button>}
      {detail.orderId && (
        <div className="flex flex-wrap items-center gap-2">
          <Link className={button} href={`/tai-khoan/don-hang/${detail.orderId}`}>Mở đơn giao</Link>
          <a className={button} href={invoiceHref(detail.orderId)}>Tải PDF chứng từ</a>
          {period.orderStatus && <StatusBadge status={period.orderStatus} />}
        </div>
      )}
    </article>
  );
}
