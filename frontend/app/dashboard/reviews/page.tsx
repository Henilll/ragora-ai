"use client";

import { useEffect, useState } from "react";
import { Home, Loader2, MessageSquare, RefreshCw, ShieldCheck, ThumbsDown, ThumbsUp, UserPlus } from "lucide-react";
import { getFeedback, type FeedbackItem } from "@/lib/api";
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

function RatingBadge({ rating }: { rating: FeedbackItem["rating"] }) {
  const helpful = rating === "helpful";
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        helpful ? "bg-[#d8f3dc] text-[#137333]" : "bg-[#ececea] text-[#3a3a37]"
      }`}
    >
      {helpful ? <ThumbsUp size={12} /> : <ThumbsDown size={12} />}
      {helpful ? "Helpful" : "Not helpful"}
    </span>
  );
}

export default function ReviewsPage() {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const session = typeof window !== "undefined" ? getSession() : null;
  const isAdmin = Boolean(session?.user.is_admin);

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const data = await getFeedback(100);
      setItems(data.feedback ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reviews failed to load.");
    } finally {
      setLoading(false);
    }
  }

  const helpfulCount = items.filter((item) => item.rating === "helpful").length;
  const notHelpfulCount = items.length - helpfulCount;

  // Non-admins never see an admin path: only Dashboard and Reviews render.
  const railItems: RailItem[] = [
    { key: "dashboard", label: "Dashboard", icon: Home, href: "/dashboard" },
    { key: "reviews", label: "Reviews", icon: MessageSquare, href: "/dashboard/reviews" },
    { key: "leads", label: "Leads", icon: UserPlus, href: "/dashboard/leads" },
    ...(isAdmin ? [{ key: "admin", label: "Admin", icon: ShieldCheck, href: "/admin" } as RailItem] : []),
  ];

  return (
    <AppShell active="reviews" items={railItems} isAdmin={isAdmin}>
      <main className="min-h-screen bg-[#f7f7f5] px-4 py-6 sm:px-6">
        <div className="relative mx-auto max-w-4xl">
          <header className="mb-6 flex flex-col justify-between gap-4 rounded-[20px] border border-[#e6e6e3] bg-white p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <RagoraMark size={44} variant="navy" />
              <div>
                <p className="text-xl font-semibold tracking-tight text-[#111110]">Reviews</p>
                <p className="mt-1 text-sm text-[#6f6f6a]">
                  How visitors rated your widget answers - real feedback only, newest first.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {session?.user.email && (
                <span className="rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-3 py-1.5 text-xs text-[#3a3a37]">
                  {session.user.email}
                </span>
              )}
              <button
                onClick={refresh}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#e6e6e3] bg-white px-4 text-sm font-semibold text-[#111110] hover:bg-[#f4f4f2]"
              >
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>
          </header>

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
              No feedback yet - visitors can rate answers Helpful or Not helpful in the widget.
            </div>
          ) : (
            <div className="space-y-4">
              <section className="grid grid-cols-2 gap-3">
                <div className="rounded-[20px] border border-[#e6e6e3] bg-white p-4">
                  <p className="text-2xl font-semibold text-[#111110]">{helpfulCount}</p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.04em] text-[#6f6f6a]">Helpful</p>
                </div>
                <div className="rounded-[20px] border border-[#e6e6e3] bg-white p-4">
                  <p className="text-2xl font-semibold text-[#111110]">{notHelpfulCount}</p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.04em] text-[#6f6f6a]">Not helpful</p>
                </div>
              </section>

              <section className="space-y-3">
                {items.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-[20px] border border-[#e6e6e3] bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-[#111110]">{item.question || "No question recorded"}</p>
                      <RatingBadge rating={item.rating} />
                    </div>
                    {item.bot_message && (
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#3a3a37]">
                        {item.bot_message}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6f6f6a]">
                      <span>{formatTime(item.created_at)}</span>
                      <span className="font-mono">{item.widget_id}</span>
                    </div>
                  </article>
                ))}
              </section>
            </div>
          )}
        </div>
      </main>
    </AppShell>
  );
}
