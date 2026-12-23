"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { API_CHECKOUT_ENABLED } from "@/lib/checkout-api";
import {
  BarChart3,
  Package,
  RefreshCw,
  ShieldAlert,
  Boxes,
  ArrowLeft,
  FlaskConical,
} from "lucide-react";

const navItems = [
  { href: "/admin/dashboard", label: "Dashboard phân tích", icon: BarChart3 },
  { href: "/admin/thue-bao", label: "Thuê bao & Kỳ", icon: RefreshCw },
  { href: "/admin/don-hang", label: "Đơn giao hàng", icon: Package },
  { href: "/admin/doi-soat", label: "Đối soát thanh toán", icon: ShieldAlert, badge: 1 },
  { href: "/admin/van-hanh", label: "Kho SKU & Chi phí", icon: Boxes },
];

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const demoEnabled = !API_CHECKOUT_ENABLED && process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111827] lg:flex">
      <aside className="border-b border-[#E5E7EB] bg-white lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-5">
          <Link href="/admin/dashboard" className="text-base font-bold text-[#6F3B24]">
            ROAST &amp; LEAF · Admin
          </Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#F5EBE4] font-semibold text-[#552B19]"
                    : "text-[#4B5563] hover:bg-[#F3F4F6]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {!API_CHECKOUT_ENABLED && item.badge ? (
                  <span className="rounded-full bg-[#FEF2F2] px-2 py-0.5 text-xs font-bold text-[#991B1B]">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}

          {demoEnabled && (
            <div className="mt-2 border-t border-dashed border-[#D1D5DB] pt-2 lg:mt-4 lg:pt-4">
              <p className="hidden px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] lg:block">
                Môi trường Demo (Tách riêng)
              </p>
              <Link
                href="/admin/van-hanh#demo-simulator"
                className="flex shrink-0 items-center gap-2.5 rounded-xl border border-dashed border-[#F59E0B] bg-[#FFFBEB] px-3 py-2 text-sm font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
              >
                <FlaskConical className="h-4 w-4" />
                Mô phỏng gia hạn
              </Link>
            </div>
          )}

          <div className="mt-2 pt-2 lg:mt-6 lg:border-t lg:border-[#E5E7EB]">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827]"
            >
              <ArrowLeft className="h-4 w-4" />
              Về cửa hàng
            </Link>
          </div>
        </nav>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#111827]">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-[#4B5563]">{subtitle}</p>}
          </div>
          {!API_CHECKOUT_ENABLED && <span className="rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-medium text-[#4B5563] tabular-nums">
            Cập nhật lúc 18:20 (UTC+7)
          </span>}
        </div>
        {children}
      </main>
    </div>
  );
}
