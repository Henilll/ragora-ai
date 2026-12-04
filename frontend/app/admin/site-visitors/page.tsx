"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, ArrowLeft, Eye, Globe, Loader2, MapPin, RefreshCw, Users } from "lucide-react";
import { ComposableMap, Geographies, Geography, Graticule } from "react-simple-maps";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getAdminSiteVisitors, type AdminSiteVisitors } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { RagoraMark } from "@/components/RagoraLogo";

const GEO_URL = "/world-countries-simple.geojson";

function Metric({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Users;
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.045] p-4 shadow-[0_22px_70px_rgba(0,0,0,0.22)]">
      <span className="mb-3 grid h-8 w-8 place-items-center rounded-lg bg-[#FF6B2C]/15 text-[#FF6B2C]">
        <Icon size={16} />
      </span>
      <p className="text-2xl font-semibold text-white">{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.04em] text-slate-500">{label}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

// Sequential orange scale for the map: no visitors -> faint grey, most
// visitors -> solid orange.
function countryFill(visitors: number, max: number) {
  if (visitors <= 0 || max <= 0) return "rgba(255,255,255,0.07)";
  const ratio = visitors / max;
  if (ratio >= 0.8) return "#FF6B2C";
  if (ratio >= 0.6) return "#FF7A3D";
  if (ratio >= 0.4) return "#FF9E6E";
  if (ratio >= 0.2) return "#FFC4A3";
  return "#FFE3D1";
}

function shortDate(iso: string) {
  try {
    return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en", { month: "short", day: "numeric" });
  } catch {
    return iso;
  }
}

function DailyTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const visitors = payload[0]?.value ?? 0;
  return (
    <div className="rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-white">{shortDate(String(label))}</p>
      <p className="text-slate-300">
        {visitors} visitor{visitors === 1 ? "" : "s"}
      </p>
    </div>
  );
}

type MapTooltip = { x: number; y: number; name: string; visitors: number } | null;

