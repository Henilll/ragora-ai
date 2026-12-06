"use client";

import { useEffect, useState } from "react";
import { Home, Loader2, Mail, MessageSquare, RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import { getLeads, leadsExportUrl, type LeadItem } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { RagoraMark } from "@/components/RagoraLogo";
import { AppShell, type RailItem } from "@/components/AppShell";

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleString("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function LeadsPage() {
  const [items, setItems] = useState<LeadItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const session = typeof window !== "undefined" ? getSession() : null;
  const userId = session?.user.workspace || "";
  const isAdmin = Boolean(session?.user.is_admin);

  useEffect(() => {
    void refresh("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void refresh(query), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function refresh(q: string) {
    setLoading(true);
    setError(null);
    try {
      const data = await getLeads(userId, { q, limit: 100 });
      setItems(data.leads ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Leads failed to load.");
    } finally {
      setLoading(false);
    }
  }

  // Non-admins never see an admin path: only Dashboard, Reviews and Leads render.
  const railItems: RailItem[] = [
    { key: "dashboard", label: "Dashboard", icon: Home, href: "/dashboard" },
    { key: "reviews", label: "Reviews", icon: MessageSquare, href: "/dashboard/reviews" },
    { key: "leads", label: "Leads", icon: UserPlus, href: "/dashboard/leads" },
    ...(isAdmin ? [{ key: "admin", label: "Admin", icon: ShieldCheck, href: "/admin" } as RailItem] : []),
  ];

  return (
    <AppShell active="leads" items={railItems} isAdmin={isAdmin}>
      <main className="min-h-screen bg-[#f7f7f5] px-4 py-6 sm:px-6">
        <div className="relative mx-auto max-w-4xl">
          <header className="mb-6 flex flex-col justify-between gap-4 rounded-[20px] border border-[#e6e6e3] bg-white p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <RagoraMark size={44} variant="navy" />
              <div>
                <p className="text-xl font-semibold tracking-tight text-[#111110]">Leads</p>
                <p className="mt-1 text-sm text-[#6f6f6a]">
                  Visitors who shared their details through your widget - newest first.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {userId && (
                <a className="badge" href={leadsExportUrl(userId)} target="_blank" rel="noreferrer">
                  Export CSV
                </a>
              )}
              <button
                onClick={() => void refresh(query)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#e6e6e3] bg-white px-4 text-sm font-semibold text-[#111110] hover:bg-[#f4f4f2]"
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>
          </header>

          <div className="mb-5">
            <input
              className="h-11 w-full rounded-full border border-[#e6e6e3] bg-white px-4 text-sm text-[#111110] placeholder:text-[#9a9a94] focus:border-[#232823] focus:outline-none focus:ring-2 focus:ring-[#232823]/10"
              style={{ maxWidth: 320 }}
              placeholder="Search name, email or message..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search leads"
            />
          </div>

          {error && (
            <div className="mb-5 rounded-[20px] border border-[#B3261E]/30 bg-[#B3261E]/[0.07] px-4 py-3 text-sm text-[#B3261E]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid min-h-[50vh] place-items-center">
              <Loader2 className="h-8 w-8 animate-spin text-[#232823]" />
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[#e6e6e3] bg-white p-6 text-sm text-[#6f6f6a]">
              No leads yet - when a visitor shares their details through your widget, they will appear here.
            </div>
          ) : (
            <section className="space-y-3">
              {items.map((item) => (
                <article
                  key={`${item.visitor_id}-${item.timestamp}`}
                  className="rounded-[20px] border border-[#e6e6e3] bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-[#111110]">{item.name}</p>
                    <a
                      href={`mailto:${item.email}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#ececea] px-3 py-1 text-xs font-semibold text-[#3a3a37] hover:bg-[#e6e6e3]"
                    >
                      <Mail size={12} />
                      {item.email}
                    </a>
                  </div>
                  {item.message && (
                    <p className="mt-2 text-sm leading-relaxed text-[#3a3a37]">{item.message}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6f6f6a]">
                    <span>{formatTime(item.timestamp)}</span>
                    <span className="font-mono">{item.widget_id}</span>
                    <span className="font-mono">{item.visitor_id}</span>
                  </div>
                </article>
              ))}
            </section>
          )}
        </div>
      </main>
    </AppShell>
  );
}
