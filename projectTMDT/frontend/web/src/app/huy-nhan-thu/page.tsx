"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MailX, AlertTriangle } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";

type UnsubState = "CONFIRM_REQUIRED" | "UNSUBSCRIBED" | "ALREADY_UNSUBSCRIBED" | "INVALID_OR_EXPIRED";

export default function PublicUnsubscribePage() {
  const [tokenInMemory, setTokenInMemory] = useState<string | null>(null);
  const [status, setStatus] = useState<UnsubState>("CONFIRM_REQUIRED");

  useEffect(() => {
    // Quy tắc bảo mật D.1: Đọc token từ fragment (#token=...) vào RAM rồi XÓA NGAY khỏi thanh địa chỉ
    if (typeof window !== "undefined" && window.location.hash) {
      const hash = window.location.hash.replace(/^#/, "");
      const params = new URLSearchParams(hash);
      const t = params.get("token");
      if (t) {
        setTokenInMemory(t);
      }
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
        {/* Demo state switcher */}
        <div className="mb-4 flex flex-wrap gap-1.5 text-xs">
          {(
            [
              ["CONFIRM_REQUIRED", "Chờ xác nhận"],
              ["UNSUBSCRIBED", "Hủy thành công"],
              ["ALREADY_UNSUBSCRIBED", "Đã hủy trước đó"],
              ["INVALID_OR_EXPIRED", "Liên kết hết hạn / lỗi"],
            ] as const
          ).map(([s, label]) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`min-h-[36px] rounded-full border px-3 font-medium ${
                status === s
                  ? "border-[#6F3B24] bg-[#6F3B24] text-white"
                  : "border-[#E5E0D8] bg-white text-[#57504B]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center gap-2 text-[#6F3B24]">
            <MailX className="h-6 w-6" />
            <h1 className="text-xl font-bold text-[#1F1B18]">Hủy nhận thư kể chuyện nông trại</h1>
          </div>

          {status === "CONFIRM_REQUIRED" && (
            <div className="mt-4 space-y-4">
              <p className="text-sm text-[#57504B]">
                Bạn có chắc muốn ngừng nhận chuỗi email kể chuyện nông trại cà phê &amp; trà? Thao
                tác này <strong>không yêu cầu đăng nhập</strong> và chỉ tắt email tiếp thị — các
                email giao dịch, xác nhận đơn và thông báo gia hạn vẫn được gửi bình thường.
              </p>
              <button
                type="button"
                onClick={() => setStatus("UNSUBSCRIBED")}
                className="min-h-[48px] w-full rounded-xl bg-[#6F3B24] text-sm font-semibold text-white hover:bg-[#552B19]"
              >
                Xác nhận hủy nhận thư nông trại
              </button>
            </div>
          )}

          {status === "UNSUBSCRIBED" && (
            <div className="mt-4 rounded-xl border border-[#A7F3D0] bg-[#ECFDF3] p-4 text-sm text-[#065F46]">
              <p className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-5 w-5" /> Đã hủy nhận thư kể chuyện nông trại thành công
              </p>
              <p className="mt-1 text-xs">
                Các email giao dịch và thông báo gia hạn thuê bao vẫn tiếp tục hoạt động bình thường.
              </p>
            </div>
          )}

          {status === "ALREADY_UNSUBSCRIBED" && (
            <div className="mt-4 rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-4 text-sm text-[#57504B]">
              Bạn đã hủy nhận chuỗi thư kể chuyện nông trại trước đó. Không có thay đổi nào thêm.
            </div>
          )}

          {status === "INVALID_OR_EXPIRED" && (
            <div className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]">
              <p className="flex items-center gap-2 font-bold">
                <AlertTriangle className="h-5 w-5" /> Liên kết không hợp lệ hoặc đã hết hạn
              </p>
              <p className="mt-1 text-xs">
                Vui lòng đăng nhập vào mục{" "}
                <Link href="/tai-khoan" className="underline">
                  Cài đặt tài khoản
                </Link>{" "}
                để cập nhật tùy chọn nhận email.
              </p>
            </div>
          )}

          {tokenInMemory && (
            <p className="mt-4 text-[11px] text-[#6E6660]">
              Đã bảo vệ liên kết: token đã được đọc an toàn vào bộ nhớ và xóa khỏi thanh địa chỉ trình duyệt.
            </p>
          )}
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
