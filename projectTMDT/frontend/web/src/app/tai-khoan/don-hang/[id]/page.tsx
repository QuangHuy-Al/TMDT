"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, QrCode, Printer } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { StatusBadge } from "@/components/StatusBadge";
import { DELIVERY_ORDERS } from "@/lib/mock-data";
import { formatCycle, formatVnd } from "@/lib/format";

export default function CustomerOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const order = DELIVERY_ORDERS.find((o) => o.orderId === id);
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  if (!order) return notFound();

  const steps = ["PREPARING", "PACKING", "SHIPPING", "DELIVERED"] as const;
  const activeIdx = steps.indexOf(order.status === "DELIVERY_FAILED" ? "SHIPPING" : order.status);

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/tai-khoan"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[#552B19] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Quay lại thuê bao {order.subscriptionId}
          </Link>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowPdfPreview((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#6F3B24] px-4 text-xs font-semibold text-white hover:bg-[#552B19] sm:text-sm"
            >
              <FileText className="h-4 w-4" />
              {showPdfPreview ? "Ẩn xem trước PDF" : `Xem / Tải PDF (${order.documentNo})`}
            </button>
            <Link
              href={`/tra-cuu-qr?code=${order.documentNo}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#6F3B24] bg-white px-4 text-xs font-semibold text-[#552B19] sm:text-sm"
            >
              <QrCode className="h-4 w-4" />
              Tra cứu QR công khai
            </Link>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-[#E5E0D8] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#1F1B18]">
                Đơn giao {order.orderNo} (Kỳ #{order.sequenceNo} · {order.subscriptionId})
              </h1>
              <p className="mt-1 text-xs text-[#57504B] tabular-nums">
                Thanh toán: {order.paidAt} · Xác nhận đơn: {order.confirmedAt}
                {order.shippedAt ? ` · Chuyển Đang giao: ${order.shippedAt}` : ""}
              </p>
            </div>
            <StatusBadge status={order.status} prefix="Đơn" />
          </div>

          {/* 4-step Delivery Tracker */}
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["1. Chờ chuẩn bị", 0],
              ["2. Đang đóng gói", 1],
              ["3. Đang giao", 2],
              ["4. Đã giao", 3],
            ].map(([label, idx]) => (
              <div
                key={label as string}
                className={`rounded-xl border px-3 py-2.5 text-center text-xs font-semibold ${
                  (idx as number) <= activeIdx
                    ? "border-[#A7F3D0] bg-[#ECFDF3] text-[#065F46]"
                    : "border-[#E5E0D8] bg-[#FAF7F2] text-[#6E6660]"
                }`}
              >
                {label}
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div>
              <h2 className="text-sm font-bold text-[#1F1B18]">Thành phần hộp (Snapshot)</h2>
              <ul className="mt-3 space-y-2 text-sm text-[#57504B]">
                {order.items.map((it, i) => (
                  <li key={i} className="rounded-lg bg-[#FAF7F2] px-3 py-2">
                    • {it.skuName} {it.weightGrams ? `(${it.weightGrams}g)` : ""} × {it.quantity}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-4 text-sm tabular-nums">
              <h2 className="font-bold text-[#1F1B18]">Thông tin giao &amp; Thanh toán</h2>
              <p className="mt-2 text-xs text-[#57504B]">
                Người nhận: <strong>{order.recipientName}</strong> · {order.phone}
              </p>
              <p className="mt-1 text-xs text-[#57504B]">Địa chỉ: {order.addressLine}</p>
              <p className="mt-1 text-xs text-[#57504B]">
                Gói: {order.planName} ({formatCycle(order.cycle)}) · Giao dự kiến:{" "}
                <strong>{order.promisedDeliveryOn}</strong>
              </p>

              <div className="mt-4 space-y-1 border-t border-[#E5E0D8] pt-3 text-xs">
                <div className="flex justify-between">
                  <span>Tiền hộp</span>
                  <span>{formatVnd(order.boxVnd)}</span>
                </div>
                {order.addonsVnd > 0 && (
                  <div className="flex justify-between">
                    <span>Phụ kiện mua 1 lần</span>
                    <span>{formatVnd(order.addonsVnd)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Phí giao ({order.shippingZoneCode === "ZONE_A" ? "Vùng A" : "Vùng B"})</span>
                  <span>{formatVnd(order.shippingVnd)}</span>
                </div>
                {order.discountVnd > 0 && (
                  <div className="flex justify-between text-[#065F46]">
                    <span>Ưu đãi hộp đầu -50%</span>
                    <span>-{formatVnd(order.discountVnd)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 text-sm font-bold text-[#6F3B24]">
                  <span>Tổng đã thanh toán</span>
                  <span>{formatVnd(order.totalVnd)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Printable A4 PDF Preview for Order Owner */}
        {showPdfPreview && (
          <div className="mt-6 rounded-2xl border border-[#D1D5DB] bg-white p-8 shadow-md">
            <div className="flex items-start justify-between border-b border-[#E5E0D8] pb-4">
              <div>
                <p className="text-lg font-bold text-[#6F3B24]">ROAST &amp; LEAF — CHỨNG TỪ ĐIỆN TỬ</p>
                <p className="text-xs text-[#57504B] tabular-nums">
                  Số chứng từ: <strong>{order.documentNo}</strong> · Mã đơn:{" "}
                  <strong>{order.orderNo}</strong> · Giao dịch: <strong>{order.txnRef}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E5E0D8] px-3 text-xs font-semibold print:hidden"
              >
                <Printer className="h-4 w-4" /> In / Lưu PDF A4
              </button>
            </div>
            <div className="mt-4 text-sm text-[#1F1B18] tabular-nums">
              <p>Khách hàng: <strong>{order.recipientName}</strong> ({order.phone})</p>
              <p>Địa chỉ: {order.addressLine}</p>
              <p className="mt-3 text-base font-bold text-[#6F3B24]">
                Tổng cộng đã thanh toán: {formatVnd(order.totalVnd)}
              </p>
              <p className="mt-4 rounded-lg bg-[#FAF7F2] p-3 text-xs text-[#57504B]">
                Mã xác thực QR công khai: <strong>{order.documentNo}</strong> (Quét QR để kiểm tra
                tính hợp lệ trên trang tra cứu công khai).
              </p>
            </div>
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
