"use client";

import React, { use, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type * as echarts from "echarts";
import { AlertTriangle, Info, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { EChartBox } from "@/components/EChartBox";
import { formatVnd } from "@/lib/format";
import {
  adminReportHref, DEMO_REPORT_RANGE, getDemoMrr, getTransitionCohort, readAdminFilters,
} from "@/lib/admin-report";
import type { AdminFilters } from "@/lib/admin-report";
import { API_CHECKOUT_ENABLED } from "@/lib/checkout-api";
import { ApiAdminDashboard } from "@/components/ApiAdminDashboard";
import type { AdminQuery } from "@/lib/admin-api";

export default function AdminDashboardPage({ searchParams }: PageProps<"/admin/dashboard">) {
  const query = use(searchParams);
  return API_CHECKOUT_ENABLED ? <ApiAdminDashboard query={query} /> : <DemoDashboard query={query} />;
}

function DemoDashboard({ query }: { query: AdminQuery }) {
  const router = useRouter();
  const filters = readAdminFilters(query, DEMO_REPORT_RANGE);
  const sankeyFiltered = filters.segment === "PLAN_TRANSITION";
  const cohort = getTransitionCohort(filters);
  const mrr = getDemoMrr(filters);
  const latestMrr = mrr.at(-1);
  const [churnTab, setChurnTab] = useState<"PAID_PERIOD" | "CYCLE">("PAID_PERIOD");

  function updateFilters(changes: Partial<AdminFilters>) {
    router.replace(adminReportHref("dashboard", { ...filters, ...changes }), { scroll: false });
  }

  const sankeyOption: echarts.EChartsOption = {
    tooltip: {
      trigger: "item",
      formatter: (params: unknown) => {
        const point = params as { dataType?: string };
        return point.dataType === "edge"
          ? `Gói A → Gói B<br/>Số lượt chuyển: ${cohort.count}<br/>Thuê bao duy nhất: ${cohort.subscriptionIds.size}`
          : "";
      },
    },
    series: [{
      type: "sankey",
      left: 10,
      right: 110,
      top: 10,
      bottom: 10,
      emphasis: { focus: "adjacency" },
      data: [
        { name: "Gói A (Cà phê 240k)", itemStyle: { color: "#6F3B24" } },
        { name: "Gói B (Mix 260k)", itemStyle: { color: "#B45309" } },
      ],
      links: [{
        source: "Gói A (Cà phê 240k)",
        target: "Gói B (Mix 260k)",
        value: cohort.count,
        lineStyle: { color: "#6F3B24", opacity: sankeyFiltered ? 0.85 : 0.45 },
      }],
      label: { fontSize: 12, color: "#1F1B18" },
    }],
  };

  const mrrOption: echarts.EChartsOption = {
    tooltip: { trigger: "axis", valueFormatter: (value) => typeof value === "number" ? formatVnd(value) : "—" },
    grid: { left: 68, right: 20, top: 24, bottom: 32 },
    xAxis: { type: "category", data: mrr.map(({ date }) => `T${date.slice(5, 7)}/${date.slice(2, 4)}`) },
    yAxis: { type: "value", axisLabel: { formatter: (value: number) => `${(value / 1000).toLocaleString("vi-VN")}k` } },
    series: [{
      name: "MRR mẫu",
      type: "bar",
      barWidth: 34,
      itemStyle: { color: "#6F3B24", borderRadius: [6, 6, 0, 0] },
      data: mrr.map((month) => month.mrr),
    }],
  };

  // Churn Chart (Theo chu kỳ vs Theo kỳ đã trả)
  const churnOption: echarts.EChartsOption = useMemo(
    () =>
      churnTab === "PAID_PERIOD"
        ? {
            tooltip: { trigger: "axis" },
            legend: { bottom: 0, textStyle: { fontSize: 11 } },
            grid: { left: 45, right: 16, top: 20, bottom: 42 },
            xAxis: { type: "category", data: ["Sau kỳ 1 (n=10)", "Sau kỳ 2 (n=18)", "Sau kỳ 3 (n=14)"] },
            yAxis: { type: "value" },
            series: [
              { name: "Hủy tự nguyện", type: "bar", stack: "c", itemStyle: { color: "#D97706" }, data: [1, 2, 1] },
              { name: "Tự hủy quá hạn", type: "bar", stack: "c", itemStyle: { color: "#DC2626" }, data: [1, 1, 0] },
            ],
          }
        : {
            tooltip: { trigger: "axis" },
            legend: { bottom: 0, textStyle: { fontSize: 11 } },
            grid: { left: 45, right: 16, top: 20, bottom: 42 },
            xAxis: { type: "category", data: ["2 tuần (14 ngày)", "1 tháng (ngày neo)"] },
            yAxis: { type: "value" },
            series: [
              { name: "Hủy tự nguyện", type: "bar", stack: "c", itemStyle: { color: "#D97706" }, data: [3, 2] },
              { name: "Tự hủy quá hạn", type: "bar", stack: "c", itemStyle: { color: "#DC2626" }, data: [2, 1] },
            ],
          },
    [churnTab]
  );

  // Funnel Chart
  const funnelOption: echarts.EChartsOption = useMemo(
    () => ({
      tooltip: { trigger: "item" },
      series: [
        {
          type: "funnel",
          left: "10%",
          width: "80%",
          top: 12,
          bottom: 12,
          label: { position: "inside", fontSize: 11, color: "#FFFFFF" },
          data: [
            { value: 1250, name: "Xem trang đích (1.250)", itemStyle: { color: "#6F3B24" } },
            { value: 640, name: "Hoàn tất trắc nghiệm (640)", itemStyle: { color: "#8B5138" } },
            { value: 320, name: "Thêm vào giỏ (320)", itemStyle: { color: "#A96B4F" } },
            { value: 168, name: "Bắt đầu Checkout (168)", itemStyle: { color: "#2B5B44" } },
            { value: 80, name: "Mua hộp đầu (80 · 6,4%)", itemStyle: { color: "#065F46" } },
          ],
        },
      ],
    }),
    []
  );

  return (
    <AdminShell
      title="Dashboard phân tích thuê bao"
      subtitle="Lọc chéo Sankey ↔ MRR, phân tích Churn, Phễu UTM, CAC/LTV 90 ngày và giám sát an toàn vận hành."
    >
      {/* Global Filter Bar */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-[#374151]">Bộ lọc (UTC+7):</span>
          <label className="flex items-center gap-1">
            Từ ngày
            <input type="date" value={filters.from} max={filters.to}
              onChange={(event) => updateFilters({ from: event.target.value })}
              className="h-9 rounded-lg border border-[#D1D5DB] bg-white px-2" />
          </label>
          <label className="flex items-center gap-1">
            Đến ngày
            <input type="date" value={filters.to} min={filters.from}
              onChange={(event) => updateFilters({ to: event.target.value })}
              className="h-9 rounded-lg border border-[#D1D5DB] bg-white px-2" />
          </label>
          <select
            aria-label="Gói thuê bao"
            value={filters.plan ?? "ALL"}
            onChange={(event) => updateFilters({ plan: readAdminFilters({ plan: event.target.value }).plan })}
            className="h-9 rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-xs font-medium"
          >
            <option value="ALL">Tất cả gói</option>
            <option value="COFFEE">Hộp Cà Phê Đặc Sản (240.000 đ)</option>
            <option value="TEA">Hộp Trà Thủ Công (220.000 đ)</option>
            <option value="MIX">Hộp Mix Cà Phê &amp; Trà (260.000 đ)</option>
          </select>
          <select
            aria-label="Chu kỳ"
            value={filters.cycle ?? "ALL"}
            onChange={(event) => updateFilters({ cycle: readAdminFilters({ cycle: event.target.value }).cycle })}
            className="h-9 rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-xs font-medium"
          >
            <option value="ALL">Mọi chu kỳ</option>
            <option value="BIWEEKLY">Mỗi 2 tuần (14 ngày)</option>
            <option value="MONTHLY">Mỗi tháng (theo ngày neo)</option>
          </select>
        </div>

        {/* Active Filter Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {sankeyFiltered && (
            <button
              type="button"
              onClick={() => updateFilters({ segment: undefined })}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#6F3B24] bg-[#F5EBE4] px-3 py-1 text-xs font-semibold text-[#552B19]"
            >
              Phân đoạn Sankey: Gói A → Gói B
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          {(sankeyFiltered || filters.plan || filters.cycle || filters.from !== DEMO_REPORT_RANGE.from || filters.to !== DEMO_REPORT_RANGE.to) && (
            <Link
              href="/admin/dashboard"
              replace
              scroll={false}
              className="text-xs font-semibold text-[#991B1B] underline"
            >
              Xóa tất cả
            </Link>
          )}
        </div>
      </div>

      {/* Hero 4 KPI Row (Clearly labeled Toàn hệ thống vs Đang lọc) */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4 tabular-nums">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>{sankeyFiltered ? "MRR phân đoạn đang lọc" : "MRR theo bộ lọc"}</span>
          </div>
          <p className="mt-2 text-2xl font-bold text-[#6F3B24]">
            {latestMrr ? formatVnd(latestMrr.mrr) : "Chưa có dữ liệu"}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-[#6B7280]">
            <Info className="h-3 w-3" /> Giá hộp định kỳ (quy đổi 2 tuần = 26/12, tách phí ship)
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <span className="text-xs text-[#6B7280]">
            {sankeyFiltered ? "Thuê bao duy nhất (Phân đoạn)" : "Thuê bao hoạt động theo bộ lọc"}
          </span>
          <p className="mt-2 text-2xl font-bold text-[#111827]">{sankeyFiltered ? cohort.subscriptionIds.size : latestMrr?.activeCount ?? "—"}</p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            {sankeyFiltered ? [...cohort.subscriptionIds].join(", ") : "Số thuê bao ở cuối tháng gần nhất trong khoảng chọn"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <span className="text-xs text-[#6B7280]">Churn sau kỳ 1 (Toàn hệ thống)</span>
          <p className="mt-2 text-2xl font-bold text-[#111827]">20,0%</p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            2 / 10 đủ điều kiện · Riêng: 1 chờ đánh giá · 1 tạm dừng
          </p>
        </div>

        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5">
          <span className="text-xs font-semibold text-[#991B1B]">Hồ sơ chờ đối soát (Toàn hệ thống)</span>
          <p className="mt-2 text-2xl font-bold text-[#991B1B]">1</p>
          <Link href="/admin/doi-soat" className="mt-1 inline-block text-xs font-semibold text-[#991B1B] underline">
            Mở hàng chờ (VNP12345) →
          </Link>
        </div>
      </div>

      {/* Row 1: Sankey & Cross-filtered MRR */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#111827]">Sankey chuyển gói</h2>
              <p className="text-xs text-[#6B7280]">
                <strong>{cohort.count} lượt chuyển · {cohort.subscriptionIds.size} thuê bao duy nhất</strong>
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!cohort.count && !sankeyFiltered}
                onClick={() => updateFilters({ segment: sankeyFiltered ? undefined : "PLAN_TRANSITION" })}
                className="rounded-lg border border-[#6F3B24] bg-[#F5EBE4] px-2.5 py-1.5 text-xs font-semibold text-[#552B19] disabled:opacity-50"
              >
                {sankeyFiltered ? "Đang lọc A → B" : "Chọn luồng A → B"}
              </button>
              <Link
                href={adminReportHref("thue-bao", filters, { via: "dashboard" })}
                className="rounded-lg bg-[#6F3B24] px-2.5 py-1.5 text-xs font-semibold text-white"
              >
                {sankeyFiltered ? `Xem ${cohort.subscriptionIds.size} thuê bao` : "Xem thuê bao"}
              </Link>
              <Link
                href={adminReportHref("don-hang", filters, { via: "dashboard" })}
                className="rounded-lg border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#374151]"
              >
                Xem đơn
              </Link>
            </div>
          </div>
          <div className="mt-2">
            {cohort.count > 0 ? <EChartBox option={sankeyOption} onChartClick={(event) => {
              if ((event as { dataType?: string }).dataType === "edge" && !sankeyFiltered) {
                updateFilters({ segment: "PLAN_TRANSITION" });
              }
            }} /> : <p className="py-8 text-sm text-[#6B7280]">Không có lượt chuyển gói trong bộ lọc này.</p>}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-base font-bold text-[#111827]">
            MRR theo tháng {sankeyFiltered ? "(Lọc chéo Sankey)" : "(Theo bộ lọc)"}
          </h2>
          <p className="text-xs text-[#6B7280]">
            Dữ liệu mẫu cuối tháng, tách phí giao và ưu đãi một lần.
          </p>
          <div className="mt-2">
            {mrr.length > 0 ? <EChartBox option={mrrOption} /> : <p className="py-8 text-sm text-[#6B7280]">Không có số liệu cuối tháng trong khoảng đã chọn.</p>}
          </div>
        </div>
      </div>

      {/* Row 2: Churn & Funnel */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#111827]">Tỷ lệ rời bỏ (Churn)</h2>
              <p className="text-xs text-[#6B7280] tabular-nums">
                {churnTab === "PAID_PERIOD"
                  ? "Kỳ 1: 11 ca · 1 chờ đánh giá · 10 đủ điều kiện · 2 rời bỏ (20%) · Tạm dừng: 1"
                  : "Theo chu kỳ đầu tháng · Chờ đánh giá: 0 · Tạm dừng: 8"}
              </p>
            </div>
            <div className="flex rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setChurnTab("PAID_PERIOD")}
                className={`rounded-md px-2.5 py-1 font-semibold ${
                  churnTab === "PAID_PERIOD" ? "bg-[#6F3B24] text-white" : "text-[#4B5563]"
                }`}
              >
                Theo kỳ đã trả
              </button>
              <button
                type="button"
                onClick={() => setChurnTab("CYCLE")}
                className={`rounded-md px-2.5 py-1 font-semibold ${
                  churnTab === "CYCLE" ? "bg-[#6F3B24] text-white" : "text-[#4B5563]"
                }`}
              >
                Theo chu kỳ
              </button>
            </div>
          </div>
          <div className="mt-2">
            <EChartBox option={churnOption} height={250} />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-base font-bold text-[#111827]">Phễu chuyển đổi theo phiên (UTM)</h2>
          <p className="text-xs text-[#6B7280]">Tỷ lệ chuyển đổi toàn phễu: 80 / 1.250 = 6,4%</p>
          <div className="mt-2">
            <EChartBox option={funnelOption} height={250} />
          </div>
        </div>
      </div>

      {/* Row 3: CAC/LTV 90 ngày & Security Alerts */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 lg:col-span-7">
          <h2 className="text-base font-bold text-[#111827]">Bảng CAC &amp; LTV doanh thu thuần 90 ngày</h2>
          <p className="text-xs text-[#6B7280]">
            Gán nguồn First-touch · Tách cỡ mẫu n riêng cho CAC và LTV · Tách phí giao hàng.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="border-b border-[#E5E7EB] text-[#6B7280]">
                <tr>
                  <th className="py-2 pr-3">Chiến dịch / Tháng</th>
                  <th className="py-2 pr-3">n (CAC)</th>
                  <th className="py-2 pr-3">CAC</th>
                  <th className="py-2 pr-3">n (LTV 90d)</th>
                  <th className="py-2">LTV 90 ngày</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                <tr>
                  <td className="py-2.5 pr-3 font-semibold">Facebook · T03/2026</td>
                  <td className="py-2.5 pr-3">12</td>
                  <td className="py-2.5 pr-3">95.000 đ</td>
                  <td className="py-2.5 pr-3">12</td>
                  <td className="py-2.5 font-bold text-[#065F46]">485.000 đ</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold">Email Nông trại · T04/2026</td>
                  <td className="py-2.5 pr-3">10</td>
                  <td className="py-2.5 pr-3">72.000 đ</td>
                  <td className="py-2.5 pr-3">8</td>
                  <td className="py-2.5 font-bold text-[#065F46]">510.000 đ</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold">Facebook · T06/2026</td>
                  <td className="py-2.5 pr-3">14</td>
                  <td className="py-2.5 pr-3">88.000 đ</td>
                  <td className="py-2.5 pr-3">0</td>
                  <td className="py-2.5 font-medium text-[#6B7280]">Chưa đủ dữ liệu</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 lg:col-span-5">
          <h2 className="text-base font-bold text-[#111827]">Cảnh báo an toàn vận hành (7 ngày gần nhất)</h2>
          <ul className="mt-4 space-y-3 text-xs">
            <li className="flex items-start justify-between gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3">
              <div className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#991B1B]" />
                <div>
                  <p className="font-bold text-[#991B1B]">Đơn #ORD-009 giao thất bại</p>
                  <p className="text-[#7F1D1D]">Không liên lạc được người nhận sau 2 lần gọi.</p>
                </div>
              </div>
              <Link href={`${adminReportHref("don-hang", filters, { via: "alert", order: "ORD-009" })}#chi-tiet-don`} className="shrink-0 font-semibold text-[#991B1B] underline">
                Mở đơn →
              </Link>
            </li>
            <li className="flex items-start justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
              <div>
                <p className="font-bold text-[#92400E]">5 lần đăng nhập sai liên tiếp trong 15 phút</p>
                <p className="text-[#92400E]/80">IP 113.161.xx.xx · 17:45 ngày 20/12/2026</p>
              </div>
              <Link href="/admin/van-hanh" className="shrink-0 font-semibold text-[#92400E] underline">
                Xem nhật ký →
              </Link>
            </li>
            <li className="flex items-start justify-between gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
              <div>
                <p className="font-bold text-[#92400E]">6 lượt tạm dừng trong ngày (≥ 2× TB 7 ngày)</p>
                <p className="text-[#92400E]/80">Trung bình 7 ngày liền trước: 2,5 thuê bao/ngày</p>
              </div>
              <Link href="/admin/thue-bao" className="shrink-0 font-semibold text-[#92400E] underline">
                Kiểm tra →
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </AdminShell>
  );
}
