"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, QrCode, Search, XCircle, AlertTriangle } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { DELIVERY_ORDERS, PUBLIC_INVOICES } from "@/lib/mock-data";
import { demoOrders, useDemoCheckouts } from "@/lib/checkout-demo";
import { apiRequest, ApiClientError } from "@/lib/api";
import { API_CHECKOUT_ENABLED, UUID_PATTERN, errorMessage, formatCalendarDay } from "@/lib/checkout-api";
import type { ApiInvoiceStatus } from "@/lib/checkout-api";

export default function PublicQrVerifyPage({ searchParams }: PageProps<"/tra-cuu-qr">) {
  const { code } = use(searchParams);
  const router = useRouter();
  const checkouts = useDemoCheckouts();
  const submittedCode = typeof code === "string" ? code.trim().toUpperCase() : "";
  const online = API_CHECKOUT_ENABLED && UUID_PATTERN.test(submittedCode);
  const [lookup, setLookup] = useState<{ code: string; invoice?: ApiInvoiceStatus; error?: string }>();
  useEffect(() => {
    if (!online) return;
    let active = true;
    apiRequest<ApiInvoiceStatus>(`/api/v1/invoices/verify/${encodeURIComponent(submittedCode)}`).then(
      (invoice) => { if (active) setLookup({ code: submittedCode, invoice }); },
      (error: unknown) => {
        if (!active) return;
        setLookup({
          code: submittedCode,
          error: error instanceof ApiClientError && error.status === 404
            ? "Không tìm thấy mã chứng từ hợp lệ (404)." : errorMessage(error),
        });
      },
    );
    return () => { active = false; };
  }, [online, submittedCode]);
  const order = [...DELIVERY_ORDERS, ...demoOrders(checkouts)].find((item) =>
    item.verificationCode.toUpperCase() === submittedCode || item.documentNo.toUpperCase() === submittedCode);
  const documentNo = order?.documentNo ?? submittedCode;
  const demoRecord = Object.hasOwn(PUBLIC_INVOICES, documentNo) ? PUBLIC_INVOICES[documentNo]
    : order && { documentNo, issuedAt: order.confirmedAt.match(/\d{2}\/\d{2}\/\d{4}/)?.[0], status: "VALID" };
  const liveLookup = lookup?.code === submittedCode ? lookup : undefined;
  const record = online ? liveLookup?.invoice : demoRecord;

  const lookupHref = (value: string) => `/tra-cuu-qr?code=${encodeURIComponent(value.trim())}`;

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
              const value = new FormData(e.currentTarget).get("code");
              if (typeof value === "string") router.push(lookupHref(value), { scroll: false });
            }}
            className="mt-5 flex gap-2"
          >
            <input
              type="text"
              key={submittedCode}
              name="code"
              defaultValue={submittedCode}
              aria-label="Mã xác thực chứng từ"
              required
              placeholder="Nhập mã xác thực"
              className="h-11 min-w-0 flex-1 rounded-xl border border-[#D1D5DB] px-3.5 text-sm tabular-nums"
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
              <Link
                key={c}
                href={lookupHref(c)}
                scroll={false}
                className="inline-flex min-h-[44px] items-center rounded-full border border-[#E5E0D8] bg-[#FAF7F2] px-3 font-medium text-[#57504B]"
              >
                {label}
              </Link>
            ))}
          </div>

          {submittedCode && <div className="mt-6 rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-5" aria-live="polite">
            {online && !liveLookup ? <p role="status">Đang tra cứu chứng từ…</p> : record ? (
              <div className="space-y-3 text-sm tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-[#57504B]">Số chứng từ</span>
                  <strong className="text-[#1F1B18]">{record.documentNo}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#57504B]">Ngày phát hành</span>
                  <strong className="text-[#1F1B18]">{online && record.issuedAt ? formatCalendarDay(record.issuedAt) : record.issuedAt}</strong>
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
                <span>{online ? liveLookup?.error : "Không tìm thấy mã chứng từ hợp lệ trong hệ thống (404)."}</span>
              </div>
            )}
          </div>}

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
