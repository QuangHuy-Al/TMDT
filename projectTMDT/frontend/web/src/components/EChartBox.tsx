"use client";

import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";

export function EChartBox({
  option,
  height = 280,
  onChartClick,
}: {
  option: echarts.EChartsOption;
  height?: number;
  onChartClick?: (params: unknown) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current);
    chart.setOption(option);

    if (onChartClick) {
      chart.on("click", onChartClick);
    }

    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      chart.dispose();
    };
  }, [option, onChartClick]);

  return <div ref={ref} style={{ width: "100%", height }} />;
}
