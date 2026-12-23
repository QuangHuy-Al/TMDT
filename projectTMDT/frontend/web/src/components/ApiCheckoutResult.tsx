"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { apiRequest, ApiClientError } from "@/lib/api";
import { errorMessage, formatCalendarDay, invoiceHref } from "@/lib/checkout-api";
import type { ApiPaymentStatus } from "@/lib/checkout-api";
import { formatVnd } from "@/lib/format";

export function ApiCheckoutResult({ txnRef }: { txnRef?: string }) {
  const [result, setResult] = useState<ApiPaymentStatus>();
  const [error, setError] = useState<ApiClientError | Error>();
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!txnRef) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const until = Date.now() + 90_000;
    const path = `/api/v1/payments/vnpay/${encodeURIComponent(txnRef)}/status`;
    async function check() {
      try {
        const updated = await apiRequest<ApiPaymentStatus>(path);
        if (!active) return;
        setError(undefined);
        setResult(updated);
        if ((updated.status === "PENDING" || updated.status === "VERIFYING") && Date.now() < until) {
          timer = setTimeout(check, 1800);
        }
      } catch (failure) {
        if (active) setError(failure instanceof Error ? failure : new Error("Không đọc được trạng thái thanh toán."));
      }
    }
    void check();
    return () => { active = false; clearTimeout(timer); };
  }, [txnRef, reload]);

  const waiting = result?.status === "PENDING" || result?.status === "VERIFYING";
  const signedOut = error instanceof ApiClientError && error.status === 401;
  const orderHref = result?.orderId && `/tai-khoan/don-hang/${result.orderId}`;
  const title = !txnRef ? "Thiếu mã giao dịch" : error ? "Không đọc được kết quả thanh toán"
    : result?.status === "PAID" ? "Thanh toán thành công"
    : result?.status === "NEEDS_REVIEW" ? "Cần đối soát"
    : result?.status === "FAILED" ? "Thanh toán thất bại"
    : result?.status === "EXPIRED" ? "Phiên checkout đã hết hạn" : "Đang xác minh";
  const linkStyle = "inline-flex min-h-11 items-center rounded-xl border border-[#6F3B24] px-4 text-sm font-semibold text-[#552B19]";

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <section className="space-y-4 rounded-2xl border border-[#E5E0D8] bg-white p-6" aria-live="polite">
          <h1 className="text-2xl font-bold">{title}</h1>
          {txnRef && <p className="break-all text-sm">Mã giao dịch {txnRef}</p>}
          {error && <p role="alert" className="text-sm text-[#991B1B]">{errorMessage(error)}</p>}
          {result && !error && <p className="text-sm">Số tiền {formatVnd(result.totalVnd)}</p>}
          {waiting && !error && <p className="text-sm">Đang chờ thông báo xác nhận từ VNPAY.</p>}
          {result?.status === "NEEDS_REVIEW" && !error && <p className="text-sm">Khoản thu đang được đối soát. Thao tác thanh toán lại đã bị khóa.</p>}
          {result?.status === "PAID" && !error && orderHref && result.orderId && <>
            {result.promisedDeliveryOn && <p className="text-sm">Giao dự kiến {formatCalendarDay(result.promisedDeliveryOn)}</p>}
            <div className="flex flex-wrap gap-2">
              <Link className={linkStyle} href={orderHref}>Mở đơn giao</Link>
              <a className={linkStyle} href={invoiceHref(result.orderId)}>Tải PDF chứng từ</a>
              <Link className={linkStyle} href={`/tai-khoan?subscriptionId=${result.subscriptionId}`}>Xem lịch sử thuê bao</Link>
            </div>
          </>}
          {(waiting || error) && !signedOut && txnRef &&
            <button type="button" className={linkStyle} onClick={() => setReload((count) => count + 1)}>Kiểm tra lại trạng thái</button>}
          {(signedOut || !txnRef || result?.status === "FAILED" || result?.status === "EXPIRED") &&
            <Link className={linkStyle} href="/checkout">{signedOut ? "Đăng nhập lại tại checkout" : "Về checkout"}</Link>}
        </section>
      </main>
      <StoreFooter />
    </div>
  );
}
