"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { getCheckoutPrice, resolveDemoPayment, useDemoCheckouts } from "@/lib/checkout-demo";
import { formatVnd } from "@/lib/format";
import { useBrowserReady } from "@/lib/session-state";
import { ApiCheckoutResult } from "@/components/ApiCheckoutResult";
import { API_CHECKOUT_ENABLED } from "@/lib/checkout-api";

export default function CheckoutResultPage({ searchParams }: PageProps<"/checkout/result">) {
  const { vnp_TxnRef: txnRef } = use(searchParams);
  const ref = typeof txnRef === "string" ? txnRef : undefined;
  return API_CHECKOUT_ENABLED ? <ApiCheckoutResult key={ref} txnRef={ref} /> : <DemoCheckoutResult txnRef={ref} />;
}

function DemoCheckoutResult({ txnRef }: { txnRef?: string }) {
  const checkouts = useDemoCheckouts();
  const browserReady = useBrowserReady();
  const checkout = checkouts.find((item) => item.attempts.some((attempt) => attempt.txnRef === txnRef));
  const attempt = checkout?.attempts.find((item) => item.txnRef === txnRef);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (attempt?.status !== "FAILED") return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [attempt?.status]);

  const state = attempt?.status;
  const order = attempt?.order;
  const orderHref = order && `/tai-khoan/don-hang/${encodeURIComponent(order.orderId)}`;
  const mayRetry = checkout && now > 0 && now < checkout.expiresAt && checkouts.at(-1) === checkout
    && checkout.attempts.at(-1) === attempt;
  const totalVnd = checkout && getCheckoutPrice(checkout.cart, checkout.address.shippingVnd, checkout.promotionAlreadyUsed).totalVnd;

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs sm:p-8">
          {!attempt && (
            <>
              <h1 className="text-2xl font-bold text-[#1F1B18]">
                {browserReady ? "Không tìm thấy giao dịch" : "Đang đọc kết quả giao dịch"}
              </h1>
              {browserReady && <Link href="/checkout" className="mt-4 inline-block font-semibold text-[#6F3B24] underline">Về checkout</Link>}
            </>
          )}

          {state === "PAID" && order && orderHref && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF3] px-3 py-1 text-xs font-semibold text-[#065F46]">
                <CheckCircle2 className="h-4 w-4" /> Thanh toán thành công
              </span>
              <h1 className="mt-4 text-2xl font-bold text-[#1F1B18]">
                Thanh toán mô phỏng thành công
              </h1>
              <div className="mt-5 grid gap-3 rounded-xl bg-[#FAF7F2] p-4 text-sm tabular-nums sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#6E6660]">Mã đơn giao</p>
                  <p className="font-bold text-[#1F1B18]">{order.orderNo} (Kỳ #{order.sequenceNo})</p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6660]">Mã giao dịch VNPAY</p>
                  <p className="break-all font-bold text-[#1F1B18]">{order.txnRef}</p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6660]">Tổng đã thanh toán</p>
                  <p className="font-bold text-[#6F3B24]">{formatVnd(order.totalVnd)}</p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6660]">Ngày giao dự kiến</p>
                  <p className="font-bold text-[#1F1B18]">{order.promisedDeliveryOn}</p>
                </div>
              </div>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={orderHref}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#6F3B24] px-5 text-sm font-semibold text-white hover:bg-[#552B19]"
                >
                  Mở đơn {order.orderNo}
                </Link>
                <Link
                  href={`${orderHref}?pdf=1#chung-tu`}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#6F3B24] bg-[#F5EBE4] px-5 text-sm font-semibold text-[#552B19]"
                >
                  Xem / Tải PDF chứng từ {order.documentNo}
                </Link>
              </div>
            </>
          )}

          {state === "VERIFYING" && attempt && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1E40AF]">
                <Loader2 className="h-4 w-4 animate-spin" /> Đang xác minh
              </span>
              <h1 className="mt-4 text-2xl font-bold text-[#1F1B18]">
                Đang chờ xác nhận thanh toán từ VNPAY...
              </h1>
              <p className="mt-2 text-sm text-[#57504B]">
                Lượt thanh toán VNPAY Sandbox đang được mô phỏng. Khi chưa có kết quả IPN,
                phiên checkout khóa thao tác tạo lần thu mới.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {([
                  ["PAID", "Mô phỏng IPN thành công"],
                  ["FAILED", "Mô phỏng thanh toán thất bại"],
                  ["LATE_SUCCESS", "Mô phỏng tiền đến muộn"],
                ] as const).map(([outcome, label]) => (
                  <button key={outcome} type="button" onClick={() => resolveDemoPayment(attempt.txnRef, outcome)}
                    className="min-h-[44px] rounded-xl border border-[#D1D5DB] px-4 text-sm font-semibold text-[#1F1B18] hover:bg-[#FAF7F2]">
                    {label}
                  </button>
                ))}
              </div>
            </>
          )}

          {state === "FAILED" && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
                <AlertCircle className="h-4 w-4" /> Thanh toán chưa thành công
              </span>
              <h1 className="mt-4 text-2xl font-bold text-[#1F1B18]">
                Giao dịch không thành công
              </h1>
              <p className="mt-2 text-sm text-[#57504B]">
                {mayRetry ? "Phiên giữ hàng còn hạn. Bạn có thể quay lại thử thanh toán lần nữa."
                  : "Mở checkout để xem trạng thái phiên giữ hàng."}
              </p>
              <Link
                href="/checkout"
                className="mt-6 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#991B1B] px-5 text-sm font-semibold text-white"
              >
                {mayRetry ? "Thử lại thanh toán" : "Về checkout"}
              </Link>
            </>
          )}

          {state === "NEEDS_REVIEW" && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-xs font-semibold text-[#92400E]">
                <ShieldAlert className="h-4 w-4" /> Cần đối soát
              </span>
              <h1 className="mt-4 text-2xl font-bold text-[#1F1B18]">
                Đã ghi nhận khoản thu sau khi phiên giữ hàng hết hạn
              </h1>
              <p className="mt-2 text-sm text-[#57504B]">
                Giao dịch <strong className="break-all">{attempt?.txnRef}</strong> ({formatVnd(totalVnd ?? 0)})
                đang chờ quyết định giao bù hoặc hoàn tiền. Thao tác thu lại đã bị khóa.
              </p>
              <button
                type="button"
                disabled
                className="mt-6 inline-flex min-h-[46px] cursor-not-allowed items-center justify-center rounded-xl bg-[#E5E7EB] px-5 text-sm font-semibold text-[#6B7280]"
              >
                Đã khóa thanh toán lại
              </button>
            </>
          )}
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
