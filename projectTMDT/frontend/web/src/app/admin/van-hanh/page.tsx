"use client";

import React, { useState } from "react";
import { FlaskConical } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { CATALOG_SKUS } from "@/lib/mock-data";

export default function AdminOperationsPage() {
  const [skus, setSkus] = useState(CATALOG_SKUS.slice(0, 8));
  const [deltaQty, setDeltaQty] = useState(10);
  const [adjReason, setAdjReason] = useState("Nhập lô rang mới tháng 12");
  const [demoSlot, setDemoSlot] = useState<"D0" | "D2" | "D5">("D2");
  const [demoLog, setDemoLog] = useState<string[]>([
    "[D0 · 09:00] Thử thu tự động lần 1 cho SUB-003 -> Thất bại (DECLINED). Lên lịch thử lại D+2.",
    "[D+2 · 09:00] Thử thu tự động lần 2 cho SUB-003 -> Thất bại (DECLINED). Lên lịch thử lại D+5 (CHƯA chuyển quá hạn).",
  ]);

  const handleAdjust = (skuId: string) => {
    if (!adjReason.trim()) return;
    setSkus((prev) =>
      prev.map((s) => (s.skuId === skuId ? { ...s, onHandQty: Math.max(s.reservedQty, s.onHandQty + deltaQty) } : s))
    );
  };

  const runDemoDue = () => {
    if (demoSlot === "D0") {
      setDemoLog((l) => [...l, "[D0] Quartz processDue: Chốt kỳ, giữ hàng, thử lần 1 -> Thất bại -> Hẹn D+2."]);
    } else if (demoSlot === "D2") {
      setDemoLog((l) => [
        ...l,
        "[D+2] Quartz processDue: Thử lần 2 (RECOVER_ON_RETRY -> Thành công tạo 1 đơn; DECLINE -> Hẹn D+5, chưa quá hạn).",
      ]);
    } else {
      setDemoLog((l) => [
        ...l,
        "[D+5] Quartz processDue: Lần tự động cuối xác nhận thất bại -> Trả hàng giữ & mở cửa sổ 7 ngày quá hạn (PAST_DUE).",
      ]);
    }
  };

  return (
    <AdminShell
      title="Vận hành Kho 60 SKU & Chi phí chiến dịch"
      subtitle="Theo dõi cơ cấu 30 Cà phê · 18 Trà · 12 Phụ kiện, điều chỉnh tồn kho có nhật ký và nhập chi phí ngày."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#111827]">
              Tồn kho SKU (30 Cà phê · 18 Trà · 12 Phụ kiện = 60 SKU)
            </h2>
            <div className="flex items-center gap-2 text-xs">
              <input
                type="number"
                value={deltaQty}
                onChange={(e) => setDeltaQty(Number(e.target.value))}
                className="h-9 w-20 rounded-lg border border-[#D1D5DB] px-2 tabular-nums"
              />
              <input
                type="text"
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder="Lý do điều chỉnh bắt buộc..."
                className="h-9 w-52 rounded-lg border border-[#D1D5DB] px-2.5"
              />
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="border-b border-[#E5E7EB] text-[#6B7280]">
                <tr>
                  <th className="py-2 pr-3">Mã SKU</th>
                  <th className="py-2 pr-3">Tên sản phẩm</th>
                  <th className="py-2 pr-3">Tồn kho</th>
                  <th className="py-2 pr-3">Đang giữ</th>
                  <th className="py-2 pr-3">Khả dụng</th>
                  <th className="py-2 text-right">Điều chỉnh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {skus.map((s) => (
                  <tr key={s.skuId}>
                    <td className="py-2.5 pr-3 font-bold">{s.code}</td>
                    <td className="py-2.5 pr-3">{s.name}</td>
                    <td className="py-2.5 pr-3">{s.onHandQty}</td>
                    <td className="py-2.5 pr-3">{s.reservedQty}</td>
                    <td className="py-2.5 pr-3 font-bold text-[#065F46]">{s.onHandQty - s.reservedQty}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleAdjust(s.skuId)}
                        className="rounded-lg border border-[#6F3B24] px-2.5 py-1 font-semibold text-[#552B19]"
                      >
                        Áp dụng ({deltaQty >= 0 ? `+${deltaQty}` : deltaQty})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 lg:col-span-4">
          <h2 className="text-base font-bold text-[#111827]">Chi phí chiến dịch theo ngày (VND)</h2>
          <p className="mt-1 text-xs text-[#6B7280]">Dùng làm mẫu số tính CAC theo tháng &amp; nguồn.</p>
          <div className="mt-4 space-y-3 text-xs tabular-nums">
            {[
              ["Facebook Ads (Ngày thường / Cuối tuần)", "30.000 đ / 50.000 đ"],
              ["Email Marketing", "20.000 đ / 35.000 đ"],
              ["Tìm kiếm trả phí (Paid Search)", "10.000 đ / 15.000 đ"],
            ].map(([name, cost]) => (
              <div key={name} className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                <p className="font-semibold text-[#111827]">{name}</p>
                <p className="mt-1 text-[#6F3B24] font-bold">{cost}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Separated Demo Simulator Panel */}
      <section
        id="demo-simulator"
        className="mt-8 rounded-2xl border-2 border-dashed border-[#F59E0B] bg-[#FFFBEB] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[#92400E]">
            <FlaskConical className="h-5 w-5" />
            <div>
              <h2 className="text-base font-bold">Môi trường Mô phỏng gia hạn (Tách khỏi vận hành thật)</h2>
              <p className="text-xs">
                Quy tắc chuẩn: D0 lỗi → D+2 lỗi → D+5 lỗi mới mở cửa sổ 7 ngày quá hạn (PAST_DUE).
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(["D0", "D2", "D5"] as const).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setDemoSlot(slot)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                  demoSlot === slot
                    ? "border-[#92400E] bg-[#92400E] text-white"
                    : "border-[#FDE68A] bg-white text-[#92400E]"
                }`}
              >
                Mốc {slot === "D0" ? "D0" : slot === "D2" ? "D+2" : "D+5"}
              </button>
            ))}
            <button
              type="button"
              onClick={runDemoDue}
              className="rounded-lg bg-[#6F3B24] px-4 py-1.5 text-xs font-semibold text-white"
            >
              Chạy processDue
            </button>
          </div>
        </div>

        <ul className="mt-4 space-y-1.5 rounded-xl bg-white/80 p-4 font-mono text-xs text-[#374151]">
          {demoLog.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
      </section>
    </AdminShell>
  );
}
