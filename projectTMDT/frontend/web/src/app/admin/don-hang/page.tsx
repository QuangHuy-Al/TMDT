"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { DELIVERY_ORDERS } from "@/lib/mock-data";
import { formatVnd } from "@/lib/format";
import type { DeliveryStatus } from "@/types/d1";
import { adminReportHref, filterAdminOrders, readAdminFilters } from "@/lib/admin-report";

import { API_CHECKOUT_ENABLED } from "@/lib/checkout-api";
import { ApiAdminOrders } from "@/components/ApiAdminHistory";
import type { AdminQuery } from "@/lib/admin-api";

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/don-hang">) {
  const query = use(searchParams);
  return API_CHECKOUT_ENABLED ? <ApiAdminOrders query={query} /> : <DemoOrders query={query} />;
}

function DemoOrders({ query }: { query: AdminQuery }) {
  const [orders, setOrders] = useState(DELIVERY_ORDERS);
  const filters = readAdminFilters(query);
  const via = query.via === "subscriptions" || query.via === "dashboard" || query.via === "alert" ? query.via : undefined;
  const sub = typeof query.sub === "string" ? query.sub : undefined;
  const rows = filterAdminOrders(orders, via === "alert" ? {} : filters);
  const requestedOrder = typeof query.order === "string" ? query.order : undefined;
  const selected = requestedOrder ? rows.find((order) => order.orderId === requestedOrder) : rows[0];

  const returnHref = via === "subscriptions"
    ? `${adminReportHref("thue-bao", filters, { sub, via: "dashboard" })}#ho-so-thue-bao`
    : adminReportHref("dashboard", filters);

  const updateStatus = (newStatus: DeliveryStatus) => {
    if (!selected) return;
    setOrders((prev) =>
      prev.map((o) => (o.orderId === selected.orderId ? { ...o, status: newStatus } : o))
    );
  };

  return (
    <AdminShell
      title="Bảng đơn giao dùng chung & Vận hành"
      subtitle="Theo dõi đơn đã thanh toán và cập nhật tiến độ giao hàng."
    >
      {via && <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <Link href={returnHref} className="font-semibold text-[#6F3B24] underline">
          {via === "subscriptions" ? "Về hồ sơ thuê bao" : "Về Dashboard"}
        </Link>
        {filters.segment && via !== "alert" && <span>Phân đoạn Sankey: Gói A → Gói B</span>}
      </div>}
      <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-xs tabular-nums">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Mã đơn</th>
              <th className="px-4 py-3">Thuê bao</th>
              <th className="px-4 py-3">Kỳ</th>
              <th className="px-4 py-3">Thời điểm thanh toán</th>
              <th className="px-4 py-3">Tổng tiền</th>
              <th className="px-4 py-3">Trạng thái giao</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {rows.map((o) => (
              <tr
                key={o.orderId}
                className={selected?.orderId === o.orderId ? "bg-[#FAF7F2]" : ""}
              >
                <td className="px-4 py-3 font-bold text-[#111827]">{o.orderNo}</td>
                <td className="px-4 py-3">{o.subscriptionId}</td>
                <td className="px-4 py-3">Kỳ #{o.sequenceNo}</td>
                <td className="px-4 py-3">{o.paidAt}</td>
                <td className="px-4 py-3 font-semibold">{formatVnd(o.totalVnd)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`${adminReportHref("don-hang", filters, { via, sub, order: o.orderId })}#chi-tiet-don`}
                    className="rounded-lg border border-[#6F3B24] px-3 py-1.5 text-xs font-semibold text-[#552B19]"
                  >
                    Chi tiết
                  </Link>
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="px-4 py-6 text-center text-[#6B7280]">Không có đơn giao trong bộ lọc này.</td></tr>}
          </tbody>
        </table>
      </div>

      {requestedOrder && !selected && <p role="status" className="mt-6 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
        Không tìm thấy đơn {requestedOrder} trong danh sách này.
      </p>}

      {selected && <div id="chi-tiet-don" className="mt-6 grid scroll-mt-6 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#111827]">
              Chi tiết đơn {selected.orderNo} ({selected.subscriptionId} · Kỳ #{selected.sequenceNo})
            </h2>
            <StatusBadge status={selected.status} prefix="Đơn" />
          </div>
          <p className="mt-2 text-xs text-[#4B5563] tabular-nums">
            Thanh toán: {selected.paidAt} · Xác nhận đơn: {selected.confirmedAt}
            {selected.shippedAt ? ` · Chuyển Đang giao: ${selected.shippedAt}` : ""}
          </p>

          {selected.failureReason && (
            <div className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-semibold text-[#991B1B]">
              Lý do giao thất bại: {selected.failureReason}
            </div>
          )}

          <div className="mt-4 rounded-xl bg-[#F9FAFB] p-4 text-xs text-[#374151] space-y-1 tabular-nums">
            <p>Người nhận: <strong>{selected.recipientName}</strong> · {selected.phone}</p>
            <p>Địa chỉ: {selected.addressLine}</p>
            <p>Ngày giao dự kiến: <strong>{selected.promisedDeliveryOn}</strong> · Chứng từ: <strong>{selected.documentNo}</strong></p>
          </div>

          <div className="mt-4">
            <p className="text-xs font-bold text-[#111827]">Thành phần hộp (Snapshot — không cộng giá từng SKU)</p>
            <ul className="mt-2 space-y-1 text-xs text-[#4B5563]">
              {selected.items.map((it, idx) => (
                <li key={idx}>• {it.skuName} {it.weightGrams ? `(${it.weightGrams}g)` : ""} × {it.quantity}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-5 tabular-nums">
          <h3 className="text-base font-bold text-[#111827]">Cấu trúc tiền &amp; Cập nhật giao hàng</h3>
          <div className="mt-3 space-y-1.5 text-xs text-[#4B5563]">
            <div className="flex justify-between">
              <span>Tiền hộp ({selected.planName})</span>
              <span className="font-semibold text-[#111827]">{formatVnd(selected.boxVnd)}</span>
            </div>
            {selected.addonsVnd > 0 && (
              <div className="flex justify-between">
                <span>Phụ kiện mua 1 lần</span>
                <span className="font-semibold text-[#111827]">{formatVnd(selected.addonsVnd)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Phí giao ({selected.shippingZoneCode === "ZONE_A" ? "Vùng A" : "Vùng B"})</span>
              <span className="font-semibold text-[#111827]">{formatVnd(selected.shippingVnd)}</span>
            </div>
            {selected.discountVnd > 0 && (
              <div className="flex justify-between text-[#065F46]">
                <span>Ưu đãi hộp đầu -50%</span>
                <span>-{formatVnd(selected.discountVnd)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-sm font-bold text-[#6F3B24]">
              <span>Tổng thu</span>
              <span>{formatVnd(selected.totalVnd)}</span>
            </div>
          </div>

          <div className="mt-5 border-t border-[#E5E7EB] pt-4">
            <label className="text-xs font-semibold text-[#374151]">Cập nhật trạng thái giao hàng</label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(["PREPARING", "PACKING", "SHIPPING", "DELIVERED", "DELIVERY_FAILED"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateStatus(st)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                      selected.status === st
                        ? "border-[#6F3B24] bg-[#6F3B24] text-white"
                        : "border-[#D1D5DB] bg-white text-[#374151]"
                    }`}
                  >
                    {st === "PREPARING"
                      ? "Chuẩn bị"
                      : st === "PACKING"
                        ? "Đóng gói"
                        : st === "SHIPPING"
                          ? "Đang giao"
                          : st === "DELIVERED"
                            ? "Đã giao"
                            : "Giao thất bại"}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>}
    </AdminShell>
  );
}
