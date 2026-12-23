"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { StatusBadge } from "@/components/StatusBadge";
import { apiRequest } from "@/lib/api";
import { errorMessage, formatCalendarDay, invoiceHref } from "@/lib/checkout-api";
import type { ApiOrder } from "@/lib/checkout-api";
import { formatCycle, formatVnd } from "@/lib/format";

export function ApiOrderDetail({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<ApiOrder>();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<ApiOrder>(`/api/v1/orders/${encodeURIComponent(orderId)}`).then(
      (value) => { if (active) setOrder(value); },
      (cause: unknown) => { if (active) setError(errorMessage(cause)); },
    );
    return () => { active = false; };
  }, [orderId]);

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {!order && <p role={error ? "alert" : "status"}>{error || "Đang tải thông tin đơn giao…"}</p>}
        {order && <section className="space-y-4 rounded-2xl border border-[#E5E0D8] bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="break-all text-2xl font-bold">Đơn giao {order.orderNo}</h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="text-sm">{order.planName} · {formatCycle(order.cycle)} · Giao dự kiến {formatCalendarDay(order.promisedDeliveryOn)}</p>
          <p className="text-sm">{order.address.recipientName} · {order.address.phone}<br />{order.address.addressLine}</p>
          <ul className="space-y-1 text-sm">
            {order.items.map((item) => <li key={item.name}>{item.name} × {item.quantity}</li>)}
          </ul>
          <dl className="space-y-2 border-t border-[#E5E0D8] pt-4 text-sm tabular-nums">
            {([
              ["Tiền hộp", order.boxVnd], ["Phụ kiện", order.addonsVnd], ["Phí giao", order.shippingVnd],
              ["Giảm hộp đầu", -order.discountVnd], ["Đã thanh toán", order.totalVnd],
            ] as const).map(([label, amount]) => <div className="flex justify-between gap-2" key={label}>
              <dt>{label}</dt><dd className="font-semibold">{formatVnd(amount)}</dd>
            </div>)}
          </dl>
          <div className="flex flex-wrap gap-3">
            <a className="inline-flex min-h-11 items-center rounded-xl bg-[#6F3B24] px-4 text-sm font-semibold text-white"
              href={invoiceHref(order.orderId)}>Tải PDF chứng từ</a>
            <Link className="inline-flex min-h-11 items-center rounded-xl border border-[#6F3B24] px-4 text-sm font-semibold text-[#552B19]"
              href={`/tra-cuu-qr?code=${order.verificationCode}`}>Tra cứu chứng từ QR</Link>
            <Link className="inline-flex min-h-11 items-center rounded-xl border border-[#6F3B24] px-4 text-sm font-semibold text-[#552B19]"
              href={`/tai-khoan?subscriptionId=${order.subscriptionId}`}>Xem lịch sử thuê bao</Link>
          </div>
        </section>}
      </main>
      <StoreFooter />
    </div>
  );
}
