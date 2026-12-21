"use client";

import React, { useState } from "react";
import { CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { RECONCILIATION_CASES } from "@/lib/mock-data";
import { formatVnd } from "@/lib/format";

export default function AdminReconciliationPage() {
  const [caseItem, setCaseItem] = useState(RECONCILIATION_CASES[0]);
  const [reason, setReason] = useState("");
  const [deliveryOn, setDeliveryOn] = useState("23/12/2026");
  const [customerAgreedAt, setCustomerAgreedAt] = useState("11:00 ngày 20/12/2026 (UTC+7)");
  const [simulateOutOfStock, setSimulateOutOfStock] = useState(false);

  const decisionLocked = caseItem.reviewState !== "PENDING";
  const acceptBlocked =
    decisionLocked || simulateOutOfStock || !reason.trim() || !deliveryOn.trim() || !customerAgreedAt.trim();

  return (
    <AdminShell
      title="Đối soát thanh toán tiền đến muộn"
      subtitle="Hồ sơ SUB-004 / Kỳ #1 / VNP12345 — Tách biệt hoàn toàn với ca thành công ORD-001."
    >
      {/* 2-Step Horizontal Stepper */}
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-[#065F46]">
          <CheckCircle2 className="h-4 w-4" /> Bước 1: Xác minh VNPAY (Đã khớp 185.000 đ lúc 10:45)
        </span>
        <span>→</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFBEB] px-3 py-1 text-[#92400E]">
          <ShieldAlert className="h-4 w-4" /> Bước 2: Ra quyết định (Giao bù hoặc Hoàn toàn bộ — loại trừ nhau)
        </span>
        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={() => setSimulateOutOfStock((v) => !v)}
            className="rounded-lg border border-[#D1D5DB] px-2.5 py-1 text-xs font-medium text-[#374151]"
          >
            {simulateOutOfStock ? "Đang thử: Thiếu hàng (Khóa giao bù)" : "Thử nhánh: Thiếu hàng"}
          </button>
          <button
            type="button"
            onClick={() => setCaseItem(RECONCILIATION_CASES[0])}
            className="rounded-lg border border-[#D1D5DB] px-2.5 py-1 text-xs font-medium text-[#374151]"
          >
            Đặt lại hồ sơ
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Case Details */}
        <div className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-6 tabular-nums">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#111827]">
              Hồ sơ {caseItem.txnRef} ({caseItem.subscriptionId} · Kỳ #{caseItem.sequenceNo})
            </h2>
            {caseItem.reviewState === "PENDING" && <StatusBadge status="NEEDS_REVIEW" />}
            {caseItem.reviewState === "ACCEPTED" && <StatusBadge status="ACCEPT_WITH_NEW_STOCK" />}
            {caseItem.reviewState === "REFUND_PENDING" && <StatusBadge status="REFUND_PENDING" />}
            {caseItem.reviewState === "REFUNDED" && <StatusBadge status="REFUNDED" />}
          </div>

          <div className="grid gap-3 rounded-xl bg-[#F9FAFB] p-4 text-xs sm:grid-cols-2">
            <div>
              <p className="text-[#6B7280]">Mã phiên Checkout</p>
              <p className="font-bold text-[#111827]">{caseItem.checkoutId}</p>
            </div>
            <div>
              <p className="text-[#6B7280]">Dự kiến / Thực nhận</p>
              <p className="font-bold text-[#6F3B24]">
                {formatVnd(caseItem.expectedAmountVnd)} / {formatVnd(caseItem.receivedAmountVnd)}
              </p>
            </div>
            <div>
              <p className="text-[#6B7280]">Mốc hết hạn giữ hàng</p>
              <p className="font-semibold">{caseItem.checkoutExpiredAt}</p>
            </div>
            <div>
              <p className="text-[#6B7280]">IPN đến / Xác minh VNPAY</p>
              <p className="font-semibold">10:42 / 10:45 (20/12/2026)</p>
            </div>
          </div>

          <p className="text-xs text-[#4B5563]">
            <strong>Lý do đối soát:</strong> {caseItem.reviewReason}.{" "}
            {caseItem.reviewState === "PENDING" &&
              "Chưa tạo đơn giao, chưa phát hành PDF và chưa gửi email xác nhận đơn."}
          </p>

          {caseItem.reviewState === "ACCEPTED" && caseItem.acceptedOrderNo && (
            <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF3] p-4 text-xs font-semibold text-[#065F46]">
              Đã chấp nhận giao bù: Đã tạo đúng 1 đơn giao bù <strong>{caseItem.acceptedOrderNo}</strong>{" "}
              (giao ngày {deliveryOn}). Hồ sơ đối soát đã đóng.
            </div>
          )}

          {caseItem.reviewState === "REFUND_PENDING" && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#92400E]">
              <span>
                <strong>Đang chờ hoàn tiền 185.000 đ.</strong> Cả hai nút quyết định đã bị khóa;
                không tạo đơn cho khoản chưa áp dụng.
              </span>
              <button
                type="button"
                onClick={() => setCaseItem((c) => ({ ...c, reviewState: "REFUNDED" }))}
                className="rounded-lg bg-[#92400E] px-3 py-1.5 font-semibold text-white"
              >
                Mô phỏng xác nhận hoàn xong
              </button>
            </div>
          )}

          {caseItem.reviewState === "REFUNDED" && (
            <div className="rounded-xl border border-[#D1D5DB] bg-[#F3F4F6] p-4 text-xs font-semibold text-[#374151]">
              Đã hoàn tiền 185.000 đ thành công. Hồ sơ đã đóng và không tạo đơn giao.
            </div>
          )}
        </div>

        {/* Right: Actions Panel */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#111827]">Thao tác đối soát</h3>
            <button
              type="button"
              disabled={decisionLocked}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#374151] disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Đối soát lại với VNPAY
            </button>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div>
              <label className="font-semibold text-[#374151]">Lý do xử lý (Bắt buộc) *</label>
              <textarea
                rows={2}
                disabled={decisionLocked}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Nhập lý do quyết định giao bù hoặc hoàn tiền..."
                className="mt-1 w-full rounded-xl border border-[#D1D5DB] p-2.5 text-xs"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-semibold text-[#374151]">Ngày giao mới (nếu giao bù)</label>
                <input
                  type="text"
                  disabled={decisionLocked}
                  value={deliveryOn}
                  onChange={(e) => setDeliveryOn(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#D1D5DB] px-3 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="font-semibold text-[#374151]">Thời điểm khách đồng ý</label>
                <input
                  type="text"
                  disabled={decisionLocked}
                  value={customerAgreedAt}
                  onChange={(e) => setCustomerAgreedAt(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[#D1D5DB] px-3 text-xs tabular-nums"
                />
              </div>
            </div>

            {simulateOutOfStock && (
              <p className="rounded-lg bg-[#FEF2F2] px-3 py-2 font-semibold text-[#991B1B]">
                Khóa nút giao bù: Hiện thiếu hàng tồn kho cho SKU thành phần.
              </p>
            )}

            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <button
                type="button"
                disabled={acceptBlocked}
                onClick={() =>
                  setCaseItem((c) => ({
                    ...c,
                    reviewState: "ACCEPTED",
                    acceptedOrderNo: "#ORD-004-BU",
                  }))
                }
                className="min-h-[44px] flex-1 rounded-xl bg-[#065F46] px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#D1D5DB] disabled:text-[#6B7280]"
              >
                Giữ hàng &amp; xác nhận giao bù
              </button>
              <button
                type="button"
                disabled={decisionLocked || !reason.trim()}
                onClick={() =>
                  setCaseItem((c) => ({ ...c, reviewState: "REFUND_PENDING" }))
                }
                className="min-h-[44px] flex-1 rounded-xl bg-[#991B1B] px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#D1D5DB] disabled:text-[#6B7280]"
              >
                Hoàn toàn bộ 185.000 đ
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
