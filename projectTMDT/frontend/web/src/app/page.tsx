"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Coffee, Leaf, Sparkles } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { PLANS } from "@/lib/mock-data";
import { formatVnd } from "@/lib/format";
import { trackEvent } from "@/lib/api";

export default function LandingPage() {
  useEffect(() => {
    trackEvent("page_view", { path: "/" });
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#6F3B24]/30 bg-[#F5EBE4] px-4 py-1.5 text-xs font-semibold text-[#552B19]">
              <Sparkles className="h-3.5 w-3.5" />
              Ưu đãi chiến dịch · Giảm 50% hộp đầu tiên
            </span>
            <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-[#1F1B18] sm:text-5xl">
              Hộp cà phê rang xay &amp; trà giao định kỳ đúng gu của bạn
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#57504B]">
              Tùy chỉnh mức rang, cỡ xay theo cách pha hoặc dòng trà cao nguyên yêu thích. Giao tự
              động mỗi 2 tuần (14 ngày) hoặc mỗi tháng theo ngày neo — tạm dừng tối đa 60 ngày và
              đổi gói cho kỳ chưa chốt.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/trac-nghiem"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#6F3B24] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#552B19]"
              >
                Tìm gu của tôi
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/goi/hop-ca-phe-dac-san"
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[#6F3B24] bg-white px-6 text-sm font-semibold text-[#552B19] transition hover:bg-[#F5EBE4]"
              >
                Xem các gói
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-[#6F3B24] p-7 text-white shadow-lg">
              <span className="inline-block rounded-full bg-[#F5EBE4] px-3 py-1 text-xs font-bold text-[#552B19]">
                HỘP ĐẦU CHỈ TỪ 110.000 đ
              </span>
              <h2 className="mt-4 text-2xl font-bold">Hộp Cà Phê Đặc Sản (500g)</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#F5EBE4]">
                Arabica Cầu Đất Washed + Robusta Đắk Lắk Honey rang mới mỗi tuần. Có thể thêm phụ
                kiện phin nhôm 45.000 đ mua một lần ở hộp đầu.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Cam chanh · Mật ong", "Sô-cô-la đen", "Hậu ngọt cân bằng"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <div className="mt-6 border-t border-white/20 pt-4 text-xs text-[#FDE68A] tabular-nums">
                Hộp đầu: 120.000 đ (-50%) · Định kỳ từ kỳ 2: 240.000 đ · Chốt 09:00 trước giao 2 ngày
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Steps */}
      <section className="border-y border-[#E5E0D8] bg-white py-12">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          {[
            ["1. Làm trắc nghiệm chọn gu", "4 câu hỏi nhanh giúp gợi ý gói cà phê hoặc trà và cỡ xay phù hợp dụng cụ pha."],
            ["2. Nhận hộp định kỳ tươi mới", "Hộp đầu giao sau 2 ngày thanh toán. Kỳ sau chốt 09:00 (UTC+7), trước giao 2 ngày."],
            ["3. Linh hoạt quản lý thuê bao", "Tạm dừng tối đa 60 ngày, đổi gói/địa chỉ cho kỳ chưa chốt (khóa khi quá hạn hoặc xác minh)."],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-5">
              <CheckCircle2 className="h-5 w-5 text-[#2B5B44]" />
              <h3 className="mt-3 text-base font-bold text-[#1F1B18]">{title}</h3>
              <p className="mt-1.5 text-sm text-[#57504B]">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3 Featured Plans */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#1F1B18]">Các gói thuê bao nổi bật</h2>
            <p className="mt-1 text-sm text-[#57504B]">
              Áp dụng giảm 50% riêng giá hộp đầu cho tài khoản đủ điều kiện.
            </p>
          </div>
          <Link href="/danh-muc" className="text-sm font-semibold text-[#6F3B24] hover:underline">
            Xem danh mục 60 SKU →
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.planId}
              className="flex flex-col justify-between rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs transition hover:border-[#6F3B24]"
            >
              <div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    plan.category === "TEA"
                      ? "bg-[#E7F3EC] text-[#2B5B44]"
                      : "bg-[#F5EBE4] text-[#552B19]"
                  }`}
                >
                  {plan.category === "TEA" ? <Leaf className="h-3.5 w-3.5" /> : <Coffee className="h-3.5 w-3.5" />}
                  {plan.category === "COFFEE" ? "Cà phê rang xay" : plan.category === "TEA" ? "Trà lá thủ công" : "Kết hợp linh hoạt"}
                </span>
                <h3 className="mt-4 text-xl font-bold text-[#1F1B18]">{plan.name}</h3>
                <p className="mt-2 text-sm text-[#57504B]">{plan.summary}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {plan.flavorTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#E5E0D8] bg-[#FAF7F2] px-2.5 py-0.5 text-xs text-[#57504B]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 border-t border-[#E5E0D8] pt-4">
                <div className="flex items-baseline justify-between tabular-nums">
                  <div>
                    <p className="text-xs text-[#6E6660]">Hộp đầu (-50%)</p>
                    <p className="text-xl font-bold text-[#6F3B24]">{formatVnd(plan.firstBoxPriceVnd)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#6E6660]">Định kỳ kỳ sau</p>
                    <p className="text-sm font-semibold text-[#1F1B18]">{formatVnd(plan.recurringPriceVnd)} / kỳ</p>
                  </div>
                </div>
                <Link
                  href={`/goi/${plan.slug}`}
                  className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#6F3B24] px-4 text-sm font-semibold text-white hover:bg-[#552B19]"
                >
                  Chọn gói &amp; Tùy chỉnh
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <StoreFooter />
    </div>
  );
}
