"use client";

import { useState } from "react";
import {
  Eye,
  Users,
  MousePointerClick,
  Monitor,
  Smartphone,
  Tablet,
  Laptop,
  Github,
  Twitter,
  Linkedin,
  Youtube,
  Instagram,
  Facebook,
  Mail,
  Globe,
  FileText,
  Link,
  type LucideIcon,
} from "lucide-react";
import { useGetInsights, RangeKey } from "@/hooks/insights";
import { CountriesInsight } from "./countries-insight";
import { ViewsChart } from "./views-chart";

interface InsightsPageProps {
  profile?: { id?: string; username?: string | null } | null;
}

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
];

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
}) {
  return (
    <div className="border border-(--lf-border) rounded-xl px-4 py-3.5 bg-(--lf-surface)">
      <div className="flex items-center gap-1.5 text-(--lf-muted) mb-2">
        {icon}
        <span className="text-[0.68rem] font-semibold tracking-widest">
          {label}
        </span>
      </div>
      <div className="text-[1.5rem] font-sans-body text-(--lf-ink)">{value}</div>
    </div>
  );
}

/** Icon per link label; matches common portfolio links, falls back to Link. */
function linkIcon(label: string): LucideIcon {
  const key = label.trim().toLowerCase();
  if (key.includes("github")) return Github;
  if (key.includes("twitter") || key === "x" || key.startsWith("x (")) return Twitter;
  if (key.includes("linkedin")) return Linkedin;
  if (key.includes("youtube") || key.includes("youtu")) return Youtube;
  if (key.includes("instagram")) return Instagram;
  if (key.includes("facebook")) return Facebook;
  if (key.includes("mail") || key.includes("email") || key.includes("contact")) return Mail;
  if (key.includes("resume") || key.includes("cv")) return FileText;
  if (key.includes("portfolio") || key.includes("website") || key.includes("site")) return Globe;
  return Link;
}

/** Icon per device type; values arrive as `mobile` / `tablet` / `desktop`. */
function deviceIcon(device: string): LucideIcon {
  const key = device.trim().toLowerCase();
  if (key.includes("mobile") || key.includes("phone")) return Smartphone;
  if (key.includes("tablet")) return Tablet;
  if (key.includes("laptop")) return Laptop;
  return Monitor;
}

