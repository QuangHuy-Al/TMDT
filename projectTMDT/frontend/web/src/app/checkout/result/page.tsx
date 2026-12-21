"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";

type ResultState = "PAID" | "VERIFYING" | "FAILED" | "NEEDS_REVIEW";

export default function CheckoutResultPage() {
  const [state, setState] = useState<ResultState>("PAID");

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {/* Demo state switcher */}
        <div className="mb-6 flex flex-wrap gap-2">
          {(
            [
              ["PAID", "Thành công (#ORD-001)"],
              ["VERIFYING", "Đang xác minh (Return trước IPN)"],
              ["FAILED", "Thất bại (Còn hạn)"],
              ["NEEDS_REVIEW", "Cần đối soát (Tiền về muộn)"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setState(key)}
              className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                state === key
                  ? "border-[#6F3B24] bg-[#6F3B24] text-white"
                  : "border-[#E5E0D8] bg-white text-[#57504B]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs sm:p-8">
          {state === "PAID" && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF3] px-3 py-1 text-xs font-semibold text-[#065F46]">
                <CheckCircle2 className="h-4 w-4" /> Thanh toán thành công
              </span>
              <h1 className="mt-4 text-2xl font-bold text-[#1F1B18]">
                Cảm ơn bạn! Thuê bao SUB-001 đã được kích hoạt
              </h1>
              <div className="mt-5 grid gap-3 rounded-xl bg-[#FAF7F2] p-4 text-sm tabular-nums sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#6E6660]">Mã đơn giao</p>
                  <p className="font-bold text-[#1F1B18]">#ORD-001 (Kỳ #1)</p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6660]">Mã giao dịch VNPAY</p>
                  <p className="font-bold text-[#1F1B18]">VNP2026121301</p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6660]">Tổng đã thanh toán</p>
                  <p className="font-bold text-[#6F3B24]">185.000 đ</p>
                </div>
                <div>
                  <p className="text-xs text-[#6E6660]">Ngày giao dự kiến</p>
                  <p className="font-bold text-[#1F1B18]">15/12/2026</p>
                </div>
              </div>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/tai-khoan/don-hang/ORD-001"
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#6F3B24] px-5 text-sm font-semibold text-white hover:bg-[#552B19]"
                >
                  Mở đơn #ORD-001
                </Link>
                <Link
                  href="/tai-khoan/don-hang/ORD-001?pdf=1"
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#6F3B24] bg-[#F5EBE4] px-5 text-sm font-semibold text-[#552B19]"
                >
                  Xem / Tải PDF chứng từ CT-2026-0001
                </Link>
              </div>
            </>
          )}

          {state === "VERIFYING" && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1E40AF]">
                <Loader2 className="h-4 w-4 animate-spin" /> Đang xác minh
              </span>
              <h1 className="mt-4 text-2xl font-bold text-[#1F1B18]">
                Đang chờ xác nhận thanh toán từ VNPAY...
              </h1>
              <p className="mt-2 text-sm text-[#57504B]">
                Trình duyệt quay về trước thông báo máy chủ (IPN). Hệ thống tự động kiểm tra lại
                trạng thái giao dịch và khóa thao tác tạo lần thu mới để tránh trừ tiền trùng.
              </p>
              <button
                type="button"
                onClick={() => setState("PAID")}
                className="mt-6 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#1E40AF] px-5 text-sm font-semibold text-white"
              >
                Kiểm tra lại trạng thái
              </button>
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
                Thuê bao chưa được kích hoạt và ưu đãi 50% vẫn còn khả dụng. Phiên giữ hàng vẫn còn
                hiệu lực — bạn có thể quay lại thử thanh toán lần nữa.
              </p>
              <Link
                href="/checkout"
                className="mt-6 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#991B1B] px-5 text-sm font-semibold text-white"
              >
                Thử lại thanh toán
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
                Mã giao dịch <strong>VNP12345</strong> (185.000 đ) đang được đội ngũ quản trị đối
                soát để xác nhận giao bù hoặc hoàn toàn bộ tiền. Nút thanh toán lại đã được khóa để
                bảo vệ bạn khỏi thu trùng.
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
