"use client";

import {
  AreaChart as RechartsAreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

interface ViewsAreaChartProps {
  series: { date: string; views: number }[];
}

export function ViewsAreaChart({ series }: ViewsAreaChartProps) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <RechartsAreaChart data={series} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="lf-views" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--lf-accent-text)" stopOpacity={0.35} />
            <stop offset="95%" stopColor="var(--lf-accent-text)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--lf-border-alpha)" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 10, fill: "var(--lf-muted)" }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(value) =>
            new Date(value).toLocaleDateString("en", {
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            })
          }
        />
        <YAxis
          tick={{ fontSize: 10, fill: "var(--lf-muted)" }}
          axisLine={false}
          tickLine={false}
          width={28}
          allowDecimals={false}
        />
        <RechartsTooltip
          contentStyle={{
            fontSize: 12,
            borderRadius: 8,
            border: "1px solid var(--lf-border)",
            background: "var(--lf-bg)",
            color: "var(--lf-ink)",
          }}
          labelFormatter={(value) =>
            new Date(value).toLocaleDateString("en", {
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            })
          }
        />
        <Area
          type="monotone"
          dataKey="views"
          stroke="var(--lf-accent-text)"
          fill="url(#lf-views)"
          strokeWidth={2}
        />
      </RechartsAreaChart>
    </ResponsiveContainer>
  );
}