/** First letter uppercased, so `desktop` reads as `Desktop`. */
function formatDeviceName(device: string): string {
  const trimmed = device.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

type DataTableRow = {
  /** Unique React key. */
  key: string;
  label: string;
  count: number;
  Icon: LucideIcon;
};

/**
 * Shared insights table card: bold title outside, small tracked column
 * headers inside, then icon · label · bar · % │ count rows.
 */
function DataTableCard({
  title,
  leftColumn,
  rightColumn,
  rows,
  emptyLabel,
}: {
  title: string;
  leftColumn: string;
  rightColumn: string;
  rows: DataTableRow[];
  emptyLabel: string;
}) {
  const total = rows.reduce((sum, r) => sum + r.count, 0);

  return (
    <div>
      {/* Title sits outside the card */}
      <div className="mb-4 font-sans-body text-[1.2rem] font-bold tracking-tight text-(--lf-ink)">
        {title}
      </div>
      <div className="border border-(--lf-border) rounded-xl bg-(--lf-surface) overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-(--lf-border-alpha)">
          <span className="text-[0.68rem] font-semibold tracking-widest text-(--lf-muted)">
            {leftColumn}
          </span>
          <span className="text-[0.68rem] font-semibold tracking-widest text-(--lf-muted)">
            {rightColumn}
          </span>
        </div>

        {rows.length === 0 ? (
          <p className="px-5 py-6 text-center text-[0.78rem] text-(--lf-dimmed) italic">
            {emptyLabel}
          </p>
        ) : (
          <div className="divide-y divide-(--lf-border-alpha)">
            {rows.map((row) => {
              const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
              const Icon = row.Icon;

              return (
                <div
                  key={row.key}
                  className="flex items-center gap-3 px-5 py-3 transition-colors duration-150 hover:bg-(--lf-bg)/40"
                >
                  <span
                    className="flex shrink-0 items-center text-(--lf-muted)"
                    aria-hidden="true"
                  >
                    <Icon size={16} strokeWidth={2} />
                  </span>
                  <span
                    className="min-w-0 flex-1 truncate text-[0.9rem] font-medium text-(--lf-ink)"
                    title={row.label}
                  >
                    {row.label}
                  </span>
                  <div className="hidden h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-(--lf-border) sm:block md:w-28">
                    <div
                      className="h-full rounded-full bg-(--lf-accent-text) transition-all duration-500 ease-out"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-9 shrink-0 text-right text-[0.8rem] text-(--lf-muted) tabular-nums">
                    {pct}%
                  </span>
                  <span className="h-5 w-px shrink-0 bg-(--lf-border)" aria-hidden="true" />
                  <span className="w-8 shrink-0 text-right font-sans-body text-[0.95rem] font-semibold text-(--lf-ink) tabular-nums">
                    {row.count}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function InsightsSkeleton() {
  return (
    <div className="animate-pulse mt-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 rounded-xl bg-(--lf-border-alpha)" />
        ))}
      </div>
      <div className="h-56 rounded-xl bg-(--lf-border-alpha) mb-5" />
      <div className="h-64 rounded-xl bg-(--lf-border-alpha) mb-5" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[0, 1].map((i) => (
          <div key={i} className="h-32 rounded-xl bg-(--lf-border-alpha)" />
        ))}
      </div>
    </div>
  );
}

export default function InsightsPage({ profile }: InsightsPageProps) {
  const [range, setRange] = useState<RangeKey>("30d");
  const { data, isLoading, isError } = useGetInsights(profile?.id, range);

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-3 flex-wrap">
        <div>
          <h1 className="font-serif-display text-[1.4rem] font-medium tracking-tight text-(--lf-ink)">
            Insights
          </h1>
          <p className="text-[0.78rem] text-(--lf-muted)">
            How people are finding and using your portfolio
          </p>
        </div>

        {profile?.username && (
          <div className="flex items-center gap-1 rounded-lg border border-(--lf-border) p-1 bg-(--lf-bg)">
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setRange(option.key)}
                className={`px-3 h-7 rounded-md text-[0.72rem] font-medium font-sans-body transition-all duration-150 cursor-pointer ${
                  range === option.key
                    ? "bg-(--lf-accent-soft) text-(--lf-ink) font-semibold"
                    : "text-(--lf-muted) hover:text-(--lf-ink)"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {!profile?.username ? (
        <div className="p-8 border border-(--lf-border) rounded-xl bg-(--lf-surface) text-center mt-4 flex flex-col items-center">
          <div className="text-[1.1rem] font-serif-display text-(--lf-ink) mb-1.5">
            Set your username first
          </div>
          <div className="text-[0.82rem] text-(--lf-muted) max-w-md leading-relaxed">
            Insights become available once your portfolio is live at a public link.
          </div>
        </div>
      ) : isLoading ? (
        <InsightsSkeleton />
      ) : isError || !data ? (
        <div className="p-8 border border-(--lf-border) rounded-xl bg-(--lf-surface) text-center mt-4">
          <div className="text-[0.85rem] text-(--lf-muted)">
            Couldn&apos;t load insights right now. Try again in a moment.
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-5">
            <StatCard icon={<Eye size={13} />} label="Views" value={data.pageviews} />
            <StatCard icon={<Users size={13} />} label="Visitors" value={data.uniqueVisitors} />
            <StatCard
              icon={<MousePointerClick size={13} />}
              label="Clicks"
              value={data.clicks.reduce((sum, c) => sum + c.count, 0)}
            />
          </div>

          <ViewsChart series={data.series} range={range} />

          {/* Countries Section: Choropleth World Map */}
          <div className="mb-5">
            <CountriesInsight countries={data.countries} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DataTableCard
              title="Top Clicks"
              leftColumn="Link"
              rightColumn="Clicks"
              rows={data.clicks.slice(0, 5).map((c, index) => ({
                key: `${c.label}-${index}`,
                label: c.label,
                count: c.count,
                Icon: linkIcon(c.label),
              }))}
              emptyLabel="No link clicks yet"
            />
            <DataTableCard
              title="Devices"
              leftColumn="Device"
              rightColumn="Visitors"
              rows={data.devices.map((d, index) => ({
                key: `${d.device}-${index}`,
                label: formatDeviceName(d.device),
                count: d.count,
                Icon: deviceIcon(d.device),
              }))}
              emptyLabel="No device data yet"
            />
          </div>
        </>
      )}
    </div>
  );
}