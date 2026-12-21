"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { PLANS } from "@/lib/mock-data";
import { formatVnd } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { trackEvent } from "@/lib/api";
import type { BillingCycle } from "@/types/d1";

export default function PlanDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const { setCart } = useCart();

  const plan = PLANS.find((p) => p.slug === slug) || PLANS[0];
  const [roast, setRoast] = useState("Vừa");
  const [brew, setBrew] = useState("Phin truyền thống");
  const [cycle, setCycle] = useState<BillingCycle>("BIWEEKLY");

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  // Technical SEO: JSON-LD Product + Offer (VND) & BreadcrumbList
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: plan.name,
    description: plan.summary,
    offers: {
      "@type": "Offer",
      priceCurrency: "VND",
      price: plan.recurringPriceVnd,
      availability: "https://schema.org/InStock",
      url: `${siteUrl}/goi/${plan.slug}`,
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: `${siteUrl}/` },
      { "@type": "ListItem", position: 2, name: "Các gói thuê bao", item: `${siteUrl}/danh-muc` },
      { "@type": "ListItem", position: 3, name: plan.name, item: `${siteUrl}/goi/${plan.slug}` },
    ],
  };

  const handleAddToCart = () => {
    setCart((prev) => ({
      ...prev,
      planSlug: plan.slug,
      planName: plan.name,
      cycle,
      recurringBoxVnd: plan.recurringPriceVnd,
      roastLevel: roast,
      brewMethod: brew,
    }));
    trackEvent("add_to_cart", { planSlug: plan.slug });
    router.push("/gio-hang");
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <StoreHeader />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[#6E6660]">
          <Link href="/" className="hover:text-[#6F3B24]">Trang chủ</Link>
          <span className="mx-2">›</span>
          <Link href="/danh-muc" className="hover:text-[#6F3B24]">Các gói thuê bao</Link>
          <span className="mx-2">›</span>
          <span className="font-semibold text-[#1F1B18]">{plan.name}</span>
        </nav>

        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          {/* Left: Components & Rules */}
          <div className="space-y-6 lg:col-span-6">
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <h2 className="text-lg font-bold text-[#1F1B18]">Thành phần trong hộp</h2>
              <ul className="mt-4 space-y-3">
                {plan.components.map((c) => (
                  <li
                    key={c.skuCode}
                    className="flex items-center justify-between rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] px-4 py-3 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-[#1F1B18]">{c.skuName}</span>
                      <p className="text-xs text-[#6E6660]">Mã {c.skuCode} · {c.weightGrams}g × {c.qty}</p>
                    </div>
                    <Check className="h-4 w-4 text-[#065F46]" />
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1F1B18]">
                <Clock className="h-4 w-4 text-[#6F3B24]" />
                Lịch giao &amp; Quy tắc chốt kỳ
              </div>
              <ul className="mt-3 space-y-2 text-sm text-[#57504B]">
                <li>• Hộp đầu dự kiến giao sau 2 ngày lịch kể từ khi thanh toán thành công.</li>
                <li>• Giao 2 tuần cách nhau đúng 14 ngày; giao tháng giữ ngày neo của hộp đầu.</li>
                <li>• Chốt kỳ lúc <strong>09:00 (UTC+7)</strong>, trước ngày giao dự kiến 2 ngày.</li>
              </ul>
            </div>
          </div>

          {/* Right: Configurator */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-6 shadow-xs sm:p-8">
              <h1 className="text-2xl font-bold text-[#1F1B18]">{plan.name}</h1>
              <p className="mt-2 text-sm text-[#57504B]">{plan.summary}</p>

              <div className="mt-5 flex flex-wrap items-baseline gap-4 rounded-xl bg-[#FAF7F2] p-4 tabular-nums">
                <div>
                  <span className="text-xs font-medium text-[#065F46]">Hộp đầu tiên (-50%)</span>
                  <p className="text-2xl font-bold text-[#6F3B24]">{formatVnd(plan.firstBoxPriceVnd)}</p>
                </div>
                <div className="border-l border-[#E5E0D8] pl-4">
                  <span className="text-xs text-[#6E6660]">Giá định kỳ từ kỳ 2</span>
                  <p className="text-base font-semibold text-[#1F1B18]">
                    {formatVnd(plan.recurringPriceVnd)} / kỳ
                  </p>
                </div>
              </div>

              {/* Roast */}
              <div className="mt-6">
                <p className="text-sm font-semibold text-[#1F1B18]">1. Chọn mức rang / hương vị</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {["Nhẹ", "Vừa", "Đậm"].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setRoast(lvl)}
                      className={`min-h-[44px] rounded-xl border text-sm font-semibold ${
                        roast === lvl
                          ? "border-2 border-[#6F3B24] bg-[#F5EBE4] text-[#552B19]"
                          : "border-[#E5E0D8] bg-white text-[#57504B]"
                      }`}
                    >
                      Rang {lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Brew */}
              <div className="mt-5">
                <p className="text-sm font-semibold text-[#1F1B18]">2. Cách pha</p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {["Phin truyền thống", "Pour-over V60", "Espresso"].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBrew(b)}
                      className={`min-h-[44px] rounded-xl border px-2 text-xs font-semibold sm:text-sm ${
                        brew === b
                          ? "border-2 border-[#6F3B24] bg-[#F5EBE4] text-[#552B19]"
                          : "border-[#E5E0D8] bg-white text-[#57504B]"
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cycle */}
              <div className="mt-5">
                <p className="text-sm font-semibold text-[#1F1B18]">3. Chu kỳ giao định kỳ</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setCycle("BIWEEKLY")}
                    className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-4 py-2 text-left ${
                      cycle === "BIWEEKLY"
                        ? "border-2 border-[#6F3B24] bg-[#F5EBE4]"
                        : "border-[#E5E0D8] bg-white"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-bold text-[#1F1B18]">
                      Mỗi 2 tuần (14 ngày)
                      <span className="rounded-full bg-[#6F3B24] px-2 py-0.5 text-[10px] font-semibold text-white">
                        Phổ biến nhất
                      </span>
                    </span>
                    <span className="text-xs text-[#57504B]">Luôn giữ hạt rang mới</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCycle("MONTHLY")}
                    className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-4 py-2 text-left ${
                      cycle === "MONTHLY"
                        ? "border-2 border-[#6F3B24] bg-[#F5EBE4]"
                        : "border-[#E5E0D8] bg-white"
                    }`}
                  >
                    <span className="text-sm font-bold text-[#1F1B18]">Mỗi tháng (theo ngày neo)</span>
                    <span className="text-xs text-[#57504B]">Phù hợp nhịp uống nhẹ nhàng</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#6F3B24] px-6 text-sm font-semibold text-white hover:bg-[#552B19]"
              >
                Thêm vào giỏ tạm
              </button>
            </div>
          </div>
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
