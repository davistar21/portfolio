"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownRight, ArrowUpRight, Loader2, RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

// ── Shape returned by public.site_analytics(days) ──────────────────────────
type Totals = {
  visitors: number;
  pageViews: number;
  sessions: number;
  bounceRate: number | null;
  avgSessionMs: number | null;
  pagesPerSession?: number | null;
  clicks: number;
};
type Analytics = {
  generatedAt: string;
  days: number;
  totals: Totals;
  prev: Omit<Totals, "pagesPerSession">;
  allTime: { visitors: number; pageViews: number; since: string | null };
  newVsReturning: { new: number; returning: number };
  daily: { day: string; views: number; visitors: number }[];
  hourly: { hour: number; views: number }[];
  topPages: { path: string; views: number; visitors: number; avgMs: number | null }[];
  entryPages: { path: string; sessions: number }[];
  countries: { country: string; visitors: number; views: number }[];
  cities: { city: string; country: string; visitors: number }[];
  referrers: { source: string; visitors: number }[];
  devices: { device: string; visitors: number }[];
  browsers: { browser: string; visitors: number }[];
  os: { os: string; visitors: number }[];
  clicks: { name: string; label: string | null; clicks: number; visitors: number }[];
  recent: { at: string; kind: "view" | "click"; what: string; country: string | null; city: string | null }[];
};

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "1 year" },
];

const EVENT_NAMES: Record<string, string> = {
  download_cv: "Download CV",
  say_hello: "Say hello",
  social: "Social link",
  project_live: "Visit live app",
  project_source: "View source code",
  contact_sent: "Contact form sent",
  ask_question: "Asked a question",
  email_link: "Email link",
  outbound: "Outbound link",
  bug_caught: "Won the 404 bug game",
};

const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

