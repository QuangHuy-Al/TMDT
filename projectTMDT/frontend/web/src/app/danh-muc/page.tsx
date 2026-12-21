"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { CATALOG_SKUS } from "@/lib/mock-data";
import { formatVnd } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import type { SkuCategory } from "@/types/d1";

export default function CatalogPage() {
  const { addAddon } = useCart();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SkuCategory | "ALL">("ALL");
  const [roast, setRoast] = useState<string>("ALL");
  const [page, setPage] = useState(0);
  const pageSize = 12;

  const counts = useMemo(
    () => ({
      COFFEE: CATALOG_SKUS.filter((s) => s.category === "COFFEE").length,
      TEA: CATALOG_SKUS.filter((s) => s.category === "TEA").length,
      ACCESSORY: CATALOG_SKUS.filter((s) => s.category === "ACCESSORY").length,
    }),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATALOG_SKUS.filter((s) => {
      if (category !== "ALL" && s.category !== category) return false;
      if (roast !== "ALL" && s.roastLevel !== roast) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.code.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [query, category, roast]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const items = filtered.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className="min-h-screen bg-[#FAF7F2]">
      <StoreHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[#6E6660]">
          <Link href="/" className="hover:text-[#6F3B24]">Trang chủ</Link>
          <span className="mx-2">›</span>
          <span className="font-semibold text-[#1F1B18]">Danh mục 60 SKU</span>
        </nav>

        <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="text-2xl font-bold text-[#1F1B18]">Danh mục Cà phê, Trà &amp; Phụ kiện</h1>
            <p className="mt-1 text-sm text-[#57504B]">
              Cơ cấu chuẩn: <strong>{counts.COFFEE} Cà phê</strong> · <strong>{counts.TEA} Trà</strong> ·{" "}
              <strong>{counts.ACCESSORY} Phụ kiện</strong> (Tổng 60 SKU).
            </p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#6E6660]" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder="Tìm theo tên hoặc mã SKU (vd: CF-01)..."
              className="h-11 w-full rounded-xl border border-[#D1D5DB] bg-white pl-10 pr-4 text-sm text-[#1F1B18] focus:border-[#6F3B24] focus:outline-none"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {(
            [
              ["ALL", `Tất cả (${CATALOG_SKUS.length})`],
              ["COFFEE", `Cà phê (${counts.COFFEE})`],
              ["TEA", `Trà (${counts.TEA})`],
              ["ACCESSORY", `Phụ kiện (${counts.ACCESSORY})`],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => {
                setCategory(val);
                setRoast("ALL");
                setPage(0);
              }}
              className={`min-h-[44px] rounded-full border px-4 text-xs font-semibold transition ${
                category === val
                  ? "border-[#6F3B24] bg-[#6F3B24] text-white"
                  : "border-[#E5E0D8] bg-white text-[#57504B] hover:border-[#6F3B24]"
              }`}
            >
              {label}
            </button>
          ))}

          {category === "COFFEE" && (
            <div className="ml-2 flex items-center gap-1.5">
              <span className="text-xs text-[#6E6660]">Mức rang:</span>
              {["ALL", "Nhẹ", "Vừa", "Đậm"].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRoast(r);
                    setPage(0);
                  }}
                  className={`min-h-[36px] rounded-lg border px-3 text-xs font-medium ${
                    roast === r
                      ? "border-[#6F3B24] bg-[#F5EBE4] text-[#552B19]"
                      : "border-[#E5E0D8] bg-white text-[#57504B]"
                  }`}
                >
                  {r === "ALL" ? "Tất cả" : r}
                </button>
              ))}
            </div>
          )}
        </div>

        <p className="mt-4 text-xs text-[#6E6660] tabular-nums">
          Hiển thị {items.length} / {filtered.length} SKU phù hợp
        </p>

        {/* Grid */}
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((sku) => (
            <div
              key={sku.skuId}
              className="flex flex-col justify-between rounded-2xl border border-[#E5E0D8] bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#FAF7F2] px-2 py-0.5 text-xs font-semibold text-[#57504B] tabular-nums">
                    {sku.code}
                  </span>
                  <span className="text-xs font-medium text-[#6E6660]">{sku.originRegion}</span>
                </div>
                <Link
                  href={`/san-pham/${sku.slug}`}
                  className="mt-3 block text-base font-bold text-[#1F1B18] hover:text-[#6F3B24]"
                >
                  {sku.name}
                </Link>
                <p className="mt-1.5 text-xs text-[#57504B]">{sku.shortDescription}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {sku.roastLevel && (
                    <span className="rounded-full bg-[#F5EBE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#552B19]">
                      Rang {sku.roastLevel}
                    </span>
                  )}
                  {sku.flavorTags.map((t) => (
                    <span
                      key={t}
                      className="rounded-full border border-[#E5E0D8] px-2.5 py-0.5 text-[11px] text-[#57504B]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E5E0D8] pt-3">
                {sku.category === "ACCESSORY" && sku.addonPriceVnd ? (
                  <>
                    <span className="text-sm font-bold text-[#6F3B24] tabular-nums">
                      {formatVnd(sku.addonPriceVnd)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        addAddon({
                          skuId: sku.skuId,
                          name: sku.name,
                          unitPriceVnd: sku.addonPriceVnd!,
                        })
                      }
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#6F3B24] px-3 text-xs font-semibold text-white hover:bg-[#552B19]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Thêm 1 lần
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-xs text-[#6E6660]">Thành phần gói thuê bao</span>
                    <Link
                      href={`/san-pham/${sku.slug}`}
                      className="inline-flex min-h-[40px] items-center rounded-xl border border-[#6F3B24] px-3 text-xs font-semibold text-[#552B19] hover:bg-[#F5EBE4]"
                    >
                      Xem gói tương thích
                    </Link>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-white px-4 text-sm font-medium disabled:opacity-40"
            >
              Trước
            </button>
            <span className="px-3 text-sm font-semibold tabular-nums">
              Trang {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages - 1}
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              className="min-h-[44px] rounded-xl border border-[#E5E0D8] bg-white px-4 text-sm font-medium disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        )}
      </main>
      <StoreFooter />
    </div>
  );
}
