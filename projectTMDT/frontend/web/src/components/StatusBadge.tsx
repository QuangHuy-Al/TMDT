import React from "react";
import type {
  DeliveryStatus,
  PeriodStatus,
  ReconciliationStatus,
  SubscriptionStatus,
} from "@/types/d1";

type AnyStatus = SubscriptionStatus | PeriodStatus | DeliveryStatus | ReconciliationStatus;
type Tone = "success" | "warning" | "danger" | "info" | "neutral";

const STATUS_META: Record<AnyStatus, { label: string; tone: Tone }> = {
  // Thuê bao (7)
  PENDING_ACTIVATION: { label: "Chờ kích hoạt", tone: "info" },
  ABANDONED: { label: "Đã đóng phiên", tone: "neutral" },
  ACTIVE: { label: "Đang hoạt động", tone: "success" },
  PAUSED: { label: "Tạm dừng", tone: "warning" },
  PAST_DUE: { label: "Quá hạn", tone: "danger" },
  CANCEL_REQUESTED: { label: "Đã yêu cầu hủy", tone: "warning" },
  CANCELLED: { label: "Đã hủy", tone: "neutral" },

  // Kỳ thuê bao (10)
  SCHEDULED: { label: "Đã lên lịch", tone: "neutral" },
  WAITING_STOCK: { label: "Chờ hàng", tone: "warning" },
  AWAITING_PAYMENT: { label: "Chờ thanh toán", tone: "info" },
  PAYMENT_FAILED: { label: "Thanh toán thất bại", tone: "danger" },
  VERIFYING: { label: "Đang xác minh", tone: "info" },
  NEEDS_REVIEW: { label: "Cần đối soát", tone: "warning" },
  SKIPPED: { label: "Kỳ bị bỏ qua", tone: "neutral" },
  PAID: { label: "Đã thanh toán", tone: "success" },
  CLOSED: { label: "Đã đóng kỳ", tone: "neutral" },

  // Đơn giao (5)
  PREPARING: { label: "Chờ chuẩn bị", tone: "neutral" },
  PACKING: { label: "Đang đóng gói", tone: "info" },
  SHIPPING: { label: "Đang giao", tone: "info" },
  DELIVERED: { label: "Đã giao", tone: "success" },
  DELIVERY_FAILED: { label: "Giao thất bại", tone: "danger" },

  // Đối soát & Hoàn tiền (4)
  ACCEPT_WITH_NEW_STOCK: { label: "Giữ hàng và xác nhận giao bù", tone: "success" },
  REFUND_FULL: { label: "Hoàn toàn bộ tiền", tone: "danger" },
  REFUND_PENDING: { label: "Đang chờ hoàn tiền", tone: "warning" },
  REFUNDED: { label: "Đã hoàn tiền", tone: "neutral" },
};

const TONE_CLASSES: Record<Tone, string> = {
  success: "bg-[#ECFDF3] text-[#065F46] border-[#A7F3D0]",
  warning: "bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]",
  danger: "bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]",
  info: "bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]",
  neutral: "bg-[#F3F4F6] text-[#374151] border-[#D1D5DB]",
};

const DOT_CLASSES: Record<Tone, string> = {
  success: "bg-[#065F46]",
  warning: "bg-[#92400E]",
  danger: "bg-[#991B1B]",
  info: "bg-[#1E40AF]",
  neutral: "bg-[#374151]",
};

export function StatusBadge({
  status,
  prefix,
  className = "",
}: {
  status: AnyStatus;
  prefix?: string;
  className?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${TONE_CLASSES[meta.tone]} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[meta.tone]}`} aria-hidden="true" />
      {prefix ? `${prefix}: ` : ""}
      {meta.label}
    </span>
  );
}
