"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { SUBSCRIPTIONS } from "@/lib/mock-data";
import { formatCycle, formatVnd } from "@/lib/format";

export default function AdminSubscriptionsPage() {
  const [segmentActive, setSegmentActive] = useState(true);
  const [selectedId, setSelectedId] = useState("SUB-005");

  const rows = segmentActive
    ? SUBSCRIPTIONS.filter((s) => s.subscriptionId === "SUB-005" || s.subscriptionId === "SUB-006")
    : SUBSCRIPTIONS;

  const selected = rows.find((s) => s.subscriptionId === selectedId) || rows[0];

  return (
    <AdminShell
      title="Danh sách & Chi tiết Thuê bao"
      subtitle="Drill-down từ luồng Sankey (mỗi thuê bao 1 dòng) hoặc tra cứu toàn hệ thống."
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center gap-1 rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#374151]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Về Dashboard (Giữ bộ lọc)
          </Link>
          {segmentActive && (
            <button
              type="button"
              onClick={() => {
                setSegmentActive(false);
                setSelectedId("SUB-001");
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#6F3B24] bg-[#F5EBE4] px-3 py-1 text-xs font-semibold text-[#552B19]"
            >
              Phân đoạn Sankey: Gói A → Gói B (2 thuê bao · MRR 520.000 đ)
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <Link
          href="/admin/don-hang"
          className="rounded-lg bg-[#6F3B24] px-3 py-1.5 text-xs font-semibold text-white"
        >
          Mở Bảng đơn giao dùng chung
        </Link>
      </div>

      {/* Table of Subscriptions */}
      <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-white">
        <table className="w-full text-left text-xs tabular-nums">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Mã thuê bao</th>
              <th className="px-4 py-3">Khách hàng</th>
              <th className="px-4 py-3">Gói hiện tại</th>
              <th className="px-4 py-3">Chu kỳ</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Ngày chuyển gói gần nhất</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {rows.map((s) => (
              <tr
                key={s.subscriptionId}
                className={selected.subscriptionId === s.subscriptionId ? "bg-[#FAF7F2]" : ""}
              >
                <td className="px-4 py-3 font-bold text-[#111827]">{s.subscriptionId}</td>
                <td className="px-4 py-3">{s.customerName}</td>
                <td className="px-4 py-3 font-medium">
                  {s.planName} ({formatVnd(s.recurringBoxVnd)})
                </td>
                <td className="px-4 py-3">{formatCycle(s.cycle)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
                <td className="px-4 py-3">{s.lastTransitionOn || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => setSelectedId(s.subscriptionId)}
                    className="rounded-lg border border-[#6F3B24] px-3 py-1.5 text-xs font-semibold text-[#552B19] hover:bg-[#F5EBE4]"
                  >
                    Xem hồ sơ
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Selected Subscription Detail (Opens exact SUB-005 when SUB-005 is selected!) */}
      <div className="mt-6 rounded-2xl border border-[#E5E7EB] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] pb-4">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">
              Hồ sơ chi tiết: {selected.subscriptionId} — {selected.customerName}
            </h2>
            <p className="mt-1 text-xs text-[#4B5563] tabular-nums">
              {selected.planName} · {formatCycle(selected.cycle)} · Đã thanh toán:{" "}
              <strong>{selected.paidPeriodCount} kỳ</strong> · {selected.addressLine}
            </p>
          </div>
          <StatusBadge status={selected.status} prefix="Thuê bao" />
        </div>

        <div className="mt-5 space-y-4">
          {selected.periods.map((per) => (
            <div key={per.periodId} className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#111827] tabular-nums">
                    Kỳ #{per.sequenceNo} · Giao {per.scheduledDeliveryOn} · {formatVnd(per.totalVnd)}
                  </span>
                  <StatusBadge status={per.status} prefix="Kỳ" />
                </div>
                {per.orderId ? (
                  <Link
                    href={`/admin/don-hang?order=${per.orderId}`}
                    className="rounded-lg bg-[#6F3B24] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Mở đơn #{per.orderId} →
                  </Link>
                ) : (
                  <span className="text-xs text-[#6B7280]">Không phát sinh đơn giao</span>
                )}
              </div>

              {per.skipReason && (
                <p className="mt-2 text-xs text-[#4B5563]">Lý do bỏ qua: {per.skipReason}</p>
              )}

              {per.attempts.length > 0 && (
                <ul className="mt-2.5 space-y-1 text-xs text-[#4B5563] tabular-nums">
                  {per.attempts.map((a) => (
                    <li key={a.attemptId}>
                      • Lần #{a.attemptNo} ({a.autoSlot || "Checkout"} · {a.startedAt}):{" "}
                      <strong className={a.status === "SUCCEEDED" ? "text-[#065F46]" : "text-[#991B1B]"}>
                        {a.status === "SUCCEEDED" ? "Thành công — Đã ghi nhận thanh toán" : `Thất bại (${a.failureCode || "DECLINED"})`}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
