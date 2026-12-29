"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { BarChart2, TrendingUp } from "lucide-react";
import type { RangeKey } from "@/hooks/insights";

const ViewsBarChart = dynamic(
  () => import("./views-bar-chart").then((m) => m.ViewsBarChart),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-50 rounded-lg bg-(--lf-border-alpha)/60 animate-pulse" />
    ),
  },
);

const ViewsAreaChart = dynamic(
  () => import("./views-area-chart").then((m) => m.ViewsAreaChart),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-50 rounded-lg bg-(--lf-border-alpha)/60 animate-pulse" />
    ),
  },
);

interface ViewsChartProps {
  series: { date: string; views: number }[];
  range: RangeKey;
}

export function ViewsChart({ series, range }: ViewsChartProps) {
  // Default to bar view as requested by user
  const [chartType, setChartType] = useState<"bar" | "graph">("bar");

  // Format data for both charts
  const chartData = useMemo(() => {
    return (series || []).map((point) => {
      const d = new Date(point.date);
      const formatted = !isNaN(d.getTime())
        ? d.toLocaleDateString("en", {
            month: "short",
            day: "numeric",
            // Server renders in UTC, the browser locally; pin the zone so the
            // SSR text and the hydrated text always agree.
            timeZone: "UTC",
          })
        : point.date;

      return {
        ...point,
        displayDate: formatted,
      };
    });
  }, [series]);

  const isEmpty = series.length === 0 || series.every((point) => point.views === 0);

  return (
    <div className="border border-(--lf-border) rounded-xl px-5 py-4 bg-(--lf-surface) mb-5 transition-colors duration-150 hover:border-(--lf-muted)">
      {/* Header with Title and Mode Switcher */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="text-[0.68rem] font-semibold tracking-widest text-(--lf-muted)">
          Views over time
        </div>

        {/* View Switcher: Bar vs Graph */}
        <div className="flex items-center gap-0.5 p-0.5 rounded-lg border border-(--lf-border) bg-(--lf-bg)">
          <button
            type="button"
            onClick={() => setChartType("bar")}
            className={`inline-flex items-center gap-1.5 px-2.5 h-6 rounded-md text-[0.7rem] font-medium font-sans-body transition-all duration-150 cursor-pointer ${
              chartType === "bar"
                ? "bg-(--lf-accent-soft) text-(--lf-ink) font-semibold shadow-xs"
                : "text-(--lf-muted) hover:text-(--lf-ink)"
            }`}
            title="Bar chart view"
          >
            <BarChart2 size={12} />
            <span>Bar</span>
          </button>

          <button
            type="button"
            onClick={() => setChartType("graph")}
            className={`inline-flex items-center gap-1.5 px-2.5 h-6 rounded-md text-[0.7rem] font-medium font-sans-body transition-all duration-150 cursor-pointer ${
              chartType === "graph"
                ? "bg-(--lf-accent-soft) text-(--lf-ink) font-semibold shadow-xs"
                : "text-(--lf-muted) hover:text-(--lf-ink)"
            }`}
            title="Graph (Area) view"
          >
            <TrendingUp size={12} />
            <span>Graph</span>
          </button>
        </div>
      </div>

      {isEmpty ? (
        <p className="text-[0.78rem] text-(--lf-dimmed) italic py-8 text-center">
          No visits yet, share your portfolio link to start seeing data here.
        </p>
      ) : chartType === "bar" ? (
        <ViewsBarChart chartData={chartData} range={range} />
      ) : (
        <ViewsAreaChart series={series} />
      )}
    </div>
  );
}