function countryName(code: string) {
  if (!code || code === "??") return "Unknown";
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

function flag(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return "🌐";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

const nf = new Intl.NumberFormat("en");
const fmt = (n: number | null | undefined) => nf.format(n ?? 0);

function duration(ms: number | null | undefined) {
  if (!ms) return "0s";
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${String(s % 60).padStart(2, "0")}s`;
}

function change(now: number | null | undefined, before: number | null | undefined) {
  if (before == null || now == null) return null;
  if (before === 0) return now === 0 ? 0 : null;
  return ((now - before) / before) * 100;
}

function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// ── Pieces ─────────────────────────────────────────────────────────────────
function Card({ title, subtitle, children, className }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card/40 p-4 md:p-5", className)}>
      <div className="mb-4">
        <h2 className="font-semibold">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function Stat({
  label,
  value,
  delta,
  lowerIsBetter = false,
}: {
  label: string;
  value: string;
  delta: number | null;
  lowerIsBetter?: boolean;
}) {
  const good = delta == null || delta === 0 ? null : lowerIsBetter ? delta < 0 : delta > 0;
  return (
    <div className="rounded-xl border bg-card/40 p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl md:text-3xl font-bold tabular-nums tracking-tight">{value}</p>
      <p className="mt-1 h-4 text-xs tabular-nums text-muted-foreground flex items-center gap-1">
        {delta == null ? (
          "—"
        ) : delta === 0 ? (
          "No change"
        ) : (
          <>
            <span
              className={cn(
                "inline-flex items-center font-semibold",
                good ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400",
              )}
            >
              {delta > 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
              {Math.abs(delta).toFixed(delta > -10 && delta < 10 ? 1 : 0)}%
            </span>
            vs previous
          </>
        )}
      </p>
    </div>
  );
}

/** Horizontal bar list: label · bar · value. One hue, values in text ink. */
function BarList({
  rows,
  empty = "No data yet.",
}: {
  rows: { key: string; label: React.ReactNode; value: number; hint?: string }[];
  empty?: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((a, r) => a + r.value, 0);
  if (!rows.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.key} className="group" title={r.hint ?? `${fmt(r.value)} · ${Math.round((r.value / Math.max(total, 1)) * 100)}%`}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">{r.label}</span>
            <span className="shrink-0 tabular-nums font-medium">{fmt(r.value)}</span>
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-foreground/70 group-hover:bg-foreground transition-colors"
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

type ChartTooltipProps<L> = {
  active?: boolean;
  payload?: { value?: number | string }[];
  label?: L;
  unit: string;
  labelFormat?: (label: L) => string;
};

function ChartTooltip<L extends string | number>({ active, payload, label, unit, labelFormat }: ChartTooltipProps<L>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-md">
      <p className="text-muted-foreground">{labelFormat && label != null ? labelFormat(label) : label}</p>
      <p className="font-semibold tabular-nums">
        {fmt(Number(payload[0].value ?? 0))} {unit}
      </p>
    </div>
  );
}

// ── Dashboard ──────────────────────────────────────────────────────────────
export default function AnalyticsManager() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<"visitors" | "views">("visitors");

  // Your own visits shouldn't count: this browser is opted out once you open admin.
  useEffect(() => {
    try {
      localStorage.setItem("pf_no_track", "1");
    } catch {}
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase.rpc("site_analytics", { p_days: days });
    if (error) {
      setError(
        error.code === "PGRST202" || /site_analytics/.test(error.message)
          ? "The analytics tables aren't set up yet. Run supabase/site_analytics.sql in the Supabase SQL editor."
          : error.message,
      );
      setData(null);
    } else {
      setData(data as Analytics);
    }
    setLoading(false);
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  const dayLabel = useCallback(
    (d: string) => new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    [],
  );

  const deviceTotal = useMemo(() => data?.devices.reduce((a, d) => a + d.visitors, 0) ?? 0, [data]);
  const hasData = !!data && data.allTime.pageViews > 0;

  return (
    <section className="space-y-6 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Who visits, from where, what they read and what they click. Your own visits aren&apos;t counted.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border p-0.5" role="group" aria-label="Date range">
            {RANGES.map((r) => (
              <button
                key={r.days}
                type="button"
                onClick={() => setDays(r.days)}
                aria-pressed={days === r.days}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  days === r.days ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={load}
            disabled={loading}
            aria-label="Refresh"
            className="rounded-lg border p-2 text-muted-foreground hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">{error}</div>
      ) : !data ? (
        <div className="flex items-center gap-2 text-muted-foreground py-20 justify-center">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading analytics…
        </div>
      ) : (
        <div className={cn("space-y-6 transition-opacity", loading && "opacity-60")}>
          {/* Headline numbers */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <Stat label="Visitors" value={fmt(data.totals.visitors)} delta={change(data.totals.visitors, data.prev.visitors)} />
            <Stat label="Page views" value={fmt(data.totals.pageViews)} delta={change(data.totals.pageViews, data.prev.pageViews)} />
            <Stat label="Visits" value={fmt(data.totals.sessions)} delta={change(data.totals.sessions, data.prev.sessions)} />
            <Stat
              label="Bounce rate"
              value={data.totals.bounceRate == null ? "—" : `${data.totals.bounceRate}%`}
              delta={change(data.totals.bounceRate, data.prev.bounceRate)}
              lowerIsBetter
            />
            <Stat label="Avg. visit length" value={duration(data.totals.avgSessionMs)} delta={change(data.totals.avgSessionMs, data.prev.avgSessionMs)} />
            <Stat label="Button clicks" value={fmt(data.totals.clicks)} delta={change(data.totals.clicks, data.prev.clicks)} />
          </div>
          <p className="text-xs text-muted-foreground -mt-3">
            All time: {fmt(data.allTime.visitors)} visitors and {fmt(data.allTime.pageViews)} page views
            {data.allTime.since ? ` since ${new Date(data.allTime.since).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : ""}.
            {data.totals.pagesPerSession ? ` ${data.totals.pagesPerSession} pages per visit.` : ""}
          </p>

          {!hasData && (
            <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              No visits recorded yet. Numbers appear here once the live site gets traffic.
            </div>
          )}

          {/* Traffic over time */}
          <Card title="Traffic" subtitle={`Per day, last ${data.days} days (Lagos time)`}>
            <div className="mb-3 flex gap-1" role="group" aria-label="Metric">
              {(["visitors", "views"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetric(m)}
                  aria-pressed={metric === m}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium",
                    metric === m ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {m === "visitors" ? "Visitors" : "Page views"}
                </button>
              ))}
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.daily} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="trafficFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--foreground)" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="var(--foreground)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="day"
                    tickFormatter={dayLabel}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
                    content={<ChartTooltip unit={metric === "visitors" ? "visitors" : "page views"} labelFormat={dayLabel} />}
                  />
                  <Area
                    type="monotone"
                    dataKey={metric}
                    stroke="var(--foreground)"
                    strokeWidth={2}
                    fill="url(#trafficFill)"
                    activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--background)" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid md:grid-cols-2 gap-4">
            <Card title="Countries" subtitle="Visitors by country">
              <BarList
                rows={data.countries.map((c) => ({
                  key: c.country,
                  label: (
                    <>
                      <span className="mr-2" aria-hidden="true">{flag(c.country)}</span>
                      {countryName(c.country)}
                    </>
                  ),
                  value: c.visitors,
                  hint: `${fmt(c.visitors)} visitors · ${fmt(c.views)} page views`,
                }))}
              />
              {data.cities.length > 0 && (
                <p className="mt-4 text-xs text-muted-foreground">
                  Top cities:{" "}
                  {data.cities
                    .slice(0, 5)
                    .map((c) => `${c.city} (${fmt(c.visitors)})`)
                    .join(", ")}
                </p>
              )}
            </Card>

            <Card title="Button clicks" subtitle="What people clicked">
              {data.clicks.length ? (
                <ul className="divide-y">
                  {data.clicks.slice(0, 10).map((c, i) => (
                    <li key={c.name + (c.label ?? "") + i} className="flex items-center justify-between gap-3 py-2 text-sm">
                      <span className="min-w-0">
                        <span className="font-medium">{EVENT_NAMES[c.name] ?? c.name}</span>
                        {c.label && !["download_cv", "say_hello", "contact_sent"].includes(c.name) && (
                          <span className="block truncate text-xs text-muted-foreground">{c.label}</span>
                        )}
                      </span>
                      <span className="shrink-0 text-right tabular-nums">
                        <span className="font-semibold">{fmt(c.clicks)}</span>
                        <span className="block text-xs text-muted-foreground">{fmt(c.visitors)} people</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No clicks recorded yet.</p>
              )}
            </Card>
          </div>

          <Card title="Top pages" subtitle="Most visited, with average time on page">
            {data.topPages.length ? (
              <div className="overflow-x-auto -mx-1">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="px-1 pb-2 font-medium">Page</th>
                      <th className="px-1 pb-2 font-medium text-right">Views</th>
                      <th className="px-1 pb-2 font-medium text-right">Visitors</th>
                      <th className="px-1 pb-2 font-medium text-right">Avg. time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {data.topPages.map((p) => (
                      <tr key={p.path}>
                        <td className="px-1 py-2 max-w-[14rem] truncate font-mono text-xs">{p.path}</td>
                        <td className="px-1 py-2 text-right tabular-nums font-medium">{fmt(p.views)}</td>
                        <td className="px-1 py-2 text-right tabular-nums">{fmt(p.visitors)}</td>
                        <td className="px-1 py-2 text-right tabular-nums text-muted-foreground">{p.avgMs ? duration(p.avgMs) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No page views yet.</p>
            )}
          </Card>

          <div className="grid md:grid-cols-2 gap-4">
            <Card title="Where they came from" subtitle="First page of each visit">
              <BarList rows={data.referrers.map((r) => ({ key: r.source, label: r.source, value: r.visitors }))} />
            </Card>
            <Card title="Landing pages" subtitle="Where visits start">
              <BarList
                rows={data.entryPages.map((p) => ({
                  key: p.path,
                  label: <span className="font-mono text-xs">{p.path}</span>,
                  value: p.sessions,
                }))}
              />
            </Card>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <Card title="Devices">
              <BarList
                rows={data.devices.map((d) => ({
                  key: d.device,
                  label: `${d.device[0].toUpperCase()}${d.device.slice(1)} · ${Math.round((d.visitors / Math.max(deviceTotal, 1)) * 100)}%`,
                  value: d.visitors,
                }))}
              />
            </Card>
            <Card title="Browsers">
              <BarList rows={data.browsers.map((b) => ({ key: b.browser, label: b.browser, value: b.visitors }))} />
            </Card>
            <Card title="Operating systems">
              <BarList rows={data.os.map((o) => ({ key: o.os, label: o.os, value: o.visitors }))} />
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <Card title="Time of day" subtitle="Page views by hour (Lagos time)">
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.hourly} margin={{ top: 4, right: 4, bottom: 0, left: -24 }} barCategoryGap={2}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="hour"
                      tickFormatter={(h) => (h % 6 === 0 ? `${String(h).padStart(2, "0")}:00` : "")}
                      interval={0}
                      tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: "var(--muted)" }}
                      content={<ChartTooltip unit="page views" labelFormat={(h: number) => `${String(h).padStart(2, "0")}:00–${String(h).padStart(2, "0")}:59`} />}
                    />
                    <Bar dataKey="views" fill="var(--foreground)" fillOpacity={0.75} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="New vs returning" subtitle="Visitors in this period">
              {(() => {
                const n = data.newVsReturning.new;
                const r = data.newVsReturning.returning;
                const t = Math.max(n + r, 1);
                return (
                  <div className="space-y-4">
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted gap-0.5">
                      <div className="h-full bg-foreground/80" style={{ width: `${(n / t) * 100}%` }} />
                      <div className="h-full bg-foreground/30" style={{ width: `${(r / t) * 100}%` }} />
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="flex items-center gap-2 text-muted-foreground text-xs">
                          <span className="h-2.5 w-2.5 rounded-sm bg-foreground/80" /> New
                        </p>
                        <p className="text-xl font-bold tabular-nums">{fmt(n)}</p>
                        <p className="text-xs text-muted-foreground">{Math.round((n / t) * 100)}%</p>
                      </div>
                      <div>
                        <p className="flex items-center gap-2 text-muted-foreground text-xs">
                          <span className="h-2.5 w-2.5 rounded-sm bg-foreground/30" /> Returning
                        </p>
                        <p className="text-xl font-bold tabular-nums">{fmt(r)}</p>
                        <p className="text-xs text-muted-foreground">{Math.round((r / t) * 100)}%</p>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </Card>
          </div>

          <Card title="Recent activity" subtitle="Latest page views and clicks">
            {data.recent.length ? (
              <ul className="divide-y text-sm">
                {data.recent.map((r, i) => (
                  <li key={r.at + i} className="flex items-center gap-3 py-2">
                    <span className="w-5 text-center" aria-hidden="true">{flag(r.country ?? "")}</span>
                    <span className="min-w-0 flex-1 truncate">
                      {r.kind === "click" ? (
                        <>
                          <span className="text-muted-foreground">Clicked </span>
                          {(() => {
                            const [name, ...rest] = r.what.split(": ");
                            return `${EVENT_NAMES[name] ?? name}${rest.length ? `: ${rest.join(": ")}` : ""}`;
                          })()}
                        </>
                      ) : (
                        <>
                          <span className="text-muted-foreground">Viewed </span>
                          <span className="font-mono text-xs">{r.what}</span>
                        </>
                      )}
                      {r.city && <span className="text-muted-foreground"> · {r.city}</span>}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{timeAgo(r.at)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Nothing yet.</p>
            )}
          </Card>
        </div>
      )}
    </section>
  );
}
