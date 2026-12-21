"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, QrCode, Search, XCircle, AlertTriangle } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { PUBLIC_INVOICES } from "@/lib/mock-data";

export default function PublicQrVerifyPage() {
  const [code, setCode] = useState("CT-2026-0001");
  const [submittedCode, setSubmittedCode] = useState("CT-2026-0001");

  const record = PUBLIC_INVOICES[submittedCode.trim().toUpperCase()] || null;

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-2 text-[#6F3B24]">
            <QrCode className="h-6 w-6" />
            <h1 className="text-xl font-bold text-[#1F1B18]">Tra cứu chứng từ QR công khai</h1>
          </div>
          <p className="mt-2 text-xs text-[#57504B]">
            Không cần đăng nhập. Vì lý do bảo mật, trang công khai chỉ hiển thị số chứng từ, ngày
            phát hành và trạng thái hiệu lực (không hiển thị thông tin cá nhân, số tiền hay bản PDF
            đầy đủ).
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmittedCode(code);
            }}
            className="mt-5 flex gap-2"
          >
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Nhập mã chứng từ (vd: CT-2026-0001)"
              className="h-11 flex-1 rounded-xl border border-[#D1D5DB] px-3.5 text-sm tabular-nums"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#6F3B24] px-4 text-sm font-semibold text-white"
            >
              <Search className="h-4 w-4" /> Tra cứu
            </button>
          </form>

          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            {[
              ["CT-2026-0001", "Mẫu Hợp lệ (Đơn 1)"],
              ["CT-2026-0002", "Mẫu Hợp lệ (Đơn 2)"],
              ["CT-2026-0003", "Mẫu Đã thu hồi"],
              ["CT-INVALID", "Mẫu Không tìm thấy (404)"],
            ].map(([c, label]) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCode(c);
                  setSubmittedCode(c);
                }}
                className="min-h-[36px] rounded-full border border-[#E5E0D8] bg-[#FAF7F2] px-3 font-medium text-[#57504B]"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-5">
            {record ? (
              <div className="space-y-3 text-sm tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-[#57504B]">Số chứng từ</span>
                  <strong className="text-[#1F1B18]">{record.documentNo}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#57504B]">Ngày phát hành</span>
                  <strong className="text-[#1F1B18]">{record.issuedAt}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#57504B]">Trạng thái</span>
                  {record.status === "VALID" ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#A7F3D0] bg-[#ECFDF3] px-3 py-1 text-xs font-bold text-[#065F46]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Hợp lệ
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 text-xs font-bold text-[#991B1B]">
                      <AlertTriangle className="h-3.5 w-3.5" /> Đã thu hồi (Đã hoàn toàn bộ đơn)
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-sm text-[#991B1B]">
                <XCircle className="h-5 w-5 shrink-0" />
                <span>Không tìm thấy mã chứng từ hợp lệ trong hệ thống (404).</span>
              </div>
            )}
          </div>

          <p className="mt-5 text-center text-xs text-[#6E6660]">
            Chủ đơn hàng muốn tải bản PDF đầy đủ?{" "}
            <Link href="/tai-khoan" className="font-semibold text-[#6F3B24] underline">
              Đăng nhập tài khoản
            </Link>
          </p>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
