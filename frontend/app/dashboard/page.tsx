"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import {
  BarChart3,
  Bot,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  FileStack,
  FileText,
  Globe,
  Home,
  Inbox,
  LogOut,
  MessageCircle,
  Play,
  Rocket,
  ShieldCheck,
  Star,
  UploadCloud,
  UserPlus,
} from "lucide-react";
import { AnalyticsPanel } from "@/components/AnalyticsPanel";
import { AppShell, type RailItem } from "@/components/AppShell";
import { ChatInterface } from "@/components/ChatInterface";
import { DocumentList } from "@/components/DocumentList";
import { FileUpload } from "@/components/FileUpload";
import { WidgetEmbed } from "@/components/WidgetEmbed";
import { WidgetHistoryPanel } from "@/components/WidgetHistoryPanel";
import type { ChatMessage, DocumentItem, WidgetAnalytics, WidgetConfig, WidgetHistory } from "@/lib/api";
import { deleteDocument, getAnalytics, getDocuments, getHistory, getWidget, getWidgetHistory, retryDocumentEmbedding, widgetHistoryExportUrl } from "@/lib/api";
import { clearSession, getSession } from "@/lib/auth";

type View = "overview" | "builder" | "playground";

const NAV_ITEMS: { id: View; label: string; icon: typeof BarChart3; description: string }[] = [
  { id: "overview", label: "Overview", icon: BarChart3, description: "Numbers, gaps, and live visitor conversations" },
  { id: "builder", label: "Builder", icon: Bot, description: "Design, preview, and publish your widget" },
  { id: "playground", label: "Playground", icon: MessageCircle, description: "Test answers against your own documents" },
];

const viewMotion = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
};

