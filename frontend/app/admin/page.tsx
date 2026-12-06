"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Database,
  Globe,
  Home,
  KeyRound,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Users,
} from "lucide-react";
import {
  createAdminApiKey,
  deleteAdminApiKey,
  getAdminApiKeys,
  getAdminOverview,
  getAdminUsers,
  getAdminVisitors,
  updateAdminApiKey,
  type AdminApiKey,
  type AdminOverview,
  type AdminUser,
  type AdminVisitors,
} from "@/lib/api";
import { getSession } from "@/lib/auth";
import { RagoraMark } from "@/components/RagoraLogo";
import { AppShell, type RailItem } from "@/components/AppShell";

type NewApiKeyForm = {
  service: "groq" | "mistral" | "gemini";
  name: string;
  key_value: string;
  weight: number;
  is_enabled: boolean;
};

const emptyKey: NewApiKeyForm = {
  service: "groq" as const,
  name: "",
  key_value: "",
  weight: 1,
  is_enabled: true,
};

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Activity;
  label: string;
  value: string | number;
}) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="rounded-[20px] border border-[#e6e6e3] bg-white p-4 shadow-[0_12px_32px_rgba(17,17,16,0.08)]"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#232823] text-white">
          <Icon size={17} />
        </div>
        <span className="rounded-full bg-[#d8f3dc] px-2.5 py-1 text-[11px] font-semibold text-[#137333]">Live data</span>
      </div>
      <p className="text-2xl font-semibold text-[#111110]">{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.04em] text-[#6f6f6a]">{label}</p>
    </motion.div>
  );
}

