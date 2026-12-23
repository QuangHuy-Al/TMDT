"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Coffee, CupSoda, Flame, Leaf } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { PLANS } from "@/lib/mock-data";
import { formatVnd } from "@/lib/format";
import { apiRequest } from "@/lib/api";
import { API_CHECKOUT_ENABLED, errorMessage } from "@/lib/checkout-api";

const STEPS = [
  {
    id: "drink",
    title: "Bạn thích thưởng thức thức uống nào nhất?",
    helper: "Giúp chọn đúng nhóm gói cà phê, trà thủ công hoặc kết hợp cả hai.",
    options: [
      { value: "COFFEE", label: "Cà phê rang xay đặc sản", desc: "Tỉnh táo mỗi sáng, hương rang mới" },
      { value: "TEA", label: "Trà lá thủ công nguyên chất", desc: "Thanh dịu, ngọt hậu tự nhiên" },
      { value: "MIX", label: "Cả cà phê và trà", desc: "Sáng cà phê, chiều trà thư giãn" },
    ],
  },
  {
    id: "brew",
    title: "Bạn thường pha cà phê hoặc trà theo cách nào?",
    helper: "Giúp chọn đúng cỡ xay phù hợp với dụng cụ pha của bạn.",
    options: [
      { value: "PHIN", label: "Phin truyền thống", desc: "Đậm đà, hậu ngọt sô-cô-la" },
      { value: "POUROVER", label: "Pour-over / Giấy lọc V60", desc: "Trong trẻo, rõ nốt hương hoa quả" },
      { value: "ESPRESSO", label: "Espresso / Moka Pot", desc: "Cân bằng, lớp crema dày" },
    ],
  },
  {
    id: "strength",
    title: "Bạn ưu tiên độ đậm nào?",
    helper: "Chúng tôi dùng lựa chọn này để lọc ra mức rang tránh vị quá đắng hoặc quá chua.",
    options: [
      { value: "LIGHT", label: "Nhẹ nhàng, thanh thoát", desc: "Rang nhẹ / Trà xanh, Ô Long" },
      { value: "MEDIUM", label: "Cân bằng, dễ uống hàng ngày", desc: "Rang vừa, hậu ngọt caramel" },
      { value: "DARK", label: "Đậm vị, mạnh mẽ", desc: "Rang đậm / Hồng trà cổ thụ" },
    ],
  },
  {
    id: "flavor",
    title: "Nốt hương vị nào cuốn hút bạn nhất?",
    helper: "Gợi ý các vùng trồng Cầu Đất, Đắk Lắk, Bảo Lộc hoặc Hà Giang phù hợp nhất.",
    options: [
      { value: "CHOCO", label: "Sô-cô-la đen & Hạt rang", desc: "Cổ điển, ấm áp" },
      { value: "CITRUS", label: "Cam chanh & Mật ong", desc: "Tươi sáng, chua thanh dịu" },
      { value: "FLORAL", label: "Hoa lài & Thảo mộc", desc: "Thơm nhẹ, thư giãn" },
      { value: "NOMATCH", label: "Tôi muốn tự khám phá toàn bộ danh mục", desc: "Mở danh mục 60 SKU để tự chọn" },
    ],
  },
];