function StatCard({ icon: Icon, label, value, detail }: { icon: typeof BarChart3; label: string; value: string | number; detail: string }) {
  return (
    <div className="rounded-[20px] border border-[#e6e6e3] bg-white shadow-[0_1px_2px_rgba(17,17,16,0.04)] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="grid h-9 w-9 place-items-center rounded-lg border border-[#e6e6e3] bg-[#f4f4f2]">
          <Icon size={16} style={{ color: "var(--accent-light)" }} />
        </div>
      </div>
      <p className="text-2xl font-semibold tracking-tight text-[#111110]">{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.04em] text-[#6f6f6a]">{label}</p>
      <p className="mt-2 text-xs leading-5 text-[#6f6f6a]">{detail}</p>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [analytics, setAnalytics] = useState<WidgetAnalytics | null>(null);
  const [widgetHistory, setWidgetHistory] = useState<WidgetHistory | null>(null);
  const [widget, setWidget] = useState<WidgetConfig | null>(null);
  const [activeView, setActiveView] = useState<View>("overview");
  const [isReady, setIsReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showSources, setShowSources] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const currentView = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];
  // Issue #18: drives the polling effect below.
  const hasProcessing = documents.some((d) => d.status === "processing");
  const [railActive, setRailActive] = useState("overview");

  function scrollToSection(id: string) {
    setActiveView("overview");
    setRailActive(id);
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  const railItems: RailItem[] = [
    { key: "overview", label: "Overview", icon: Home, onClick: () => { setActiveView("overview"); setRailActive("overview"); } },
    { key: "builder", label: "Builder", icon: MessageCircle, onClick: () => { setActiveView("builder"); setRailActive("builder"); } },
    { key: "sources", label: "Sources", icon: FileText, onClick: () => { setActiveView("overview"); setRailActive("sources"); setShowSources(true); } },
    { key: "playground", label: "Playground", icon: Play, onClick: () => { setActiveView("playground"); setRailActive("playground"); } },
    { key: "analytics", label: "Analytics", icon: BarChart3, onClick: () => scrollToSection("analytics") },
    { key: "sessions", label: "Live sessions", icon: Inbox, onClick: () => scrollToSection("live-sessions") },
    { key: "reviews", label: "Reviews", icon: Star, href: "/dashboard/reviews" },
    { key: "leads", label: "Leads", icon: UserPlus, href: "/dashboard/leads" },
    ...(isAdmin ? [{ key: "site-visitors", label: "Site visitors", icon: Globe, href: "/admin/site-visitors" } as RailItem] : []),
    ...(isAdmin ? [{ key: "admin", label: "Admin", icon: ShieldCheck, href: "/admin" } as RailItem] : []),
  ];

  useEffect(() => {
    const session = getSession();
    const stored = session?.user.workspace || localStorage.getItem("rag_user_id");
    if (!stored) { router.replace("/login"); return; }
    setUserId(stored);
    setIsAdmin(Boolean(session?.user.is_admin));
    setIsReady(true);
  }, [router]);

  useEffect(() => {
    if (!userId) return;
    void refreshAll(userId);
    void refreshWidget(userId);
  }, [userId]);

  // Onboarding step 3 reads the saved widget. The builder saves without
  // telling this page, so refetch when coming back to overview.
  useEffect(() => {
    if (activeView === "overview") void refreshWidget(userId);
  }, [activeView, userId]);

  // Issue #18: poll document status while any doc is processing, so a
  // document moves Processing -> Ready without a manual Refresh. Only
  // documents are refetched, not analytics or history.
  useEffect(() => {
    if (!userId || !hasProcessing) return;
    const timer = setInterval(() => void refreshDocuments(userId), 5000);
    return () => clearInterval(timer);
  }, [userId, hasProcessing]);

  async function refreshAll(uid = userId) {
    if (!uid) return;
    const [history, docs, stats, wh] = await Promise.allSettled([
      getHistory(uid), getDocuments(uid), getAnalytics(uid), getWidgetHistory(uid),
    ] as const);
    if (history.status === "fulfilled") setMessages(history.value);
    if (docs.status === "fulfilled") setDocuments(docs.value);
    if (stats.status === "fulfilled") setAnalytics(stats.value);
    if (wh.status === "fulfilled") setWidgetHistory(wh.value);
    const failed = [history, docs, stats, wh].filter((r) => r.status === "rejected");
    setLoadError(failed.length > 0 ? "Some dashboard data did not load. Your documents and settings are unchanged - try Refresh below." : null);
  }

  async function refreshDocuments(uid = userId) {
    if (!uid) return;
    try {
      setDocuments(await getDocuments(uid));
    } catch {
      // Polling must never break the page; the next tick retries.
    }
  }

  async function refreshWidget(uid = userId) {
    if (!uid) return;
    try {
      // getWidget returns null (not an error) when no widget exists yet.
      setWidget(await getWidget(uid));
    } catch {
      // A widget fetch failure must never flag the whole dashboard; the
      // step just reads as not done until the next refresh.
      setWidget(null);
    }
  }

  function goToSources() {
    // Desktop: the Sources sidebar is always visible. Mobile: it is a
    // collapsed section, so expand it first, then scroll to it.
    if (window.matchMedia("(min-width: 1024px)").matches) {
      document.getElementById("dashboard-sources")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setShowSources(true);
    window.setTimeout(() => document.getElementById("mobile-sources-toggle")?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
  }

  async function handleHistorySearch(query: string) {
    if (!userId) return;
    const wh = await getWidgetHistory(userId, { q: query || undefined, limit: 30 });
    setWidgetHistory(wh);
  }

  async function handleDeleteDocument(docId: string) {
    if (!userId) return;
    await deleteDocument(userId, docId);
    setDocuments((c) => c.filter((d) => d.id !== docId));
  }

  async function handleRetryDocument(docId: string) {
    if (!userId) return;
    await retryDocumentEmbedding(docId);
    setDocuments((c) => c.map((d) => (d.id === docId ? { ...d, status: "processing" as const } : d)));
  }

  function logout() {
    clearSession();
    router.replace("/login");
  }

  if (!isReady || !userId) {
    return (
      <div className="app-shell grid min-h-screen place-items-center px-4" style={{ background: "#f7f7f5" }}>
        <div className="w-full max-w-sm space-y-3">
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-40 w-full" />
          <p className="text-center text-sm text-[#6f6f6a]">Loading your workspace…</p>
        </div>
      </div>
    );
  }

  const readyDocs = documents.filter((d) => (d.status ?? "ready") === "ready").length;
  const processingDocs = documents.filter((d) => d.status === "processing").length;
  const failedDocs = documents.filter((d) => d.status === "failed").length;
  // Onboarding: each step is checkable from live state, no fake progress.
  const doneSteps = (documents.length > 0 ? 1 : 0) + (messages.length > 0 ? 1 : 0) + (widget !== null ? 1 : 0);
  const initials = userId.slice(0, 2).toUpperCase();

  const sourcesBlock = (
    <div className="flex flex-col gap-3">
      <FileUpload userId={userId} onUploaded={() => refreshAll(userId)} />
      <DocumentList documents={documents} onDelete={handleDeleteDocument} onRetry={handleRetryDocument} />
    </div>
  );

  return (
    <AppShell
      active={railActive}
      items={railItems}
      fillHeight
      isAdmin={isAdmin}
      mobileActions={
        <>
          {isAdmin && (
            <Link href="/admin" className="rounded-full border border-[#232823]/30 bg-[#232823]/10 px-3 py-1.5 text-xs font-semibold text-[#232823]">Admin</Link>
          )}
          <button type="button" onClick={logout} className="rounded-full border border-[#e6e6e3] bg-white font-semibold text-[#3a3a37] hover:bg-[#f4f4f2] disabled:opacity-60 grid h-9 w-9 place-items-center p-0" aria-label="Log out">
            <LogOut size={14} />
          </button>
        </>
      }
    >
      <div className="flex min-h-0 flex-1">
      {/* Sources column: from lg up, so a laptop sees sources without scrolling past content. */}
      <aside id="dashboard-sources" className="hidden w-[280px] shrink-0 flex-col overflow-y-auto border-r border-[#e6e6e3] bg-white px-4 py-5 lg:flex">
        <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6f6f6a]">Sources</p>
        <div className="flex-1">{sourcesBlock}</div>

        <div className="mt-6 border-t border-[#e6e6e3] pt-4">
          <button type="button" onClick={logout} className="flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-sm font-medium text-[#3a3a37] hover:bg-[#ececea] hover:text-[#111110]">
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">

        {/* Mobile tabs + sources, one place, not repeated in every view */}
        <div className="shrink-0 border-b border-[#e6e6e3] bg-white px-4 py-3 lg:hidden">
          <div className="flex gap-1 rounded-full border border-[#e6e6e3] bg-[#f4f4f2] p-1" role="tablist" aria-label="Dashboard sections">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveView(item.id)}
                  className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-xs font-semibold"
                  style={{ background: active ? "#232823" : "transparent", color: active ? "#fff" : "var(--text-secondary)" }}
                >
                  <Icon size={13} />
                  {item.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            id="mobile-sources-toggle"
            onClick={() => setShowSources((v) => !v)}
            aria-expanded={showSources}
            className="mt-3 flex w-full items-center justify-between rounded-2xl border border-[#e6e6e3] bg-[#f4f4f2] px-3 py-2.5 text-left text-sm font-semibold text-[#232823]"
          >
            <span className="flex items-center gap-2">
              <UploadCloud size={15} />
              Sources: {readyDocs} ready{processingDocs > 0 ? `, ${processingDocs} processing` : ""}{failedDocs > 0 ? `, ${failedDocs} failed` : ""}
            </span>
            <ChevronDown size={15} style={{ transform: showSources ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
          </button>
          {showSources && <div className="mt-3">{sourcesBlock}</div>}
        </div>

        {/* Desktop top bar */}
        <header className="hidden h-[68px] shrink-0 items-center justify-between gap-4 border-b border-[#e6e6e3] bg-white px-6 lg:flex">
          <div className="min-w-0">
            <p className="truncate text-sm text-[#6f6f6a]">
              <span className="text-[#9a9a94]">Ragora Console / </span>
              <span className="font-semibold text-[#111110]">{currentView.label}</span>
            </p>
            <p className="truncate text-xs text-[#9a9a94]">{currentView.description}</p>
          </div>
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => refreshAll(userId)} className="rounded-full border border-[#e6e6e3] bg-white font-semibold text-[#3a3a37] hover:bg-[#f4f4f2] disabled:opacity-60 h-9 px-3 font-semibold">Refresh</button>
            <span className="flex items-center gap-2 rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-2.5 py-1 text-[11px] font-semibold text-[#3a3a37]">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-[#232823]/10 text-[10px] font-bold text-[#232823]">{initials}</span>
              {userId}
            </span>
          </div>
        </header>

        {/* Page content */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            {activeView === "overview" && (
              <motion.div key="overview" {...viewMotion} transition={{ duration: 0.28, ease: "easeOut" }} className="p-4 sm:p-6">
                <div className="flex flex-col gap-6">
                  {loadError && <div className="rounded-[16px] border border-[#B3261E]/30 bg-[#B3261E]/[0.07] px-4 py-3 text-sm leading-6 text-[#B3261E]" role="alert">{loadError}</div>}

                  <section className="rounded-[20px] border border-[#e6e6e3] bg-white shadow-[0_1px_2px_rgba(17,17,16,0.04)] p-5 sm:p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9a9a94] mb-2">Ragora console</p>
                    <h1 className="text-2xl font-semibold tracking-tight text-[#111110] sm:text-3xl">Your knowledge, in one place</h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-[#6f6f6a]">
                      Upload sources, test answers, then publish the widget. The numbers below are
                      your real workspace numbers, not demo totals.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button type="button" onClick={() => setActiveView("builder")} className="rounded-full bg-[#232823] font-semibold text-white hover:bg-[#171b17] disabled:opacity-60 inline-flex h-10 items-center gap-2 px-4">
                        <Rocket size={15} />
                        Open builder
                      </button>
                      <button type="button" onClick={() => setActiveView("playground")} className="rounded-full border border-[#e6e6e3] bg-white font-semibold text-[#3a3a37] hover:bg-[#f4f4f2] disabled:opacity-60 inline-flex h-10 items-center gap-2 px-4 font-semibold">
                        <MessageCircle size={15} />
                        Test answers
                      </button>
                    </div>
                  </section>

                  {/* Next steps: a real checklist, not a static list. Each step
                      is checkable from live state, and clicking an undone step
                      takes the user where it gets done. When all three are done
                      the section says so instead of repeating the same lines. */}
                  <section className="rounded-[20px] border border-[#e6e6e3] bg-white shadow-[0_1px_2px_rgba(17,17,16,0.04)] p-5" aria-label="Next steps">
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 className="text-sm font-semibold text-[#111110]">{doneSteps === 3 ? "You're live" : "Next steps"}</h2>
                      <p className="text-xs font-semibold text-[#6f6f6a]">{doneSteps} of 3 done</p>
                    </div>
                    {doneSteps === 3 ? (
                      <p className="mt-3 text-sm leading-6 text-[#3a3a37]">
                        Your assistant is ready - sources uploaded, answers tested, widget saved. Copy the embed code from Builder and paste it on your site.
                      </p>
                    ) : (
                      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                        <li>
                          <button type="button" onClick={goToSources} className="flex w-full items-start gap-2.5 rounded-[14px] p-1 text-left text-sm hover:bg-[#f4f4f2]">
                            {documents.length > 0 ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#137333]" /> : <FileStack size={17} className="mt-0.5 shrink-0 text-[#6f6f6a]" />}
                            <span className="leading-5 text-[#3a3a37]">
                              <strong className="text-[#111110]">Upload a source</strong><br />
                              {documents.length > 0 ? `${readyDocs} of ${documents.length} ready.` : "No documents yet. Upload from the sidebar."}
                            </span>
                          </button>
                        </li>
                        <li>
                          <button type="button" onClick={() => setActiveView("playground")} className="flex w-full items-start gap-2.5 rounded-[14px] p-1 text-left text-sm hover:bg-[#f4f4f2]">
                            {messages.length > 0 ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#137333]" /> : <MessageCircle size={17} className="mt-0.5 shrink-0 text-[#6f6f6a]" />}
                            <span className="leading-5 text-[#3a3a37]">
                              <strong className="text-[#111110]">Test in playground</strong><br />
                              {messages.length > 0 ? "Playground history exists." : "Ask a question and check the answer."}
                            </span>
                          </button>
                        </li>
                        <li>
                          <button type="button" onClick={() => setActiveView("builder")} className="flex w-full items-start gap-2.5 rounded-[14px] p-1 text-left text-sm hover:bg-[#f4f4f2]">
                            {widget !== null ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#137333]" /> : <Bot size={17} className="mt-0.5 shrink-0 text-[#6f6f6a]" />}
                            <span className="leading-5 text-[#3a3a37]">
                              <strong className="text-[#111110]">Publish the widget</strong><br />
                              {widget !== null ? "Widget saved." : "Copy the embed code from Builder and paste it on your site."}
                            </span>
                          </button>
                        </li>
                      </ul>
                    )}
                  </section>

                  <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Workspace numbers">
                    <StatCard icon={FileStack} label="Sources" value={`${readyDocs} / ${documents.length}`} detail={processingDocs > 0 ? `${processingDocs} still processing.` : failedDocs > 0 ? `${failedDocs} failed - retry from Sources, or re-upload.` : "Ready sources answer widget questions."} />
                    <StatCard icon={MessageCircle} label="Visitor questions" value={analytics?.user_messages ?? 0} detail="Questions asked through the embedded widget." />
                    <StatCard icon={BarChart3} label="Unique visitors" value={analytics?.unique_visitors ?? 0} detail="Distinct visitors who chatted with the widget." />
                    <StatCard icon={CircleAlert} label="Unanswered" value={analytics?.unanswered_count ?? 0} detail={analytics && analytics.unanswered_count > 0 ? "These questions need a new source document." : "No unanswered questions in this period."} />
                  </section>

                  <section id="analytics" style={{ scrollMarginTop: 24 }}>
                    <h2 className="mb-3 text-base font-semibold text-[#111110]">Analytics</h2>
                    <AnalyticsPanel analytics={analytics} />
                  </section>

                  <section id="live-sessions" style={{ scrollMarginTop: 24 }}>
                    <h2 className="mb-1 text-base font-semibold text-[#111110]">Live sessions</h2>
                    <p className="mb-4 text-sm text-[#6f6f6a]">Recent visitor conversations from your embedded widget.</p>
                    <WidgetHistoryPanel history={widgetHistory} onSearch={handleHistorySearch} exportCsvUrl={userId ? widgetHistoryExportUrl(userId, "csv") : undefined} exportJsonUrl={userId ? widgetHistoryExportUrl(userId, "json") : undefined} />
                  </section>
                </div>
              </motion.div>
            )}

            {activeView === "builder" && (
              <motion.div key="builder" {...viewMotion} transition={{ duration: 0.28, ease: "easeOut" }} className="p-4 sm:p-6">
                <div className="mb-5 rounded-[20px] border border-[#e6e6e3] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(17,17,16,0.04)]">
                  <h2 className="text-lg font-semibold tracking-tight text-[#111110]">Design a customer-facing assistant</h2>
                  <p className="mt-1 text-sm leading-6 text-[#6f6f6a]">
                    Tune brand, tone, instructions and install script in one place. The preview on
                    the right updates as you type.
                  </p>
                </div>
                <WidgetEmbed userId={userId} />
              </motion.div>
            )}

            {activeView === "playground" && (
              <motion.div key="playground" {...viewMotion} transition={{ duration: 0.28, ease: "easeOut" }} className="flex min-h-[calc(100vh-68px)] flex-col lg:min-h-[calc(100vh-68px)]">
                <ChatInterface
                  userId={userId}
                  messages={messages}
                  documents={documents}
                  onMessagesChange={setMessages}
                  onRefreshHistory={() => refreshAll(userId)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      </div>
    </AppShell>
  );
}
