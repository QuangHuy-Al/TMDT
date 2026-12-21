"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Coffee, Menu, ShoppingBag, User, X, ShieldCheck } from "lucide-react";
import { useCart } from "@/context/CartContext";

export function StoreHeader() {
  const { cart, isLoggedIn, userName } = useCart();
  const [open, setOpen] = useState(false);
  const itemCount = 1 + cart.addons.reduce((sum, a) => sum + a.quantity, 0);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E0D8] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight text-[#6F3B24]">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6F3B24] text-white">
            <Coffee className="h-5 w-5" />
          </span>
          <span className="text-lg">ROAST &amp; LEAF</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[#57504B] md:flex">
          <Link href="/goi/hop-ca-phe-dac-san" className="hover:text-[#6F3B24]">
            Các gói thuê bao
          </Link>
          <Link href="/danh-muc" className="hover:text-[#6F3B24]">
            Cà phê &amp; Trà (60 SKU)
          </Link>
          <Link href="/trac-nghiem" className="hover:text-[#6F3B24]">
            Trắc nghiệm khẩu vị
          </Link>
          <Link href="/tra-cuu-qr" className="hover:text-[#6F3B24]">
            Tra cứu QR
          </Link>
          <Link
            href="/admin/dashboard"
            className="inline-flex items-center gap-1 rounded-full bg-[#F4F5F7] px-3 py-1.5 text-xs font-semibold text-[#374151] hover:bg-[#E5E7EB]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Cổng Quản trị
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/gio-hang"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#6F3B24] bg-[#F5EBE4] px-3.5 text-sm font-semibold text-[#552B19] hover:bg-[#ebd9cc]"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Giỏ ({itemCount})</span>
          </Link>
          <Link
            href="/tai-khoan"
            className="hidden min-h-[44px] items-center gap-2 rounded-xl bg-[#6F3B24] px-4 text-sm font-semibold text-white hover:bg-[#552B19] sm:inline-flex"
          >
            <User className="h-4 w-4" />
            <span>{isLoggedIn ? userName : "Đăng nhập"}</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Mở menu điều hướng"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E0D8] bg-white text-[#1F1B18] md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-[#E5E0D8] bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1 text-sm font-medium text-[#1F1B18]">
            <Link href="/goi/hop-ca-phe-dac-san" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center rounded-lg px-3 hover:bg-[#FAF7F2]">
              Các gói thuê bao
            </Link>
            <Link href="/danh-muc" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center rounded-lg px-3 hover:bg-[#FAF7F2]">
              Cà phê &amp; Trà (60 SKU)
            </Link>
            <Link href="/trac-nghiem" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center rounded-lg px-3 hover:bg-[#FAF7F2]">
              Trắc nghiệm khẩu vị
            </Link>
            <Link href="/tai-khoan" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center rounded-lg px-3 hover:bg-[#FAF7F2]">
              Tài khoản &amp; Thuê bao của tôi
            </Link>
            <Link href="/tra-cuu-qr" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center rounded-lg px-3 hover:bg-[#FAF7F2]">
              Tra cứu QR chứng từ
            </Link>
            <Link href="/admin/dashboard" onClick={() => setOpen(false)} className="flex min-h-[44px] items-center rounded-lg px-3 font-semibold text-[#6F3B24] hover:bg-[#FAF7F2]">
              Cổng Quản trị (Admin)
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