export default function AdminPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [visitors, setVisitors] = useState<AdminVisitors | null>(null);
  const [showAllVisitors, setShowAllVisitors] = useState(false);
  const [keys, setKeys] = useState<AdminApiKey[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [form, setForm] = useState(emptyKey);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const session = typeof window !== "undefined" ? getSession() : null;
  const isAdmin = Boolean(session?.user.is_admin);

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

  const groupedKeys = useMemo(() => {
    return {
      groq: keys.filter((key) => key.service === "groq"),
      mistral: keys.filter((key) => key.service === "mistral"),
      gemini: keys.filter((key) => key.service === "gemini"),
    };
  }, [keys]);

  useEffect(() => {
    void refresh();
  }, []);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [nextOverview, nextVisitors, nextKeys, nextUsers] = await Promise.all([
        getAdminOverview(),
        getAdminVisitors(),
        getAdminApiKeys(),
        getAdminUsers(),
      ]);
      setOverview(nextOverview);
      setVisitors(nextVisitors);
      setKeys(nextKeys);
      setUsers(nextUsers);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin data failed to load.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await createAdminApiKey(form);
      setForm(emptyKey);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create API key.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleKey(key: AdminApiKey) {
    await updateAdminApiKey(key.id, { is_enabled: !key.is_enabled });
    await refresh();
  }

  async function changeWeight(key: AdminApiKey, weight: number) {
    await updateAdminApiKey(key.id, { weight });
    await refresh();
  }

  async function removeKey(key: AdminApiKey) {
    if (!window.confirm(`Delete the "${key.name}" key? The backend will fall back to its environment key.`)) return;
    await deleteAdminApiKey(key.id);
    await refresh();
  }

  const recentVisitors = visitors?.recent_visitors ?? [];
  const visibleVisitors = showAllVisitors ? recentVisitors : recentVisitors.slice(0, 5);

  // Non-admins never see an admin path: only the Dashboard rail item renders.
  const railItems: RailItem[] = isAdmin
    ? [
        { key: "dashboard", label: "Dashboard", icon: Home, href: "/dashboard" },
        { key: "site-visitors", label: "Site visitors", icon: Globe, href: "/admin/site-visitors" },
        { key: "admin", label: "Admin", icon: ShieldCheck, href: "/admin" },
      ]
    : [{ key: "dashboard", label: "Dashboard", icon: Home, href: "/dashboard" }];

  return (
    <AppShell active="admin" items={railItems} isAdmin={isAdmin}>
    <main className="min-h-screen px-4 py-6 sm:px-6">
      <div className="relative mx-auto max-w-7xl">
        <header className="rounded-[20px] border border-[#e6e6e3] bg-white shadow-[0_1px_2px_rgba(17,17,16,0.04)] mb-6 flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <RagoraMark size={44} variant="navy" />
            <div>
              <p className="text-xl font-semibold tracking-tight text-[#111110]">Ragora Admin</p>
              <p className="mt-1 text-sm text-[#6f6f6a]">
                API key rotation, system load, users, and operations control.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {session?.user.email && (
              <span className="rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-3 py-1.5 text-xs text-[#3a3a37]">
                {session.user.email}
              </span>
            )}
            <button onClick={refresh} className="inline-flex h-10 items-center gap-2 rounded-full border border-[#e6e6e3] bg-white px-4 text-sm font-semibold text-[#232823] hover:bg-[#f4f4f2]">
              <RefreshCw size={15} />
              Refresh
            </button>
            {isAdmin && (
              <Link href="/admin/site-visitors" className="inline-flex h-10 items-center gap-2 rounded-full border border-[#e6e6e3] bg-white px-4 text-sm font-semibold text-[#232823] hover:bg-[#f4f4f2]">
                <Globe size={15} />
                Site visitors
              </Link>
            )}
            <Link href="/dashboard" className="rounded-full bg-[#232823] font-semibold text-white hover:bg-[#171b17] disabled:opacity-60 inline-flex h-10 items-center gap-2 px-4">
              <ArrowLeft size={15} />
              Dashboard
            </Link>
          </div>
        </header>

        {error && (
          <div className="mb-5 rounded-[16px] border border-[#B3261E]/30 bg-[#B3261E]/[0.07] px-4 py-3 text-sm text-[#B3261E]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid min-h-[50vh] place-items-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#232823]" />
          </div>
        ) : (
          <div className="space-y-6">
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Metric icon={Users} label="Users" value={overview?.users ?? 0} />
              <Metric icon={ShieldCheck} label="Admins" value={overview?.admins ?? 0} />
              <Metric icon={Database} label="Ready documents" value={`${overview?.ready_documents ?? 0}/${overview?.documents ?? 0}`} />
              <Metric icon={RefreshCw} label="Processing docs" value={overview?.processing_documents ?? 0} />
              <Metric icon={Activity} label="Failed docs" value={overview?.failed_documents ?? 0} />
              <Metric icon={Sparkles} label="Indexed chunks" value={overview?.chunks ?? 0} />
              <Metric icon={Bot} label="Playground chats" value={overview?.chats ?? 0} />
              <Metric icon={Bot} label="Live widgets" value={`${overview?.live_widgets ?? 0}/${overview?.widgets ?? 0}`} />
              <Metric icon={Activity} label="Widget messages" value={overview?.widget_messages ?? 0} />
              <Metric icon={KeyRound} label="Enabled keys" value={`${overview?.enabled_api_keys ?? 0}/${overview?.api_keys ?? 0}`} />
            </section>

            <section className="rounded-[20px] border border-[#e6e6e3] bg-white p-5">
              <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#232823]" />
                  <div>
                    <p className="font-semibold text-[#111110]">Visitors</p>
                    <p className="text-xs text-[#6f6f6a]">
                      Unique visitors who chatted on any widget in the last {visitors?.days ?? 90} days, and where they are from.
                      Country and city come from the visitor&apos;s network location when they chat; older chats show as Unknown.
                    </p>
                  </div>
                </div>
                {isAdmin && (
                  <Link href="/admin/site-visitors" className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-[#e6e6e3] bg-white px-3 text-xs font-semibold text-[#232823] hover:bg-[#f4f4f2]">
                    <MapPin size={14} />
                    Site visitors - map &amp; daily
                  </Link>
                )}
              </div>

              <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Metric icon={Users} label="Total visitors" value={visitors?.total_visitors ?? 0} />
                <Metric icon={Activity} label="Today (UTC)" value={visitors?.visitors_today ?? 0} />
                <Metric icon={Globe} label="Last 7 days" value={visitors?.visitors_7d ?? 0} />
                <Metric icon={MapPin} label="Last 30 days" value={visitors?.visitors_30d ?? 0} />
              </div>

              {visitors && visitors.by_country.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#e6e6e3] bg-[#f4f4f2] p-4 text-sm text-[#6f6f6a]">
                  No visitors yet in the last {visitors.days} days. Locations appear here once visitors chat on a widget.
                </div>
              ) : (
                <div className="grid gap-5 lg:grid-cols-2">
                  <div>
                    <p className="mb-3 text-sm font-semibold text-[#111110]">Visitors by country</p>
                    <div className="space-y-2">
                      {(visitors?.by_country ?? []).map((row) => {
                        const top = visitors?.by_country[0]?.visitors ?? 1;
                        return (
                          <div key={row.country_code || "unknown"} className="rounded-2xl border border-[#e6e6e3] bg-[#f4f4f2] px-3 py-2.5">
                            <div className="flex items-center justify-between gap-3 text-sm">
                              <span className="font-medium text-[#111110]">
                                {countryName(row.country_code)}
                                {row.country_code && <span className="ml-2 text-xs text-[#6f6f6a]">{row.country_code}</span>}
                              </span>
                              <span className="text-[#3a3a37]">{row.visitors} visitor{row.visitors === 1 ? "" : "s"} · {row.messages} messages</span>
                            </div>
                            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e6e6e3]">
                              <div className="h-full rounded-full bg-[#232823]" style={{ width: `${Math.max(4, Math.round((row.visitors / top) * 100))}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-3 text-sm font-semibold text-[#111110]">Recent visitors</p>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[420px] text-left text-sm">
                        <thead className="text-xs uppercase tracking-[0.04em] text-[#6f6f6a]">
                          <tr>
                            <th className="pb-2">Visitor</th>
                            <th className="pb-2">From</th>
                            <th className="pb-2">Last seen</th>
                            <th className="pb-2">Messages</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e6e6e3]">
                          {visibleVisitors.map((visitor) => (
                            <tr key={visitor.visitor_id}>
                              <td className="py-2.5 pr-2">
                                <p className="font-mono text-xs text-[#111110]">{visitor.visitor_id.slice(0, 8)}…</p>
                                <p className="font-mono text-[11px] text-[#6f6f6a]">{visitor.widget_id.slice(0, 12)}…</p>
                              </td>
                              <td className="py-2.5 pr-2 text-[#3a3a37]">
                                {visitor.city ? `${visitor.city}, ` : ""}{countryName(visitor.country_code)}
                              </td>
                              <td className="py-2.5 pr-2 text-[#6f6f6a]">{new Date(visitor.last_seen).toLocaleString()}</td>
                              <td className="py-2.5 text-[#3a3a37]">{visitor.messages}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {(visitors?.recent_visitors.length ?? 0) === 0 && (
                      <p className="mt-2 text-xs text-[#6f6f6a]">No recent visitors to show.</p>
                    )}
                    {recentVisitors.length > 5 && (
                      <button type="button" onClick={() => setShowAllVisitors(!showAllVisitors)} className="mt-3 inline-flex h-9 items-center gap-2 rounded-full border border-[#e6e6e3] bg-white px-3 text-xs font-semibold text-[#232823] hover:bg-[#f4f4f2]">
                        {showAllVisitors ? "Show less" : `Show all ${recentVisitors.length} visitors`}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>

            <section className="grid gap-5 xl:grid-cols-[380px_1fr]">
              <form onSubmit={handleCreate} className="rounded-[20px] border border-[#e6e6e3] bg-white shadow-[0_1px_2px_rgba(17,17,16,0.04)] h-fit p-5">
                <div className="mb-5 flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#232823] text-white">
                    <Plus size={17} />
                  </div>
                  <div>
                    <p className="font-semibold text-[#111110]">Add provider key</p>
                    <p className="text-xs text-[#6f6f6a]">Keys rotate randomly with weight-based load split.</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <select className="h-11 w-full rounded-full border border-[#e6e6e3] bg-white px-4 text-sm text-[#111110] placeholder:text-[#9a9a94] focus:border-[#232823] focus:outline-none focus:ring-2 focus:ring-[#232823]/10" value={form.service} onChange={(event) => setForm({ ...form, service: event.target.value as "groq" | "mistral" | "gemini" })}>
                    <option value="groq">Groq LLM</option>
                    <option value="mistral">Mistral Embeddings</option>
                    <option value="gemini">Gemini Embeddings</option>
                  </select>
                  <input className="h-11 w-full rounded-full border border-[#e6e6e3] bg-white px-4 text-sm text-[#111110] placeholder:text-[#9a9a94] focus:border-[#232823] focus:outline-none focus:ring-2 focus:ring-[#232823]/10" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Production key 1" required />
                  <input className="h-11 w-full rounded-full border border-[#e6e6e3] bg-white px-4 text-sm text-[#111110] placeholder:text-[#9a9a94] focus:border-[#232823] focus:outline-none focus:ring-2 focus:ring-[#232823]/10" value={form.key_value} onChange={(event) => setForm({ ...form, key_value: event.target.value })} placeholder="Paste API key" required />
                  <label className="block">
                    <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.04em] text-[#6f6f6a]">Rotation weight: {form.weight}</span>
                    <input type="range" min={1} max={20} value={form.weight} onChange={(event) => setForm({ ...form, weight: Number(event.target.value) })} className="w-full" style={{ accentColor: "var(--accent)" }} />
                  </label>
                  <label className="flex items-center gap-2 rounded-2xl border border-[#e6e6e3] bg-[#f4f4f2] px-3 py-2 text-sm text-[#3a3a37]">
                    <input type="checkbox" checked={form.is_enabled} onChange={(event) => setForm({ ...form, is_enabled: event.target.checked })} style={{ accentColor: "var(--accent)" }} />
                    Enable immediately
                  </label>
                  <button disabled={saving} className="rounded-full bg-[#232823] font-semibold text-white hover:bg-[#171b17] disabled:opacity-60 flex h-11 w-full items-center justify-center gap-2 disabled:opacity-60">
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound size={16} />}
                    Save key
                  </button>
                </div>
              </form>

              <div className="space-y-5">
                {(["groq", "mistral", "gemini"] as const).map((service) => (
                  <section key={service} className="rounded-[20px] border border-[#e6e6e3] bg-white p-5">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold capitalize text-[#111110]">{service} key pool</p>
                        <p className="text-sm text-[#6f6f6a]">
                          {service === "groq" ? "Used for answer generation and streaming." : service === "gemini" ? "Used for document and query embeddings." : "Used for document and query embeddings."}
                        </p>
                      </div>
                      <span className="rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-3 py-1 text-xs text-[#3a3a37]">
                        {groupedKeys[service].filter((key) => key.is_enabled).length} enabled
                      </span>
                    </div>
                    <div className="space-y-2">
                      {groupedKeys[service].length === 0 ? (
                        <div className="rounded-lg border border-dashed border-[#e6e6e3] bg-[#f4f4f2] p-4 text-sm text-[#6f6f6a]">
                          No keys yet. Ragora will fall back to the environment key until you add one.
                        </div>
                      ) : (
                        groupedKeys[service].map((key) => (
                          <div key={key.id} className="grid gap-3 rounded-2xl border border-[#e6e6e3] bg-[#f4f4f2] p-4 lg:grid-cols-[1fr_auto] lg:items-center">
                            <div className="min-w-0">
                              <div className="mb-2 flex flex-wrap items-center gap-2">
                                <p className="font-semibold text-[#111110]">{key.name}</p>
                                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${key.is_enabled ? "bg-[#d8f3dc] text-[#137333]" : "bg-[#ececea] text-[#3a3a37]"}`}>
                                  {key.is_enabled ? "Enabled" : "Disabled"}
                                </span>
                              </div>
                              <p className="font-mono text-xs text-[#6f6f6a]">{key.key_value}</p>
                              {key.last_error && <p className="mt-2 line-clamp-2 text-xs text-[#B3261E]">{key.last_error}</p>}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-3 py-2 text-xs text-[#3a3a37]">
                                {key.usage_count} uses
                              </span>
                              <span className="rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-3 py-2 text-xs text-[#3a3a37]">
                                {key.failure_count} fails
                              </span>
                              <select value={key.weight} onChange={(event) => changeWeight(key, Number(event.target.value))} className="h-9 rounded-full border border-[#e6e6e3] bg-white px-2 text-xs text-[#232823]">
                                {[1, 2, 3, 5, 8, 13, 20].map((weight) => <option key={weight} value={weight}>w{weight}</option>)}
                              </select>
                              <button onClick={() => toggleKey(key)} className="grid h-9 w-9 place-items-center rounded-full border border-[#e6e6e3] bg-white text-[#232823] hover:bg-[#f4f4f2]" aria-label="Toggle key">
                                {key.is_enabled ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                              </button>
                              <button onClick={() => removeKey(key)} className="grid h-9 w-9 place-items-center rounded-lg border border-[#B3261E]/25 bg-[#B3261E]/[0.07] text-[#B3261E] hover:bg-[#B3261E]/[0.12]" aria-label="Delete key">
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                ))}
              </div>
            </section>

            <section className="rounded-[20px] border border-[#e6e6e3] bg-white p-5">
              <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#232823]" />
                  <div>
                    <p className="font-semibold text-[#111110]">Supabase Auth users</p>
                    <p className="text-xs text-[#6f6f6a]">Users are listed from Authentication and enriched with workspace data when available.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-3 py-1.5 text-xs text-[#3a3a37]">{users.length} auth users</span>
                  <span className="rounded-full bg-[#d8f3dc] px-3 py-1.5 text-xs font-semibold text-[#137333]">{users.filter((user) => user.email_verified).length} verified</span>
                  <span className="rounded-full bg-[#ececea] px-3 py-1.5 text-xs font-semibold text-[#232823]">{users.filter((user) => user.is_admin).length} admins</span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left text-sm">
                  <thead className="text-xs uppercase tracking-[0.04em] text-[#6f6f6a]">
                    <tr>
                      <th className="pb-3">User</th>
                      <th className="pb-3">Workspace</th>
                      <th className="pb-3">Provider</th>
                      <th className="pb-3">Verified</th>
                      <th className="pb-3">Admin</th>
                      <th className="pb-3">Last sign in</th>
                      <th className="pb-3">Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e6e3]">
                    {users.slice(0, 12).map((user) => (
                      <tr key={user.id}>
                        <td className="py-3">
                          <p className="font-medium text-[#111110]">{user.name}</p>
                          <p className="text-xs text-[#6f6f6a]">{user.email}</p>
                        </td>
                        <td className="py-3 text-[#3a3a37]">{user.workspace}</td>
                        <td className="py-3 capitalize text-[#6f6f6a]">{user.provider}</td>
                        <td className="py-3">{user.email_verified ? <CheckCircle2 className="h-4 w-4 text-[#137333]" /> : <span className="text-[#9a9a94]">No</span>}</td>
                        <td className="py-3">{user.is_admin ? <ShieldCheck className="h-4 w-4 text-[#232823]" /> : <span className="text-[#9a9a94]">No</span>}</td>
                        <td className="py-3 text-[#6f6f6a]">{user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : "Never"}</td>
                        <td className="py-3"><span className="rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-2 py-1 text-xs text-[#3a3a37]">{user.source || "auth"}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {users.length > 12 && <p className="mt-3 text-xs text-[#6f6f6a]">Showing the first 12 of {users.length} users.</p>}
            </section>
          </div>
        )}
      </div>
    </main>
    </AppShell>
  );
}
