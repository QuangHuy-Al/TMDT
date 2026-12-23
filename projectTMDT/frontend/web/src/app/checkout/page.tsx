"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Clock, Lock, MapPin, RefreshCw, ShieldCheck } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { useCart } from "@/context/CartContext";
import { SAMPLE_ADDRESSES } from "@/lib/mock-data";
import { formatCycle, formatVnd } from "@/lib/format";
import { trackEvent } from "@/lib/api";
import { ApiCheckout } from "@/components/ApiCheckout";
import { API_CHECKOUT_ENABLED } from "@/lib/checkout-api";
import {
  createDemoCheckout, demoResultHref, formatCheckoutExpiry, getBlockingCheckout,
  getCheckoutPrice, getDemoSchedule, startDemoPayment, useDemoCheckouts,
} from "@/lib/checkout-demo";

export default function CheckoutPage() {
  return API_CHECKOUT_ENABLED ? <ApiCheckout /> : <DemoCheckoutPage />;
}

function DemoCheckoutPage() {
  const router = useRouter();
  const { cart } = useCart();

  const [selectedAddrId, setSelectedAddrId] = useState(SAMPLE_ADDRESSES[0].addressId);
  const [promoAlreadyUsed, setPromoAlreadyUsed] = useState(false);
  const [addressError, setAddressError] = useState<"NONE" | "OUTSIDE" | "LOOKUP_503">("NONE");
  const [consentRenewal, setConsentRenewal] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const checkouts = useDemoCheckouts();
  const latestCheckout = checkouts.at(-1);
  const session = latestCheckout && JSON.stringify(latestCheckout.cart) === JSON.stringify(cart)
    ? latestCheckout : undefined;
  const lastAttempt = session?.attempts.at(-1);
  const blockingAttempt = getBlockingCheckout(checkouts)?.attempts.at(-1);
  const confirmed = Boolean(session);

  useEffect(() => {
    trackEvent("begin_checkout", { planSlug: cart.planSlug });
  }, [cart.planSlug]);

  useEffect(() => {
    if (!session || lastAttempt?.status === "PAID") return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [session, lastAttempt?.status]);

  const addr = session?.address ?? SAMPLE_ADDRESSES.find((a) => a.addressId === selectedAddrId) ?? SAMPLE_ADDRESSES[0];
  const alreadyUsed = session?.promotionAlreadyUsed ?? promoAlreadyUsed;
  const validAddress = addressError === "NONE" && addr.serviceable;
  const { addonsVnd, discountVnd, shippingVnd, totalVnd } = getCheckoutPrice(cart, validAddress ? addr.shippingVnd : 0, alreadyUsed);
  const nextRecurringVnd = cart.recurringBoxVnd + shippingVnd;
  const schedule = getDemoSchedule(cart.cycle);

  const secondsLeft = session && now !== null ? Math.max(0, Math.ceil((session.expiresAt - now) / 1000)) : null;
  const countdown = secondsLeft === null ? "…" : `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}`;
  const expired = secondsLeft === 0;
  const completed = lastAttempt?.status === "PAID";
  const resultAttempt = blockingAttempt ?? (completed ? lastAttempt : undefined);
  const canCreate = (consentRenewal || confirmed) && validAddress && !resultAttempt;
  const canPay = confirmed && secondsLeft !== null && !expired && !resultAttempt;

  function confirmCheckout() {
    if (!canCreate) return;
    const created = createDemoCheckout(cart, addr, alreadyUsed);
    if (created) setNow(null);
  }

  function continueToPayment() {
    if (!session || !canPay) return;
    const txnRef = startDemoPayment(session.id);
    if (txnRef) router.push(demoResultHref(txnRef));
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {/* 3-Step Progress */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#57504B]">
            <span className="rounded-full bg-[#ECFDF3] px-2.5 py-1 text-[#065F46]">1. Chọn gói</span>
            <span>→</span>
            <span className="rounded-full bg-[#6F3B24] px-2.5 py-1 text-white">2. Địa chỉ &amp; Xác nhận</span>
            <span>→</span>
            <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[#6E6660]">3. Thanh toán VNPAY</span>
          </div>

          {/* Demo state toggles for acceptance testing */}
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              disabled={confirmed || Boolean(blockingAttempt)}
              onClick={() => setPromoAlreadyUsed((v) => !v)}
              className="min-h-[44px] rounded-lg border border-[#E5E0D8] bg-white px-2.5 font-medium text-[#57504B] disabled:opacity-50"
            >
              {alreadyUsed ? "Đang xem: Đã dùng ưu đãi" : "Thử nhánh: Đã dùng ưu đãi 50%"}
            </button>
            <button
              type="button"
              disabled={confirmed || Boolean(blockingAttempt)}
              onClick={() =>
                setAddressError((v) =>
                  v === "NONE" ? "OUTSIDE" : v === "OUTSIDE" ? "LOOKUP_503" : "NONE"
                )
              }
              className="min-h-[44px] rounded-lg border border-[#E5E0D8] bg-white px-2.5 font-medium text-[#57504B] disabled:opacity-50"
            >
              Thử lỗi địa chỉ: {addressError === "NONE" ? "Hợp lệ" : addressError === "OUTSIDE" ? "Ngoài 10 km" : "Lỗi định vị 503"}
            </button>
          </div>
        </div>

        {/* 15-minute Countdown Banner */}
        {session && !resultAttempt && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-semibold tabular-nums ${
              secondsLeft !== null && secondsLeft <= 180
                ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                : "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
            }`}
          >
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0" />
              {expired
                ? "Phiên giữ hàng 15 phút đã hết hạn. Vui lòng tạo phiên mới để kiểm tra lại tồn kho và giá."
                : `Giữ hàng mô phỏng · Còn lại: ${countdown} · Hết hạn ${formatCheckoutExpiry(session.expiresAt)} (UTC+7)`}
            </span>
            {expired && (
              <button
                type="button"
                disabled={!canCreate}
                onClick={confirmCheckout}
                className="min-h-[40px] rounded-lg bg-[#991B1B] px-3 text-xs font-semibold text-white"
              >
                Tạo phiên mới
              </button>
            )}
          </div>
        )}

        {resultAttempt && (
          <div className="mt-4 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]">
            {resultAttempt.status === "NEEDS_REVIEW" ? "Khoản thu đang chờ đối soát. "
              : resultAttempt.status === "VERIFYING" ? "Lần thanh toán trước đang được xác minh. " : "Phiên này đã được thanh toán. "}
            <Link href={demoResultHref(resultAttempt.txnRef)} className="font-semibold underline">
              Xem kết quả giao dịch
            </Link>
          </div>
        )}

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Left Column */}
          <div className="space-y-6 lg:col-span-7">
            {/* Address */}
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-bold text-[#1F1B18]">
                  <MapPin className="h-5 w-5 text-[#6F3B24]" />
                  1. Địa chỉ giao hàng
                </h2>
                <button
                  type="button"
                  disabled={confirmed || Boolean(blockingAttempt)}
                  onClick={() =>
                    setSelectedAddrId((id) =>
                      id === SAMPLE_ADDRESSES[0].addressId
                        ? SAMPLE_ADDRESSES[1].addressId
                        : SAMPLE_ADDRESSES[0].addressId
                    )
                  }
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#6F3B24] px-4 text-sm font-semibold text-[#552B19] hover:bg-[#F5EBE4] disabled:opacity-50"
                >
                  Thay đổi
                </button>
              </div>

              <div className="mt-4 rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-4">
                <p className="text-sm font-bold text-[#1F1B18]">
                  {addr.recipientName} · <span className="tabular-nums">{addr.phone}</span>
                </p>
                <p className="mt-1 text-sm text-[#57504B]">{addr.addressLine}</p>
                {addressError === "NONE" && (
                  <span className="mt-3 inline-block rounded-full border border-[#A7F3D0] bg-[#ECFDF3] px-3 py-1 text-xs font-semibold text-[#065F46] tabular-nums">
                    {addr.shippingZoneCode === "ZONE_A"
                      ? `Vùng A (${addr.distanceKm} km · 0–5 km): Phí giao 20.000 đ`
                      : `Vùng B (${addr.distanceKm} km · >5–10 km): Phí giao 35.000 đ`}
                  </span>
                )}
              </div>

              {addressError === "OUTSIDE" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#991B1B]">
                  <span className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Địa chỉ vượt quá phạm vi giao hàng 10 km.
                  </span>
                  <button
                    type="button"
                    onClick={() => setAddressError("NONE")}
                    className="min-h-[44px] rounded-lg bg-[#991B1B] px-3 text-xs font-semibold text-white"
                  >
                    Đổi địa chỉ
                  </button>
                </div>
              )}

              {addressError === "LOOKUP_503" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-sm text-[#92400E]">
                  <span>Dịch vụ định vị tạm gián đoạn. Dữ liệu đã nhập vẫn được giữ nguyên.</span>
                  <button
                    type="button"
                    onClick={() => setAddressError("NONE")}
                    className="min-h-[44px] rounded-lg bg-[#92400E] px-3 text-xs font-semibold text-white"
                  >
                    Thử lại
                  </button>
                </div>
              )}
            </div>

            {/* Renewal Consent */}
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <h2 className="text-lg font-bold text-[#1F1B18]">
                2. Cam kết gia hạn tự động (Tách khỏi email tiếp thị)
              </h2>
              <ul className="mt-3 space-y-1.5 text-sm text-[#57504B] tabular-nums">
                <li>• Chu kỳ đã chọn: <strong>{formatCycle(cart.cycle)}</strong></li>
                <li>• Hộp đầu dự kiến giao: <strong>{schedule.firstDeliveryOn}</strong> (sau 2 ngày kể từ thanh toán mẫu {schedule.paidOn})</li>
                <li>• Mốc chốt kỳ tiếp theo: <strong>09:00 ngày {schedule.nextChargeOn} (UTC+7)</strong> (trước ngày giao 2 ngày)</li>
                <li>• Kỳ gia hạn tiếp theo: Thu <strong>{schedule.nextChargeOn}</strong> · Giao dự kiến <strong>{schedule.nextDeliveryOn}</strong> ({formatVnd(nextRecurringVnd)})</li>
              </ul>

              <label className="mt-4 flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-3.5">
                <input
                  type="checkbox"
                  checked={consentRenewal || confirmed}
                  disabled={confirmed || Boolean(blockingAttempt)}
                  onChange={(e) => setConsentRenewal(e.target.checked)}
                  className="mt-0.5 h-5 w-5 accent-[#6F3B24]"
                />
                <span className="text-sm font-medium text-[#1F1B18]">
                  Tôi đồng ý liên kết phương thức thanh toán định kỳ mô phỏng cho các kỳ gia hạn
                  sau (bắt buộc để thanh toán).
                </span>
              </label>

              {!consentRenewal && !confirmed && (
                <p className="mt-2 text-xs font-semibold text-[#991B1B]">
                  Vui lòng tick đồng ý liên kết phương thức thanh toán định kỳ để mở khóa nút thanh toán.
                </p>
              )}
            </div>
          </div>

          {/* Right Summary */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border-2 border-[#6F3B24] bg-white p-6 shadow-xs">
              <h2 className="text-lg font-bold text-[#1F1B18]">Tóm tắt thanh toán (Hộp đầu)</h2>

              <div className="mt-4 space-y-2.5 text-sm tabular-nums">
                <div className="flex justify-between text-[#57504B]">
                  <span>{cart.planName}</span>
                  <span className="font-semibold text-[#1F1B18]">{formatVnd(cart.recurringBoxVnd)}</span>
                </div>
                <div className="flex justify-between text-[#57504B]">
                  <span>Phụ kiện mua 1 lần</span>
                  <span className="font-semibold text-[#1F1B18]">{formatVnd(addonsVnd)}</span>
                </div>
                <div className="flex justify-between text-[#57504B]">
                  <span>Phí giao hàng ({addr.shippingZoneCode === "ZONE_A" ? "Vùng A" : "Vùng B"})</span>
                  <span className="font-semibold text-[#1F1B18]">{formatVnd(shippingVnd)}</span>
                </div>

                {alreadyUsed ? (
                  <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs font-semibold text-[#92400E]">
                    Đã dùng ưu đãi 50% hộp đầu — Áp dụng nguyên giá hộp.
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-[#065F46]">
                    <span className="rounded-full bg-[#ECFDF3] px-2.5 py-0.5 text-xs font-semibold">
                      Ưu đãi hộp đầu -50%
                    </span>
                    <span className="font-bold">-{formatVnd(discountVnd)}</span>
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-[#E5E0D8] pt-4 tabular-nums">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-bold text-[#1F1B18]">TỔNG HÔM NAY</span>
                  <span className="text-2xl font-bold text-[#6F3B24]">{validAddress ? formatVnd(totalVnd) : "Chưa xác định"}</span>
                </div>
                <div className="mt-3 rounded-xl bg-[#FAF7F2] p-3 text-xs text-[#57504B]">
                  Từ kỳ sau (đã loại phụ kiện mua 1 lần):{" "}
                  <strong className="text-[#1F1B18]">{formatVnd(nextRecurringVnd)} / kỳ</strong>
                </div>
              </div>

              {!session && (
                <button
                  type="button"
                  disabled={!canCreate}
                  onClick={confirmCheckout}
                  className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#6F3B24] px-6 text-sm font-semibold text-white hover:bg-[#552B19] disabled:bg-[#D1D5DB] disabled:text-[#6B7280]"
                >
                  Xác nhận giá và tạo phiên checkout
                </button>
              )}
              <button
                type="button"
                disabled={!canPay}
                onClick={continueToPayment}
                className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#6F3B24] px-6 text-sm font-semibold text-white transition hover:bg-[#552B19] disabled:cursor-not-allowed disabled:bg-[#D1D5DB] disabled:text-[#6B7280]"
              >
                VNPAY Sandbox (mô phỏng){validAddress && ` · ${formatVnd(totalVnd)}`}
              </button>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[#57504B]">
                <span className="inline-flex items-center gap-1">
                  <RefreshCw className="h-3 w-3 text-[#2B5B44]" /> Tạm dừng ≤60 ngày
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-[#2B5B44]" /> Đổi gói kỳ chưa chốt
                </span>
                <span className="inline-flex items-center gap-1">
                  <Lock className="h-3 w-3 text-[#2B5B44]" /> Thanh toán mô phỏng
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
