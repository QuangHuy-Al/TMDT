"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Info, Minus, Plus, Trash2 } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { useCart } from "@/context/CartContext";
import { formatCycle, formatVnd } from "@/lib/format";

export default function CartPage() {
  const router = useRouter();
  const { cart, isLoggedIn, updateAddonQty, removeAddon, loginDemo } = useCart();
  const [email, setEmail] = useState("nguyenvana@example.com");
  const [password, setPassword] = useState("••••••••");

  const addonsTotal = cart.addons.reduce((s, a) => s + a.unitPriceVnd * a.quantity, 0);

  const handleLoginAndContinue = (e: React.FormEvent) => {
    e.preventDefault();
    loginDemo("Nguyễn Văn A");
    router.push("/checkout");
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-[#1F1B18]">Giỏ hàng tạm</h1>

        <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 text-sm text-[#1E40AF]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Giỏ tạm <strong>chưa giữ hàng tồn kho</strong> và <strong>chưa chạy đồng hồ 15 phút</strong>.
            Hàng chỉ được giữ khi bạn chuyển sang bước Checkout và tạo phiên thanh toán.
          </p>
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="rounded-full bg-[#F5EBE4] px-2.5 py-0.5 text-xs font-semibold text-[#552B19]">
                    Hộp thuê bao định kỳ
                  </span>
                  <h2 className="mt-2 text-lg font-bold text-[#1F1B18]">{cart.planName}</h2>
                  <p className="mt-1 text-sm text-[#57504B]">
                    Chu kỳ: <strong>{formatCycle(cart.cycle)}</strong> · Rang {cart.roastLevel} ·{" "}
                    {cart.brewMethod}
                  </p>
                </div>
                <Link
                  href={`/goi/${cart.planSlug}`}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-[#E5E0D8] px-3 text-xs font-semibold text-[#552B19] hover:bg-[#FAF7F2]"
                >
                  Sửa cấu hình
                </Link>
              </div>
              <p className="mt-4 text-sm font-semibold text-[#6F3B24] tabular-nums">
                Giá niêm yết hộp: {formatVnd(cart.recurringBoxVnd)} (Giảm 50% hộp đầu sẽ được áp
                dụng tại Checkout nếu tài khoản đủ điều kiện)
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <h2 className="text-base font-bold text-[#1F1B18]">
                Phụ kiện mua kèm 1 lần (Tự loại khỏi các kỳ gia hạn)
              </h2>
              {cart.addons.length === 0 ? (
                <p className="mt-3 text-sm text-[#6E6660]">
                  Chưa có phụ kiện mua kèm.{" "}
                  <Link href="/danh-muc" className="font-semibold text-[#6F3B24] underline">
                    Xem 12 phụ kiện
                  </Link>
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {cart.addons.map((item) => (
                    <li
                      key={item.skuId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1F1B18]">{item.name}</p>
                        <p className="text-xs text-[#57504B] tabular-nums">
                          {formatVnd(item.unitPriceVnd)} × {item.quantity} ={" "}
                          <strong>{formatVnd(item.unitPriceVnd * item.quantity)}</strong>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="Giảm số lượng"
                          onClick={() => updateAddonQty(item.skuId, -1)}
                          className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#E5E0D8] bg-white"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Tăng số lượng"
                          onClick={() => updateAddonQty(item.skuId, 1)}
                          className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#E5E0D8] bg-white"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeAddon(item.skuId)}
                          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-semibold text-[#991B1B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Xóa phụ kiện
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs">
              <h2 className="text-lg font-bold text-[#1F1B18]">Tạm tính</h2>
              <div className="mt-4 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between text-[#57504B]">
                  <span>Giá hộp ({formatCycle(cart.cycle)})</span>
                  <span className="font-semibold text-[#1F1B18]">{formatVnd(cart.recurringBoxVnd)}</span>
                </div>
                <div className="flex justify-between text-[#57504B]">
                  <span>Phụ kiện mua 1 lần</span>
                  <span className="font-semibold text-[#1F1B18]">{formatVnd(addonsTotal)}</span>
                </div>
                <div className="flex justify-between text-[#57504B]">
                  <span>Phí giao hàng (Goong)</span>
                  <span>Tính ở bước Checkout</span>
                </div>
              </div>

              {isLoggedIn ? (
                <Link
                  href="/checkout"
                  className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#6F3B24] px-6 text-sm font-semibold text-white hover:bg-[#552B19]"
                >
                  Tiếp tục đến Checkout
                </Link>
              ) : (
                <form onSubmit={handleLoginAndContinue} className="mt-6 space-y-3 border-t border-[#E5E0D8] pt-5">
                  <p className="text-sm font-bold text-[#1F1B18]">
                    Đăng nhập để tiếp tục (Giữ nguyên giỏ hàng)
                  </p>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="h-11 w-full rounded-xl border border-[#D1D5DB] px-3 text-sm"
                  />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mật khẩu"
                    className="h-11 w-full rounded-xl border border-[#D1D5DB] px-3 text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[48px] w-full rounded-xl bg-[#6F3B24] text-sm font-semibold text-white hover:bg-[#552B19]"
                  >
                    Đăng nhập &amp; Sang Checkout
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
