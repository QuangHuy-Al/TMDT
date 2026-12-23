"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Calendar, CheckCircle2, MapPin, ShieldAlert } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { StatusBadge } from "@/components/StatusBadge";
import { ApiSubscriptionHistory } from "@/components/ApiSubscriptionHistory";
import { API_CHECKOUT_ENABLED } from "@/lib/checkout-api";
import { SAMPLE_ADDRESSES, SUBSCRIPTIONS } from "@/lib/mock-data";
import { formatCycle, formatVnd } from "@/lib/format";

type TabKey = "SUB_ACTIVE" | "SUB_PASTDUE" | "ADDRESSES" | "SETTINGS";
type DialogType = "PLAN" | "DELIVERY" | "METHOD" | "PAUSE" | "RESUME" | "CANCEL" | null;

export default function AccountPage({ searchParams }: PageProps<"/tai-khoan">) {
  const { subscriptionId } = use(searchParams);
  return API_CHECKOUT_ENABLED
    ? <ApiSubscriptionHistory selectedId={typeof subscriptionId === "string" ? subscriptionId : undefined} />
    : <DemoAccountPage />;
}

function DemoAccountPage() {
  const [tab, setTab] = useState<TabKey>("SUB_ACTIVE");
  const [dialog, setDialog] = useState<DialogType>(null);
  const [pastDueSubState, setPastDueSubState] = useState<"RETRYABLE" | "VERIFYING" | "OUT_OF_STOCK">("RETRYABLE");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const sub1 = SUBSCRIPTIONS.find((s) => s.subscriptionId === "SUB-001")!;
  const sub3 = SUBSCRIPTIONS.find((s) => s.subscriptionId === "SUB-003")!;

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#1F1B18]">Tài khoản &amp; Thuê bao của tôi</h1>
            <p className="mt-1 text-sm text-[#57504B]">
              Nguyễn Văn A · 0909 123 456 · 123 Lê Lợi, Phường Bến Nghé, Quận 1, TP.HCM
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["SUB_ACTIVE", "Thuê bao SUB-001 (Hoạt động)"],
                ["SUB_PASTDUE", "Nhánh Quá hạn (SUB-003)"],
                ["ADDRESSES", "Sổ địa chỉ"],
                ["SETTINGS", "Cài đặt & Email"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-semibold sm:text-sm ${
                  tab === k
                    ? "border-[#6F3B24] bg-[#6F3B24] text-white"
                    : "border-[#E5E0D8] bg-white text-[#57504B]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: SUB-001 ACTIVE */}
        {tab === "SUB_ACTIVE" && (
          <div className="mt-6 space-y-6">
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-bold text-[#1F1B18]">
                      {sub1.planName} ({sub1.subscriptionId})
                    </h2>
                    <StatusBadge status={sub1.status} prefix="Thuê bao" />
                  </div>
                  <p className="mt-1.5 text-sm text-[#57504B] tabular-nums">
                    {formatCycle(sub1.cycle)} · {sub1.preferencesLabel} · Định kỳ:{" "}
                    <strong>{formatVnd(sub1.recurringBoxVnd + sub1.shippingVnd)}</strong> (Hộp{" "}
                    {formatVnd(sub1.recurringBoxVnd)} + Ship {formatVnd(sub1.shippingVnd)})
                  </p>
                  <p className="mt-1 text-xs text-[#6E6660] tabular-nums">
                    Mốc chốt kỳ: <strong>09:00 (UTC+7)</strong> trước ngày giao 2 ngày · Phương
                    thức thanh toán mô phỏng: <strong>{sub1.paymentMethodCode}</strong>
                  </p>
                </div>
              </div>

              {/* 6 Self-service Actions */}
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDialog("PLAN")}
                  className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-white px-4 text-xs font-semibold text-[#1F1B18] hover:bg-[#FAF7F2]"
                >
                  Đổi gói / Chu kỳ
                </button>
                <button
                  type="button"
                  onClick={() => setDialog("DELIVERY")}
                  className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-white px-4 text-xs font-semibold text-[#1F1B18] hover:bg-[#FAF7F2]"
                >
                  Sửa địa chỉ &amp; Khẩu vị
                </button>
                <button
                  type="button"
                  onClick={() => setDialog("METHOD")}
                  className="min-h-[44px] rounded-xl border border-[#6F3B24] bg-[#F5EBE4] px-4 text-xs font-semibold text-[#552B19]"
                >
                  Đổi phương thức mô phỏng
                </button>
                <button
                  type="button"
                  onClick={() => setDialog("PAUSE")}
                  className="min-h-[44px] rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 text-xs font-semibold text-[#92400E]"
                >
                  Tạm dừng (≤ 60 ngày)
                </button>
                <button
                  type="button"
                  disabled
                  title="Chỉ bật khi thuê bao đang ở trạng thái Tạm dừng"
                  className="min-h-[44px] cursor-not-allowed rounded-xl border border-[#E5E7EB] bg-[#F3F4F6] px-4 text-xs font-semibold text-[#9CA3AF]"
                >
                  Tiếp tục sớm (Chỉ bật khi Tạm dừng)
                </button>
                <button
                  type="button"
                  onClick={() => setDialog("CANCEL")}
                  className="min-h-[44px] rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 text-xs font-semibold text-[#991B1B]"
                >
                  Hủy thuê bao
                </button>
              </div>
            </div>

            {/* Vertical Timeline of Periods */}
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <h3 className="text-lg font-bold text-[#1F1B18]">Lịch sử các kỳ thuê bao</h3>
              <div className="mt-5 space-y-4 border-l-2 border-[#E5E0D8] pl-5">
                {sub1.periods.map((per) => (
                  <div key={per.periodId} className="relative rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-4">
                    <span className="absolute -left-[29px] top-5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#6F3B24]" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#1F1B18] tabular-nums">
                          Kỳ #{per.sequenceNo} · Giao dự kiến {per.scheduledDeliveryOn} ·{" "}
                          {formatVnd(per.totalVnd)}
                        </span>
                        <StatusBadge status={per.status} prefix="Kỳ" />
                        {per.orderId === "ORD-002" && <StatusBadge status="SHIPPING" prefix="Đơn" />}
                        {per.orderId === "ORD-001" && <StatusBadge status="DELIVERED" prefix="Đơn" />}
                      </div>
                    </div>

                    {per.skipReason && (
                      <p className="mt-2 text-xs text-[#57504B]">{per.skipReason}</p>
                    )}

                    {per.attempts.length > 0 && (
                      <ul className="mt-2.5 space-y-1 text-xs text-[#57504B] tabular-nums">
                        {per.attempts.map((a) => (
                          <li key={a.attemptId}>
                            • Lần thử #{a.attemptNo} ({a.autoSlot || "Checkout"} · {a.startedAt}):{" "}
                            <strong className={a.status === "SUCCEEDED" ? "text-[#065F46]" : "text-[#991B1B]"}>
                              {a.status === "SUCCEEDED" ? "Thành công (Đã áp dụng)" : "Thất bại"}
                            </strong>
                          </li>
                        ))}
                      </ul>
                    )}

                    {per.orderId && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link
                          href={`/tai-khoan/don-hang/${per.orderId}`}
                          className="inline-flex min-h-[40px] items-center rounded-lg bg-[#6F3B24] px-3.5 text-xs font-semibold text-white"
                        >
                          Mở đơn #{per.orderId}
                        </Link>
                        <Link
                          href={`/tai-khoan/don-hang/${per.orderId}?pdf=1`}
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-[#6F3B24] bg-white px-3.5 text-xs font-semibold text-[#552B19]"
                        >
                          Xem / Tải PDF ({per.documentNo})
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SUB-003 PAST DUE */}
        {tab === "SUB_PASTDUE" && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap gap-2 text-xs">
              {(
                [
                  ["RETRYABLE", "Trạng thái: Đủ điều kiện thử lại"],
                  ["VERIFYING", "Nhánh khóa: Đang xác minh (Hoãn tự hủy)"],
                  ["OUT_OF_STOCK", "Nhánh khóa: Thiếu hàng tồn kho"],
                ] as const
              ).map(([s, label]) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setPastDueSubState(s)}
                  className={`min-h-[40px] rounded-full border px-3.5 font-semibold ${
                    pastDueSubState === s
                      ? "border-[#991B1B] bg-[#991B1B] text-white"
                      : "border-[#E5E0D8] bg-white text-[#57504B]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Banner PAST_DUE */}
            <div className="rounded-2xl border-2 border-[#FECACA] bg-[#FEF2F2] p-5">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#991B1B]" />
                  <div className="text-sm text-[#991B1B] tabular-nums">
                    <p className="font-bold">
                      Quá hạn 260.000 đ (Thuê bao {sub3.subscriptionId}). Thuê bao dự kiến tự hủy
                      lúc 14:35 ngày 17/06/2026 (UTC+7) nếu bạn chưa thanh toán.
                    </p>
                    {pastDueSubState === "VERIFYING" && (
                      <p className="mt-1 text-xs font-semibold text-[#1E40AF]">
                        Đang chờ xác minh giao dịch — hệ thống giữ nguyên hạn gốc và tạm hoãn tự
                        hủy cho đến khi có kết quả đối soát.
                      </p>
                    )}
                    {pastDueSubState === "OUT_OF_STOCK" && (
                      <p className="mt-1 text-xs font-semibold text-[#92400E]">
                        Kỳ nợ hiện tạm thiếu hàng tồn kho — chưa thu tiền và chưa tạo đơn giao; hệ
                        thống sẽ cập nhật lịch ngay khi kho bổ sung đủ.
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={pastDueSubState !== "RETRYABLE"}
                    className="min-h-[44px] rounded-xl bg-[#991B1B] px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#D1D5DB] disabled:text-[#6B7280]"
                  >
                    Thử lại thanh toán
                  </button>
                  <button
                    type="button"
                    onClick={() => setDialog("METHOD")}
                    className="min-h-[44px] rounded-xl border border-[#FECACA] bg-white px-4 text-xs font-semibold text-[#991B1B]"
                  >
                    Đổi phương thức mô phỏng
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-[#1F1B18]">
                  Kỳ #2 chưa thanh toán — {sub3.subscriptionId}
                </h2>
                <StatusBadge status="PAST_DUE" prefix="Kỳ" />
              </div>
              <p className="mt-1 text-xs text-[#57504B]">
                Đổi gói &amp; Tạm dừng đang bị khóa cho đến khi thanh toán xong khoản quá hạn. Chưa
                có đơn giao nào được tạo cho kỳ nợ này.
              </p>
              <ul className="mt-4 space-y-2 text-sm text-[#57504B] tabular-nums">
                {sub3.periods[0].attempts.map((a) => (
                  <li key={a.attemptId} className="rounded-lg bg-[#FAF7F2] px-3 py-2">
                    Lần thử #{a.attemptNo} ({a.autoSlot} · {a.startedAt}) —{" "}
                    <strong className="text-[#991B1B]">Thất bại</strong> ({formatVnd(a.expectedAmountVnd)})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* TAB 3: ADDRESSES */}
        {tab === "ADDRESSES" && (
          <div className="mt-6 rounded-2xl border border-[#E5E0D8] bg-white p-6">
            <h2 className="text-lg font-bold text-[#1F1B18]">Sổ địa chỉ giao hàng</h2>
            <p className="mt-1 text-xs text-[#57504B]">
              Mỗi lần sửa tạo phiên bản địa chỉ mới (`PATCH /api/v1/addresses/&#123;addressId&#125;`).
              Địa chỉ mới chỉ áp dụng cho thuê bao khi bạn xác nhận đổi nơi giao (có hiệu lực từ kỳ
              chưa chốt tiếp theo sau 09:00 UTC+7).
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {SAMPLE_ADDRESSES.map((a) => (
                <div key={a.addressId} className="rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#1F1B18]">
                        {a.recipientName} · {a.phone}
                      </p>
                      <p className="mt-1 text-xs text-[#57504B]">{a.addressLine}</p>
                    </div>
                    <MapPin className="h-4 w-4 text-[#6F3B24]" />
                  </div>
                  <p className="mt-3 text-xs font-semibold text-[#065F46] tabular-nums">
                    {a.shippingZoneCode === "ZONE_A" ? "Vùng A: 20.000 đ" : "Vùng B: 35.000 đ"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: SETTINGS & MARKETING CONSENT */}
        {tab === "SETTINGS" && (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <h2 className="text-lg font-bold text-[#1F1B18]">Tùy chọn nhận email tiếp thị</h2>
              <p className="mt-1 text-xs text-[#57504B]">
                Chỉ áp dụng cho chuỗi email kể chuyện nông trại. Email giao dịch và thông báo gia
                hạn vẫn được gửi bình thường.
              </p>
              <label className="mt-4 flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-3.5">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => {
                    setMarketingOptIn(e.target.checked);
                    setSavedMsg("Đã lưu lựa chọn nhận thư nông trại.");
                  }}
                  className="h-5 w-5 accent-[#6F3B24]"
                />
                <span className="text-sm font-medium text-[#1F1B18]">
                  Nhận email kể chuyện nông trại (mặc định bỏ chọn khi đăng ký)
                </span>
              </label>
              {savedMsg && (
                <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#065F46]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {savedMsg}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <h2 className="text-lg font-bold text-[#1F1B18]">Đổi mật khẩu</h2>
              <p className="mt-1 text-xs text-[#57504B]">
                Sau khi đổi mật khẩu thành công, toàn bộ phiên đăng nhập cũ sẽ được thu hồi.
              </p>
              <div className="mt-4 space-y-3">
                <input type="password" placeholder="Mật khẩu hiện tại" className="h-11 w-full rounded-xl border border-[#D1D5DB] px-3 text-sm" />
                <input type="password" placeholder="Mật khẩu mới" className="h-11 w-full rounded-xl border border-[#D1D5DB] px-3 text-sm" />
                <button
                  type="button"
                  onClick={() => setSavedMsg("Đã cập nhật mật khẩu (yêu cầu đăng nhập lại).")}
                  className="min-h-[44px] w-full rounded-xl bg-[#6F3B24] text-sm font-semibold text-white"
                >
                  Cập nhật mật khẩu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Confirmation Dialog Modal */}
        {dialog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <h3 className="text-lg font-bold text-[#1F1B18]">
                {dialog === "PLAN" && "Xác nhận đổi gói / chu kỳ"}
                {dialog === "DELIVERY" && "Sửa địa chỉ & Khẩu vị giao hàng"}
                {dialog === "METHOD" && "Đổi phương thức thanh toán mô phỏng"}
                {dialog === "PAUSE" && "Tạm dừng thuê bao (Tối đa 60 ngày)"}
                {dialog === "CANCEL" && "Xác nhận hủy thuê bao"}
              </h3>
              <div className="mt-3 space-y-2 text-sm text-[#57504B] tabular-nums">
                {dialog === "PAUSE" ? (
                  <>
                    <p>Chọn ngày kết thúc tạm dừng trong vòng tối đa 60 ngày kể từ ngày hiệu lực.</p>
                    <div className="rounded-xl bg-[#FAF7F2] p-3 text-xs space-y-1">
                      <p className="flex items-center gap-1.5 font-semibold text-[#1F1B18]">
                        <Calendar className="h-3.5 w-3.5 text-[#6F3B24]" /> 3 mốc thời gian tách biệt:
                      </p>
                      <p>• Tự tiếp tục hiệu lực: <strong>15/07/2026</strong></p>
                      <p>• Ngày thu &amp; chốt (báo trước ≥ 3 ngày, 09:00 UTC+7): <strong>20/07/2026</strong></p>
                      <p>• Ngày giao dự kiến (sau chốt 2 ngày): <strong>22/07/2026</strong></p>
                    </div>
                  </>
                ) : dialog === "METHOD" ? (
                  <p>
                    Hệ thống sẽ cấp <strong>token thanh toán mô phỏng nội bộ</strong> mới và vô hiệu
                    token cũ. (Hộp đầu dùng VNPAY Sandbox, các kỳ gia hạn dùng phương thức mô phỏng).
                  </p>
                ) : dialog === "CANCEL" ? (
                  <p className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#991B1B]" />
                    Các đơn đã thanh toán vẫn được giao bình thường. Nếu còn giao dịch đang xác
                    minh, thuê bao sẽ chuyển sang trạng thái <strong>Đã yêu cầu hủy</strong> và khóa
                    mọi lần thu mới.
                  </p>
                ) : (
                  <p>
                    Thay đổi sẽ áp dụng từ kỳ chưa chốt tiếp theo (mốc chốt <strong>09:00 UTC+7</strong>,
                    trước ngày giao 2 ngày). Các đơn đã tạo giữ nguyên thông tin cũ.
                  </p>
                )}
              </div>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDialog(null)}
                  className="min-h-[44px] rounded-xl border border-[#E5E0D8] px-4 text-sm font-semibold text-[#1F1B18]"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDialog(null);
                    setSavedMsg("Đã ghi nhận thao tác thành công.");
                  }}
                  className="min-h-[44px] rounded-xl bg-[#6F3B24] px-5 text-sm font-semibold text-white"
                >
                  Xác nhận
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
