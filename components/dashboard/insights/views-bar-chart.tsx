"use client";

import { BarChart } from "@/components/charts/bar-chart";
import { Bar } from "@/components/charts/bar";
import { Grid } from "@/components/charts/grid";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { ChartTooltip } from "@/components/charts/tooltip/chart-tooltip";
import type { RangeKey } from "@/hooks/insights";

interface ViewsBarChartProps {
  chartData: { date: string; views: number; displayDate: string }[];
  range: RangeKey;
}

export function ViewsBarChart({ chartData, range }: ViewsBarChartProps) {
  return (
    <div className="w-full pt-1 pb-2">
      <BarChart
        data={chartData}
        xDataKey="displayDate"
        aspectRatio="16 / 7"
        barGap={0.25}
        margin={{ top: 20, right: 12, bottom: 28, left: 12 }}
        className="w-full"
      >
        <Grid horizontal stroke="var(--lf-border-alpha)" strokeDasharray="3 3" />
        <Bar
          dataKey="views"
          fill="var(--lf-accent-text)"
          lineCap={4}
          minBarHeight={2}
        />
        <BarXAxis
          maxLabels={range === "7d" ? 7 : range === "30d" ? 8 : 10}
        />
        <ChartTooltip
          showDots={false}
          showCrosshair={true}
          indicatorColor="var(--lf-border)"
          className="bg-(--lf-bg) border border-(--lf-border) text-(--lf-ink) shadow-md rounded-lg text-xs"
        />
      </BarChart>
    </div>
  );
}