export default function QuizPage() {
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({
    drink: "COFFEE",
    brew: "PHIN",
    strength: "MEDIUM",
    flavor: "CHOCO",
  });
  const [completed, setCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const currentStep = STEPS[stepIdx];
  const progress = Math.round(((stepIdx + 1) / STEPS.length) * 100);

  const noExactMatch = answers.flavor === "NOMATCH";
  const matchedPlan =
    answers.drink === "TEA" ? PLANS[1] : answers.drink === "MIX" ? PLANS[2] : PLANS[0];

  const handleSelect = (val: string) => {
    setAnswers((prev) => ({ ...prev, [currentStep.id]: val }));
  };

  const handleNext = async () => {
    if (stepIdx < STEPS.length - 1) {
      setStepIdx((s) => s + 1);
      return;
    }
    if (API_CHECKOUT_ENABLED) {
      setSubmitting(true);
      setError("");
      try {
        await apiRequest("/api/v1/quiz-results", { method: "POST", body: { quizVersion: 1, answers } });
      } catch (failure) {
        setError(errorMessage(failure));
        return;
      } finally {
        setSubmitting(false);
      }
    }
    setCompleted(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {!completed ? (
          <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-center justify-between text-xs font-semibold text-[#57504B]">
              <button
                type="button"
                disabled={stepIdx === 0 || submitting}
                onClick={() => setStepIdx((s) => Math.max(0, s - 1))}
                className="inline-flex min-h-[44px] items-center gap-1 disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" />
                Quay lại
              </button>
              <span className="text-[#6F3B24] tabular-nums">
                Bước {stepIdx + 1} / {STEPS.length} ({progress}%)
              </span>
              <Link href="/danh-muc" className="inline-flex min-h-[44px] items-center text-[#6E6660] hover:text-[#1F1B18]">
                Bỏ qua trắc nghiệm
              </Link>
            </div>

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F5EBE4]">
              <div
                className="h-full rounded-full bg-[#6F3B24] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            <h1 className="mt-6 text-2xl font-bold text-[#1F1B18]">{currentStep.title}</h1>
            <p className="mt-1.5 text-sm text-[#57504B]">{currentStep.helper}</p>

            <div className="mt-6 space-y-3">
              {currentStep.options.map((opt) => {
                const active = answers[currentStep.id] === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleSelect(opt.value)}
                    className={`flex min-h-[64px] w-full items-center gap-4 rounded-xl border p-4 text-left transition ${
                      active
                        ? "border-2 border-[#6F3B24] bg-[#F5EBE4]/60"
                        : "border-[#E5E0D8] bg-white hover:border-[#6F3B24]/50"
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FAF7F2] text-[#6F3B24]">
                      {currentStep.id === "drink" ? (
                        opt.value === "TEA" ? <Leaf className="h-5 w-5 text-[#2B5B44]" /> : <Coffee className="h-5 w-5" />
                      ) : currentStep.id === "strength" ? (
                        <Flame className="h-5 w-5" />
                      ) : (
                        <CupSoda className="h-5 w-5" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#1F1B18]">{opt.label}</p>
                      <p className="text-xs text-[#57504B]">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {error && <p role="alert" className="mt-4 text-sm text-[#991B1B]">{error}</p>}
            <button
              type="button"
              onClick={handleNext}
              disabled={submitting}
              className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#6F3B24] px-6 text-sm font-semibold text-white hover:bg-[#552B19] disabled:opacity-50"
            >
              {submitting ? "Đang lưu kết quả…" : stepIdx < STEPS.length - 1 ? "Tiếp tục →" : "Xem gói gợi ý cho bạn"}
            </button>
          </div>
        ) : noExactMatch ? (
          <div className="rounded-2xl border border-[#E5E0D8] bg-white p-8 text-center">
            <span className="inline-block rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#374151]">
              Chưa tìm thấy gói khớp hoàn toàn
            </span>
            <h1 className="mt-4 text-2xl font-bold text-[#1F1B18]">
              Khám phá trực tiếp danh mục 60 SKU của chúng tôi
            </h1>
            <p className="mt-2 text-sm text-[#57504B]">
              Bạn có thể lọc 30 loại cà phê, 18 dòng trà và 12 phụ kiện theo vùng trồng, mức rang và
              cách pha để chọn gói ưng ý nhất.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/danh-muc"
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#6F3B24] px-6 text-sm font-semibold text-white"
              >
                Mở toàn bộ danh mục
              </Link>
              <button
                type="button"
                onClick={() => {
                  setCompleted(false);
                  setStepIdx(0);
                }}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-[#E5E0D8] bg-white px-6 text-sm font-semibold text-[#1F1B18]"
              >
                Làm lại trắc nghiệm
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border-2 border-[#6F3B24] bg-white p-6 shadow-sm sm:p-8">
            <span className="inline-block rounded-full border border-[#A7F3D0] bg-[#ECFDF3] px-3 py-1 text-xs font-semibold text-[#065F46]">
              Gợi ý phù hợp với gu của bạn
            </span>
            <h1 className="mt-4 text-2xl font-bold text-[#1F1B18]">{matchedPlan.name}</h1>
            <p className="mt-2 text-sm text-[#57504B]">
              <strong>Lý do gợi ý:</strong> Khớp sở thích hương vị cân bằng, hậu ngọt tự nhiên và
              cỡ xay phù hợp dụng cụ pha bạn đã chọn.
            </p>
            <div className="mt-5 rounded-xl bg-[#FAF7F2] p-4 tabular-nums">
              <p className="text-sm font-bold text-[#6F3B24]">
                Hộp đầu tiên: {formatVnd(matchedPlan.firstBoxPriceVnd)} (-50%)
              </p>
              <p className="mt-1 text-xs text-[#57504B]">
                Giá định kỳ từ kỳ 2: {formatVnd(matchedPlan.recurringPriceVnd)} / chu kỳ · Tạm dừng
                tối đa 60 ngày cho kỳ chưa chốt.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href={`/goi/${matchedPlan.slug}`}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#6F3B24] px-6 text-sm font-semibold text-white hover:bg-[#552B19]"
              >
                Chọn gói này &amp; Tùy chỉnh
              </Link>
              <Link
                href="/danh-muc"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#E5E0D8] bg-white px-6 text-sm font-semibold text-[#1F1B18]"
              >
                Xem toàn bộ danh mục
              </Link>
            </div>
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
