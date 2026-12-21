"use client";

import React, { use, useEffect } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { CATALOG_SKUS, PLANS } from "@/lib/mock-data";
import { formatVnd } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { trackEvent } from "@/lib/api";

export default function SkuDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { addAddon } = useCart();
  const sku = CATALOG_SKUS.find((s) => s.slug === slug);

  useEffect(() => {
    if (sku) {
      trackEvent("product_view", { skuId: sku.skuId, path: `/san-pham/${sku.slug}` });
    }
  }, [sku]);

  if (!sku) return notFound();

  const compatiblePlans = PLANS.filter((p) => sku.compatiblePlanSlugs.includes(p.slug));

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[#6E6660]">
          <Link href="/" className="hover:text-[#6F3B24]">Trang chủ</Link>
          <span className="mx-2">›</span>
          <Link href="/danh-muc" className="hover:text-[#6F3B24]">Danh mục</Link>
          <span className="mx-2">›</span>
          <span className="font-semibold text-[#1F1B18]">{sku.name}</span>
        </nav>

        <div className="mt-6 rounded-2xl border border-[#E5E0D8] bg-white p-6 sm:p-8">
          <span className="rounded-md bg-[#F5EBE4] px-2.5 py-1 text-xs font-semibold text-[#552B19]">
            {sku.code} · {sku.originRegion}
          </span>
          <h1 className="mt-3 text-2xl font-bold text-[#1F1B18]">{sku.name}</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#57504B]">{sku.description}</p>

          <div className="mt-5 flex flex-wrap gap-2">
            {sku.roastLevel && (
              <span className="rounded-full bg-[#F5EBE4] px-3 py-1 text-xs font-semibold text-[#552B19]">
                Mức rang: {sku.roastLevel}
              </span>
            )}
            <span className="rounded-full bg-[#FAF7F2] px-3 py-1 text-xs font-medium text-[#57504B]">
              Khối lượng: {sku.weightGrams}g
            </span>
            {sku.flavorTags.map((tag) => (
              <span key={tag} className="rounded-full border border-[#E5E0D8] px-3 py-1 text-xs text-[#57504B]">
                {tag}
              </span>
            ))}
          </div>

          {sku.category === "ACCESSORY" && sku.addonPriceVnd ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E0D8] pt-6">
              <div>
                <p className="text-xs text-[#6E6660]">Giá bán kèm 1 lần (chỉ giao ở hộp đầu)</p>
                <p className="text-2xl font-bold text-[#6F3B24] tabular-nums">
                  {formatVnd(sku.addonPriceVnd)}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  addAddon({ skuId: sku.skuId, name: sku.name, unitPriceVnd: sku.addonPriceVnd! })
                }
                className="min-h-[46px] rounded-xl bg-[#6F3B24] px-6 text-sm font-semibold text-white hover:bg-[#552B19]"
              >
                Thêm phụ kiện vào giỏ tạm
              </button>
            </div>
          ) : (
            <div className="mt-6 border-t border-[#E5E0D8] pt-6">
              <h2 className="text-base font-bold text-[#1F1B18]">Các gói thuê bao tương thích</h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                {compatiblePlans.map((p) => (
                  <div
                    key={p.planId}
                    className="flex items-center justify-between rounded-xl border border-[#E5E0D8] bg-[#FAF7F2] p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#1F1B18]">{p.name}</p>
                      <p className="text-xs text-[#57504B] tabular-nums">
                        Hộp đầu {formatVnd(p.firstBoxPriceVnd)} · Kỳ sau {formatVnd(p.recurringPriceVnd)}
                      </p>
                    </div>
                    <Link
                      href={`/goi/${p.slug}`}
                      className="inline-flex min-h-[40px] items-center rounded-lg bg-[#6F3B24] px-3 text-xs font-semibold text-white"
                    >
                      Chọn gói
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <StoreFooter />
    </div>
  );
}