export default function AdminSiteVisitorsPage() {
  const [data, setData] = useState<AdminSiteVisitors | null>(null);
  const [geo, setGeo] = useState<object | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<MapTooltip>(null);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const session = typeof window !== "undefined" ? getSession() : null;

  const regionNames = useMemo(
    () => new Intl.DisplayNames(["en"], { type: "region" }),
    []
  );

  function countryName(code: string) {
    if (!code) return "Unknown";
    try {
      return regionNames.of(code) ?? code;
    } catch {
      return code;
    }
  }

  useEffect(() => {
    void refresh();
    fetch(GEO_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setGeo(json))
      .catch(() => setGeo(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      setData(await getAdminSiteVisitors(90));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Site visitors failed to load.");
    } finally {
      setLoading(false);
    }
  }

  function tooltipPosition(evt: any) {
    const rect = mapRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
  }

  const byCountry = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of data?.by_country ?? []) map.set(row.country_code, row.visitors);
    return map;
  }, [data]);
  const maxCountry = data?.by_country[0]?.visitors ?? 0;
  const last30 = data?.daily.slice(-30) ?? [];
  const topCountry = data?.by_country[0];

  return (
    <main className="premium-shell min-h-screen px-4 py-6 sm:px-6">
      <div className="relative mx-auto max-w-7xl">
        <header className="card mb-6 flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <RagoraMark size={44} />
            <div>
              <p className="text-xl font-semibold tracking-tight text-white">Site visitors</p>
              <p className="mt-1 text-sm text-slate-500">
                Everyone who loads a widget on any site, whether they chat or not. One visit per visitor per day.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {session?.user.email && (
              <span className="rounded-full border border-white/10 bg-black/20 px-3 py-1.5 text-xs text-slate-300">
                {session.user.email}
              </span>
            )}
            <button onClick={refresh} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.055] px-4 text-sm font-semibold text-white hover:bg-white/[0.085]">
              <RefreshCw size={15} />
              Refresh
            </button>
            <Link href="/admin" className="btn-accent inline-flex h-10 items-center gap-2 px-4">
              <ArrowLeft size={15} />
              Admin
            </Link>
          </div>
        </header>

        {error && (
          <div className="mb-5 rounded-xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid min-h-[50vh] place-items-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#FF6B2C]" />
          </div>
        ) : (
          <div className="space-y-6">
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Metric icon={Users} label="Lifetime visitors" value={data?.total_visitors ?? 0} hint="Unique visitors, all time" />
              <Metric icon={Activity} label="Today (UTC)" value={data?.visitors_today ?? 0} />
              <Metric icon={Globe} label="Last 7 days" value={data?.visitors_7d ?? 0} />
              <Metric icon={MapPin} label="Last 30 days" value={data?.visitors_30d ?? 0} />
              <Metric icon={Eye} label="Total visits" value={data?.total_visits ?? 0} hint="Visitor-days recorded" />
            </section>

            {!data || (data.total_visits === 0 && data.by_country.length === 0) ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-black/20 p-5 text-sm text-slate-500">
                No site visits yet. Visits appear here once the widget loads on a site - no message needed.
                If this page stays empty after real traffic, run supabase/widget_visits_migration.sql in the Supabase SQL editor.
              </div>
            ) : (
              <>
                <section className="rounded-xl border border-white/10 bg-white/[0.035] p-5">
                  <div className="mb-2 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-[#FF6B2C]" />
                      <div>
                        <p className="font-semibold text-white">Where visitors come from</p>
                        <p className="text-xs text-slate-500">
                          Lifetime unique visitors by country{topCountry ? ` - most visitors: ${countryName(topCountry.country_code)} (${topCountry.visitors})` : ""}.
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-slate-500">
                      {data?.by_country.length ?? 0} {data?.by_country.length === 1 ? "country" : "countries"}
                    </span>
                  </div>
                  <div ref={mapRef} className="relative">
                    {geo ? (
                      <ComposableMap projectionConfig={{ scale: 147 }} className="w-full">
                        <Graticule stroke="rgba(255,255,255,0.07)" />
                        <Geographies geography={geo}>
                          {({ geographies }: any) =>
                            geographies.map((geography: any) => {
                              const code =
                                (geography.properties?.["ISO3166-1-Alpha-2"] as string | undefined) ?? "";
                              const visitors = byCountry.get(code) ?? 0;
                              const name =
                                (geography.properties?.name as string | undefined) ??
                                countryName(code);
                              const fill = countryFill(visitors, maxCountry);
                              return (
                                <Geography
                                  key={geography.rsmKey}
                                  geography={geography}
                                  fill={fill}
                                  stroke="rgba(255,255,255,0.25)"
                                  strokeWidth={0.5}
                                  onMouseEnter={(evt: any) => {
                                    const pos = tooltipPosition(evt);
                                    setTooltip({ ...pos, name, visitors });
                                  }}
                                  onMouseMove={(evt: any) => {
                                    const pos = tooltipPosition(evt);
                                    setTooltip((prev) => (prev ? { ...prev, ...pos } : prev));
                                  }}
                                  onMouseLeave={() => setTooltip(null)}
                                  style={{
                                    default: { outline: "none" },
                                    // Hover keeps the country's own data colour
                                    // and only adds a white outline - it never
                                    // repaints the country solid orange.
                                    hover: { outline: "none", fill, stroke: "#ffffff", strokeWidth: 1 },
                                    pressed: { outline: "none" },
                                  }}
                                />
                              );
                            })
                          }
                        </Geographies>
                      </ComposableMap>
                    ) : (
                      <p className="text-sm text-slate-500">World map could not be loaded.</p>
                    )}
                    {tooltip && (
                      <div
                        className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-xs shadow-xl"
                        style={{ left: tooltip.x, top: tooltip.y, transform: "translate(-50%, -130%)" }}
                      >
                        <p className="font-semibold text-white">{tooltip.name}</p>
                        <p className="text-slate-300">
                          {tooltip.visitors} visitor{tooltip.visitors === 1 ? "" : "s"}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-3 w-3 rounded-sm bg-white/10" /> No visits
                    </span>
                    <span>Fewer</span>
                    <span
                      className="inline-block h-3 w-28 rounded-sm"
                      style={{ background: "linear-gradient(90deg, #FFE3D1, #FFC4A3, #FF9E6E, #FF7A3D, #FF6B2C)" }}
                    />
                    <span>More</span>
                  </div>
                </section>

                <section className="rounded-xl border border-white/10 bg-white/[0.035] p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#FF6B2C]" />
                    <div>
                      <p className="font-semibold text-white">Daily visitors</p>
                      <p className="text-xs text-slate-500">Unique visitors per day, last 30 days (UTC).</p>
                    </div>
                  </div>
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={last30} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                        <defs>
                          <linearGradient id="visitorsGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#FF6B2C" stopOpacity={0.35} />
                            <stop offset="100%" stopColor="#FF6B2C" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                        <XAxis
                          dataKey="date"
                          tickFormatter={shortDate}
                          interval={6}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: "#64748b", fontSize: 11 }}
                        />
                        <YAxis
                          allowDecimals={false}
                          width={30}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: "#64748b", fontSize: 11 }}
                        />
                        <Tooltip content={<DailyTooltip />} cursor={{ stroke: "rgba(255,255,255,0.2)" }} />
                        <Area
                          type="monotone"
                          dataKey="visitors"
                          stroke="#FF6B2C"
                          strokeWidth={2}
                          fill="url(#visitorsGradient)"
                          dot={false}
                          activeDot={{ r: 4, fill: "#FF6B2C", stroke: "#ffffff" }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <div className="grid gap-5 lg:grid-cols-2">
                  <section className="rounded-xl border border-white/10 bg-white/[0.035] p-5">
                    <p className="mb-3 text-sm font-semibold text-white">Visitors by country</p>
                    <div className="space-y-2">
                      {(data?.by_country ?? []).map((row, index) => {
                        const top = data?.by_country[0]?.visitors ?? 1;
                        return (
                          <div key={row.country_code || "unknown"} className="flex items-center gap-3 rounded-lg border border-white/10 bg-slate-950/45 px-3 py-2.5">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/10 text-[11px] font-semibold text-slate-300">
                              {index + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-3 text-sm">
                                <span className="font-medium text-white">
                                  {countryName(row.country_code)}
                                  {row.country_code && <span className="ml-2 text-xs text-slate-500">{row.country_code}</span>}
                                </span>
                                <span className="shrink-0 text-slate-300">{row.visitors} visitor{row.visitors === 1 ? "" : "s"}</span>
                              </div>
                              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                                <div className="h-full rounded-full bg-[#FF6B2C]" style={{ width: `${Math.max(4, Math.round((row.visitors / top) * 100))}%` }} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {(data?.by_widget.length ?? 0) > 0 && (
                      <>
                        <p className="mb-3 mt-6 text-sm font-semibold text-white">Visitors by widget</p>
                        <div className="space-y-2">
                          {(data?.by_widget ?? []).map((row) => {
                            const top = data?.by_widget[0]?.visitors ?? 1;
                            return (
                              <div key={row.widget_id} className="rounded-lg border border-white/10 bg-slate-950/45 px-3 py-2.5">
                                <div className="flex items-center justify-between gap-3 text-sm">
                                  <span className="font-mono text-xs text-white">{row.widget_id.slice(0, 20)}{row.widget_id.length > 20 ? "…" : ""}</span>
                                  <span className="text-slate-300">{row.visitors} visitor{row.visitors === 1 ? "" : "s"}</span>
                                </div>
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                                  <div className="h-full rounded-full bg-[#FF6B2C]" style={{ width: `${Math.max(4, Math.round((row.visitors / top) * 100))}%` }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </section>

                  <section className="rounded-xl border border-white/10 bg-white/[0.035] p-5">
                    <p className="mb-3 text-sm font-semibold text-white">Recent visits</p>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[420px] text-left text-sm">
                        <thead className="text-xs uppercase tracking-[0.04em] text-slate-500">
                          <tr>
                            <th className="pb-2">Visitor</th>
                            <th className="pb-2">From</th>
                            <th className="pb-2">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {(data?.recent_visits ?? []).map((visit, index) => (
                            <tr key={`${visit.visitor_id}-${visit.visit_date}-${index}`}>
                              <td className="py-2.5 pr-2">
                                <div className="flex items-center gap-2.5">
                                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#FF6B2C]/15 text-[10px] font-bold uppercase text-[#FF8A52]">
                                    {visit.visitor_id.replace(/^v_/, "").slice(0, 2)}
                                  </span>
                                  <div>
                                    <p className="font-mono text-xs text-white">{visit.visitor_id.slice(0, 8)}…</p>
                                    <p className="font-mono text-[11px] text-slate-500">{visit.widget_id.slice(0, 12)}…</p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 pr-2 text-slate-300">
                                {visit.city ? `${visit.city}, ` : ""}{countryName(visit.country_code)}
                              </td>
                              <td className="py-2.5 pr-2 text-slate-400">{visit.visit_date}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {(data?.recent_visits.length ?? 0) === 0 && (
                      <p className="mt-2 text-xs text-slate-500">No recent visits to show.</p>
                    )}
                  </section>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
