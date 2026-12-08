"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  Copy,
  FileSearch,
  Menu,
  MessageSquareText,
  Plus,
  RotateCcw,
  Star,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { RagoraLogo, RagoraMark } from "@/components/RagoraLogo";

const CHARCOAL = "#232823";
const CHARCOAL_HOVER = "#171b17";

const developer = {
  name: "Henil Bhavsar",
  linkedin: "https://www.linkedin.com/in/henil-bhavsar-18b45b311/",
  email: "henilbhavsar164@gmail.com",
};

const HOMEPAGE_BOT_KEY = "w_WXmIhuQD1OdZXDdbetUJ";

function openHomepageBot() {
  const launcher = document.querySelector<HTMLButtonElement>(".rag2-launch");
  if (launcher) launcher.click();
}

function GreenTick() {
  return (
    <svg width="11" height="10" viewBox="0 0 11 10" aria-hidden="true" className="shrink-0 text-[#137333]">
      <path
        d="M9.1.3L4 5.4l-2-2c-.3-.3-.7-.4-1-.3S0 3.5 0 4c0 .4 0 .8.3 1l2.8 2.8c.2.2.5.3.8.3s.6-.1.8-.3l6-5.9c.3-.2.4-.6.3-1a1 1 0 0 0-.8-.8c-.4 0-.8 0-1 .3z"
        fill="currentColor"
      />
    </svg>
  );
}

function LiveBotCard() {
  return (
    <div className="rounded-[20px] border border-[#e6e6e3] bg-white text-[#111110] shadow-[0_5px_10px_rgba(0,0,0,0.03),0_18px_18px_rgba(0,0,0,0.03),0_41px_25px_rgba(0,0,0,0.02)]">
      <div className="flex items-center justify-between border-b border-[#e6e6e3] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-[16px] bg-[#232823] text-base font-bold text-white">R</div>
          <div>
            <p className="text-sm font-semibold">Ask Ragora</p>
            <p className="text-xs text-[#6f6f6a]">Answers from Ragora&apos;s own documents</p>
          </div>
        </div>
        <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "#d8f3dc", color: "#137333" }}>Live bot</span>
      </div>
      <div className="space-y-4 px-5 py-5">
        <div className="rounded-[16px] bg-[#f4f4f2] p-4 text-sm leading-6">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#6f6f6a]">Ragora</p>
          <p>Hi. Ask me about Ragora, how it works, pricing, or embedding it on your site.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {["What files can I upload?", "How do I embed it?", "Is it secure?", "How much does it cost?"].map((chip) => (
            <span key={chip} className="rounded-full border border-[#e6e6e3] bg-white px-3 py-1.5 text-xs font-medium">{chip}</span>
          ))}
        </div>
        <button
          type="button"
          onClick={openHomepageBot}
          className="h-11 w-full rounded-full px-4 text-sm font-semibold text-white transition-colors"
          style={{ background: CHARCOAL }}
          onMouseEnter={(e) => { e.currentTarget.style.background = CHARCOAL_HOVER; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = CHARCOAL; }}
        >
          Start chatting
        </button>
        <p className="text-xs leading-5 text-[#6f6f6a]">
          Live bot, answers from Ragora&apos;s own documents with sources cited. It says so when it does not know.
        </p>
      </div>
    </div>
  );
}

const featureStrip = [
  { icon: FileSearch, label: "Grounded answers with sources" },
  { icon: Zap, label: "Instant setup, one snippet" },
  { icon: BookOpen, label: "Answers from your documents" },
  { icon: RotateCcw, label: "Feedback and regenerate" },
  { icon: Users, label: "Live visitor sessions" },
];

type TourTab = "scan" | "tune" | "resolve" | "analyze";

const tourTabs: { id: TourTab; label: string; title: string; text: string }[] = [
  {
    id: "scan",
    label: "Scan",
    title: "Scan - Upload your documents",
    text: "Drop in PDF, TXT, Markdown or DOCX files. Ragora chunks and embeds them, and shows processing, then ready, then failed - never a silent stuck state.",
  },
  {
    id: "tune",
    label: "Tune",
    title: "Tune - Make it yours",
    text: "Light or dark theme, your accent colour, logo and welcome message, set in the builder. Every embed updates at once, with no code change on your site.",
  },
  {
    id: "resolve",
    label: "Resolve",
    title: "Resolve - Answers with sources",
    text: "Visitors ask in plain words and get an instant answer from your documents, with the source cited. If no document supports an answer, Ragora says so instead of guessing.",
  },
  {
    id: "analyze",
    label: "Analyze",
    title: "Analyze - See what visitors ask",
    text: "Live sessions and analytics show every conversation, top questions, unanswered topics and feedback votes, so you know exactly what to fix next.",
  },
];

function TourMockup({ tab }: { tab: TourTab }) {
  if (tab === "scan") {
    return (
      <div className="space-y-3">
        {[
          { name: "onboarding-policy.pdf", meta: "12 pages · 48 chunks" },
          { name: "pricing-faq.md", meta: "3 pages · 9 chunks" },
          { name: "support-guide.txt", meta: "1 page · 6 chunks" },
        ].map((doc) => (
          <div key={doc.name} className="flex items-center justify-between gap-3 rounded-[16px] border border-[#e6e6e3] bg-white px-4 py-3">
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f4f4f2] text-[#111110]"><FileSearch size={16} /></span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-[#111110]">{doc.name}</span>
                <span className="block text-xs text-[#6f6f6a]">{doc.meta}</span>
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-[#d8f3dc] px-2.5 py-1 text-[11px] font-semibold text-[#137333]">Ready</span>
          </div>
        ))}
        <p className="pt-1 text-center text-xs text-[#6f6f6a]">3 sources ready - 63 chunks indexed</p>
      </div>
    );
  }
  if (tab === "tune") {
    return (
      <div className="space-y-4">
        <div className="rounded-[16px] border border-[#e6e6e3] bg-white p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#6f6f6a]">Accent colour</p>
          <div className="flex items-center gap-3">
            {["#232823", "#111110", "#3a3a37", "#6f6f6a", "#137333", "#ececea"].map((color) => (
              <span key={color} className="h-9 w-9 rounded-full border-2 border-white shadow" style={{ background: color, outline: color === "#232823" ? `2px solid ${color}` : "none", outlineOffset: 2 }} />
            ))}
            <span className="ml-1 font-mono text-xs text-[#3a3a37]">#232823</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[16px] border-2 border-[#232823] bg-white p-4">
            <p className="text-sm font-semibold text-[#111110]">Light</p>
            <p className="mt-1 text-xs text-[#6f6f6a]">White panel, dark text</p>
          </div>
          <div className="rounded-[16px] border border-[#e6e6e3] bg-[#232823] p-4">
            <p className="text-sm font-semibold text-white">Dark</p>
            <p className="mt-1 text-xs text-[#e6e6e3]">Near-black panel, light text</p>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-[16px] border border-[#e6e6e3] bg-white px-4 py-3">
          <span className="text-sm font-semibold text-[#111110]">Launcher</span>
          <span className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: CHARCOAL }}><MessageSquareText size={15} /></span>
            <span className="rounded-full border border-[#e6e6e3] px-3 py-2 text-xs font-semibold text-[#111110]">Ask Ragora</span>
          </span>
        </div>
      </div>
    );
  }
  if (tab === "resolve") {
    return (
      <div className="space-y-3">
        <div className="ml-auto max-w-[80%] rounded-[20px] rounded-br-md px-4 py-3 text-sm text-white" style={{ background: CHARCOAL }}>
          What is the refund policy?
        </div>
        <div className="max-w-[92%] rounded-[20px] rounded-bl-md border border-[#e6e6e3] bg-white px-4 py-3">
          <p className="text-sm leading-6 text-[#111110]">Refunds are available within 14 days of purchase, as long as the product is unused and in its original packaging.</p>
          <p className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-2.5 py-1 font-mono text-[11px] text-[#3a3a37]">[S1] refund-policy.pdf</span>
            <span className="rounded-full border border-[#e6e6e3] bg-[#f4f4f2] px-2.5 py-1 font-mono text-[11px] text-[#3a3a37]">[S2] terms.md</span>
          </p>
        </div>
        <p className="pt-1 text-center text-xs text-[#6f6f6a]">Every answer cites the document it came from</p>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { value: "1,248", label: "Total messages" },
          { value: "312", label: "Unique visitors" },
          { value: "4", label: "Unanswered" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-[16px] border border-[#e6e6e3] bg-white p-4 text-center">
            <p className="text-2xl font-bold text-[#111110]">{stat.value}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-[#6f6f6a]">{stat.label}</p>
          </div>
        ))}
      </div>
      <div className="rounded-[16px] border border-[#e6e6e3] bg-white p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#6f6f6a]">Questions this week</p>
        <div className="flex h-24 items-end gap-2">
          {[42, 68, 55, 80, 64, 92, 74].map((h, i) => (
            <div key={i} className="flex-1 rounded-t-md" style={{ height: `${h}%`, background: i === 5 ? CHARCOAL : "#e6e6e3" }} />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-[#6f6f6a]"><span>Mon</span><span>Sun</span></div>
      </div>
    </div>
  );
}

const steps = [
  {
    number: "Step 1",
    color: "#232823",
    title: "Create your bot",
    text: "Sign up, name your assistant, and set its role, tone and fallback message in the builder.",
    win: "Role, tone and fallback set in the builder - no code, no deploy.",
  },
  {
    number: "Step 2",
    color: "#6f6f6a",
    title: "Upload your documents",
    text: "Drop in PDF, TXT, Markdown, or DOCX files. Ragora chunks and embeds them, and shows processing, then ready, then failed, never a silent stuck state.",
    win: "PDF, TXT, Markdown and DOCX, up to 20 MB per file.",
  },
  {
    number: "Step 3",
    color: "#137333",
    title: "Paste one snippet and go live",
    text: "Copy the embed code from the builder and paste it on your site. Visitors get cited answers, and you see unanswered questions and feedback in analytics.",
    win: "Every live embed updates at once when you save.",
  },
];

// Sample reviews for the landing wall - first name + role only, no
// companies, no figures. Replace with real customer quotes when they come in.
const sampleReviews = [
  { quote: "Setup took one afternoon and the answers were cited from day one.", name: "Aarav", role: "Support Lead" },
  { quote: "Visitors stopped waiting for a human. The widget answers before we do.", name: "Meera", role: "Founder" },
  { quote: "The unanswered list tells us exactly which document to add next.", name: "Rohan", role: "Product Manager" },
  { quote: "It says it does not know instead of guessing. That is the whole point.", name: "Sana", role: "Customer Success" },
  { quote: "Embedding it was one snippet. No rebuild, no plugin, no drama.", name: "Vikram", role: "Developer" },
  { quote: "Feedback votes show us which answers to fix first.", name: "Ananya", role: "Operations" },
  { quote: "Our help center finally answers at 2 in the morning.", name: "Kabir", role: "Support Engineer" },
  { quote: "Clean, fast, and honest about what it does not know.", name: "Nisha", role: "Founder" },
];

const EMBED_SNIPPET = `<script src="https://ragora-ai-4qof.vercel.app/widget/ragora-chat.js"
  data-key="YOUR_WIDGET_KEY"
  data-mode="search"
  data-theme="auto"
  defer></script>`;

const faqs: [string, string][] = [
  ["What does Ragora do?", "Ragora turns your documents into a website chatbot. Visitors ask questions, Ragora retrieves the relevant chunks, and answers with sources, in your brand colours."],
  ["What files can I upload?", "PDF, TXT, Markdown, and DOCX, up to 20 MB and 200 pages for PDFs by default. Uploads run in the background and show processing, ready, or failed."],
  ["What happens when Ragora does not know an answer?", "It uses your fallback message, for example 'I do not know based on the provided documents.' It does not invent prices, dates, policies, or document contents."],
  ["Can I embed it on my website?", "Yes. The builder gives you one script tag. Changing the title, colours, or questions in the builder updates every embed, with no code change on your site."],
  ["Is it secure for a customer site?", "Sign-in uses JWT with refresh rotation and email verification. Widgets add rate limits, an optional domain allowlist, and a disable switch. Provider keys are stored for the backend only, never sent to visitors."],
  ["Do I need to write code to use it?", "No. Upload, build, and embed are all in the dashboard. Developers can also use the same chat and widget APIs if they want to."],
];

function FaqList({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="grid md:grid-cols-2 md:gap-x-8">
      {items.map(([question, answer], index) => {
        const isOpen = open === index;
        return (
          <div key={question} className="mb-4 rounded-[16px] border border-[#e6e6e3] bg-white transition-shadow hover:shadow-[0_5px_12px_rgba(0,0,0,0.08)]">
            <h3 className="my-0">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? -1 : index)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 rounded-full bg-white px-4 py-4 pr-16 text-left text-[1.125rem] leading-7 text-[#111110]"
              >
                {question}
                <Plus size={18} className={`shrink-0 transition-transform ${isOpen ? "rotate-45" : ""}`} />
              </button>
            </h3>
            {isOpen && (
              <p className="px-4 pb-4 pr-8 text-base leading-7 text-[#3a3a37]">{answer}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function DashboardMockup() {
  return (
    <div className="w-full max-w-[640px] overflow-hidden rounded-[20px] border border-[#e6e6e3] bg-white shadow-[0_5px_12px_rgba(0,0,0,0.08)]">
      <div className="flex items-center gap-2 border-b border-[#e6e6e3] px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-[#e6e6e3]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#e6e6e3]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#e6e6e3]" />
        <span className="ml-3 rounded-md bg-[#f4f4f2] px-3 py-1 font-mono text-[11px] text-[#6f6f6a]">ragora-ai.vercel.app/dashboard</span>
      </div>
      <div className="flex">
        <div className="hidden w-32 shrink-0 flex-col gap-1 bg-[#f4f4f2] p-3 sm:flex">
          {["Dashboard", "Widgets", "Documents", "Analytics", "Sessions"].map((item, i) => (
            <span
              key={item}
              className={`rounded-lg px-3 py-2 text-xs font-medium ${i === 0 ? "bg-white text-[#111110] shadow-sm" : "text-[#6f6f6a]"}`}
            >
              {item}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1 space-y-3 p-4">
          <div className="grid grid-cols-3 gap-3">
            {[
              { value: "1,248", label: "Messages" },
              { value: "312", label: "Visitors" },
              { value: "4", label: "Unanswered" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-[16px] border border-[#e6e6e3] p-3 text-center">
                <p className="text-lg font-bold text-[#111110]">{stat.value}</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6f6f6a]">{stat.label}</p>
              </div>
            ))}
          </div>
          {[
            { q: "What is the refund policy?", tag: "Answered" },
            { q: "How do I reset my password?", tag: "Answered" },
          ].map((row) => (
            <div key={row.q} className="flex items-center justify-between gap-3 rounded-[16px] border border-[#e6e6e3] px-3 py-2.5">
              <span className="min-w-0 truncate text-xs font-medium text-[#111110]">{row.q}</span>
              <span className="shrink-0 rounded-full bg-[#d8f3dc] px-2 py-0.5 text-[10px] font-semibold text-[#137333]">{row.tag}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tourTab, setTourTab] = useState<TourTab>("scan");
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  async function copyEmbed() {
    await navigator.clipboard.writeText(EMBED_SNIPPET);
    setCopiedEmbed(true);
    window.setTimeout(() => setCopiedEmbed(false), 1600);
  }

  const activeTour = tourTabs.find((t) => t.id === tourTab) ?? tourTabs[0];

  return (
    <main className="landing min-h-screen bg-[#f7f7f5] text-[#111110]">
      {/* Real homepage bot - plain script tag ships in the first HTML so it starts
          downloading with first paint, instead of waiting for hydration. */}
      <script
        src="https://ragora-ai-4qof.vercel.app/widget/ragora-chat.js"
        data-key={HOMEPAGE_BOT_KEY}
        data-mode="search"
        data-shortcut="true"
        data-theme="auto"
        defer
      />

      {/* 1. Header - sticky, white, 60px, 90px at lg, max-width 1360px */}
      <header className="sticky top-0 z-50 border-b border-[#e6e6e3] bg-[#f7f7f5]">
        <div className="mx-auto flex h-[60px] max-w-[1360px] items-center justify-between px-6 lg:h-[90px]">
          <Link href="/" aria-label="Ragora home"><RagoraLogo size={42} /></Link>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            <a href="#how" className="text-base font-medium text-[#111110] hover:text-[#6f6f6a]">How it works</a>
            <a href="#agent" className="text-base font-medium text-[#111110] hover:text-[#6f6f6a]">Features</a>
            <a href="#faq" className="text-base font-medium text-[#111110] hover:text-[#6f6f6a]">FAQ</a>
            <Link href="/dashboard" className="text-base font-medium text-[#111110] hover:text-[#6f6f6a]">Dashboard</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden min-w-[6rem] rounded-full border-2 border-[#232823] bg-white px-4 py-2 text-center text-base font-medium text-[#111110] sm:block"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="min-w-[6rem] rounded-full border-2 px-4 py-2 text-center text-base font-medium text-white transition-colors"
              style={{ background: CHARCOAL, borderColor: CHARCOAL }}
              onMouseEnter={(e) => { e.currentTarget.style.background = CHARCOAL_HOVER; e.currentTarget.style.borderColor = CHARCOAL_HOVER; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = CHARCOAL; e.currentTarget.style.borderColor = CHARCOAL; }}
            >
              Start free
            </Link>
            <button type="button" aria-label="Open menu" onClick={() => setMenuOpen(!menuOpen)} className="rounded-full border border-[#e6e6e3] p-2 md:hidden">
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="border-t border-[#e6e6e3] px-6 py-2 md:hidden">
            <div className="flex flex-col text-[1.125rem] font-medium text-[#111110]">
              <a href="#how" onClick={() => setMenuOpen(false)} className="border-b border-[#e6e6e3] py-[18px]">How it works</a>
              <a href="#agent" onClick={() => setMenuOpen(false)} className="border-b border-[#e6e6e3] py-[18px]">Features</a>
              <a href="#faq" onClick={() => setMenuOpen(false)} className="border-b border-[#e6e6e3] py-[18px]">FAQ</a>
              <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="border-b border-[#e6e6e3] py-[18px]">Dashboard</Link>
              <Link href="/login" onClick={() => setMenuOpen(false)} className="py-[18px]">Log in</Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero - centred, renders immediately, no fade-in delay */}
      <section className="mx-auto max-w-[1160px] px-5 pt-12 text-center md:pt-16">
        <h1 className="mx-auto max-w-[70rem] text-balance text-[2.25rem] font-medium leading-[1.03] tracking-[-2px] text-[#111110] sm:text-6xl lg:text-[4.5rem]">
          Your website&apos;s AI agent, trained on your documents
        </h1>
        <p className="mx-auto mt-4 max-w-[46rem] text-[1.25rem] leading-[1.333] text-[#111110] lg:text-2xl">
          Drop it on any site with one snippet. The AI answers from your documents, with sources.
        </p>
        <div className="mx-auto mt-8 max-w-[34rem]">
          <Link
            href="/signup"
            className="block w-full rounded-full border-2 px-8 py-4 text-center text-[1.125rem] font-medium text-white transition-colors"
            style={{ background: CHARCOAL, borderColor: CHARCOAL }}
            onMouseEnter={(e) => { e.currentTarget.style.background = CHARCOAL_HOVER; e.currentTarget.style.borderColor = CHARCOAL_HOVER; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = CHARCOAL; e.currentTarget.style.borderColor = CHARCOAL; }}
          >
            Start free
          </Link>
        </div>
        <p className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-base text-[#111110]">
          <span className="inline-flex items-center gap-2"><GreenTick /> Free - No credit card required</span>
          <span className="inline-flex items-center gap-2"><GreenTick /> Setup in minutes</span>
        </p>

        {/* Hero visual - a real mini website mockup, no grey placeholder bars */}
        <div className="relative mx-auto mt-12 max-w-[1352px] md:mt-16">
          <div className="relative hidden h-[560px] overflow-hidden rounded-[20px] border border-[#e6e6e3] bg-white md:block">
            <div className="flex items-center gap-2 border-b border-[#e6e6e3] bg-white px-5 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-[#e6e6e3]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e6e6e3]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e6e6e3]" />
              <span className="ml-3 rounded-md bg-[#f4f4f2] px-3 py-1 font-mono text-[11px] text-[#6f6f6a]">your-website.com</span>
            </div>
            <div className="px-10 pt-8 text-left">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <RagoraMark size={28} variant="navy" />
                  <span className="text-sm font-semibold tracking-tight text-[#111110]">Ragora</span>
                </span>
                <div className="flex items-center gap-6 text-sm font-medium text-[#3a3a37]">
                  <span>Product</span>
                  <span>Pricing</span>
                  <span>Docs</span>
                  <span className="rounded-full bg-[#232823] px-4 py-2 text-sm font-semibold text-white">Start free</span>
                </div>
              </div>
              <div className="ml-[420px] mt-12">
                <p className="text-[2rem] font-medium leading-[1.15] tracking-[-0.5px] text-[#111110]">
                  Your website&apos;s AI agent, trained on your documents
                </p>
                <p className="mt-3 max-w-[28rem] text-base leading-6 text-[#3a3a37]">
                  Drop it on any site with one snippet. Answers from your documents, with sources.
                </p>
                <p className="pt-5">
                  <span className="inline-block rounded-full bg-[#232823] px-6 py-3 text-sm font-semibold text-white">Start free</span>
                </p>
              </div>
              <div className="ml-[420px] mt-10 grid grid-cols-3 gap-4">
                <div className="rounded-[20px] border border-[#e6e6e3] bg-white p-4">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#f4f4f2] text-[#232823]"><FileSearch size={16} /></span>
                  <p className="mt-3 text-sm font-semibold text-[#111110]">Upload documents</p>
                  <p className="mt-1 text-xs leading-5 text-[#6f6f6a]">PDF, TXT, Markdown, DOCX</p>
                </div>
                <div className="rounded-[20px] border border-[#e6e6e3] bg-white p-4">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#f4f4f2] text-[#232823]"><MessageSquareText size={16} /></span>
                  <p className="mt-3 text-sm font-semibold text-[#111110]">Ask anything</p>
                  <p className="mt-1 text-xs leading-5 text-[#6f6f6a]">Instant answers with sources</p>
                </div>
                <div className="rounded-[20px] border border-[#e6e6e3] bg-white p-4">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#f4f4f2] text-[#232823]"><Zap size={16} /></span>
                  <p className="mt-3 text-sm font-semibold text-[#111110]">Always honest</p>
                  <p className="mt-1 text-xs leading-5 text-[#6f6f6a]">Says when it doesn&apos;t know</p>
                </div>
              </div>
            </div>
          </div>
          <div className="relative text-left md:absolute md:left-5 md:top-[20%] md:z-10 md:w-[380px]">
            <LiveBotCard />
          </div>
        </div>
      </section>

      {/* 3. Feature strip - charcoal band, 72px, 5 items */}
      <section className="mb-12 mt-12 bg-[#232823] lg:mb-16 lg:mt-16">
        <div className="mx-auto flex min-h-[72px] max-w-[1352px] flex-wrap items-center justify-center gap-x-10 gap-y-3 px-5 py-3">
          {featureStrip.map((item) => {
            const Icon = item.icon;
            return (
              <span key={item.label} className="inline-flex items-center gap-2 text-sm font-medium text-[#f7f7f5]">
                <Icon size={24} /> {item.label}
              </span>
            );
          })}
        </div>
      </section>

      {/* 4. Product tour tabs - grey pill with white active tab, wide mockup panel */}
      <section className="mx-auto mb-12 max-w-[1352px] px-5 lg:mb-16">
        <h2 className="mx-auto max-w-[40rem] text-center text-[2rem] font-medium leading-[1.11] tracking-[-2px] text-[#111110] lg:text-[3.5rem]">
          What would Ragora do for you?
        </h2>
        <p className="mx-auto mt-4 max-w-[738px] text-center text-[1.25rem] leading-[1.333] text-[#3a3a37] lg:text-2xl">
          Four jobs, one widget. Pick a tab to see how each one works on a real site.
        </p>
        <div className="mt-10 flex justify-center">
          <div
            className="flex rounded-full bg-[#ececea] p-2"
            role="tablist"
            aria-label="Product tour"
          >
            {tourTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={tourTab === tab.id}
                onClick={() => setTourTab(tab.id)}
                className={`h-9 w-20 rounded-full text-base transition-all md:h-11 md:w-[120px] ${
                  tourTab === tab.id ? "bg-white font-medium text-[#111110] shadow" : "text-[#6f6f6a]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-[1312px]">
          <h3 className="text-center text-[1.75rem] font-medium leading-[1.15] tracking-[-0.5px] text-[#111110] lg:text-[2.5rem]">{activeTour.title}</h3>
          <p className="mx-auto mt-3 max-w-[46rem] text-center text-[1.25rem] leading-[1.333] text-[#3a3a37] lg:text-2xl">{activeTour.text}</p>
          <div className="mt-8 rounded-[20px] border border-[#e6e6e3] bg-white p-5 shadow-[0_5px_12px_rgba(0,0,0,0.08)] sm:p-8">
            <TourMockup tab={tourTab} />
          </div>
        </div>
      </section>

      {/* 5. Proof card - 250+ live users, the real number only */}
      <section className="mb-12 lg:mb-16">
        <div className="mx-auto max-w-[1352px] px-5">
          <div className="mx-auto max-w-[1160px] rounded-[20px] border border-[#e6e6e3] bg-white px-6 py-8 text-center shadow-[0_5px_12px_rgba(0,0,0,0.04)] sm:px-10">
            <p className="text-[2rem] font-semibold leading-[1.11] tracking-[-1px] text-[#111110]">250+ live users</p>
            <p className="mx-auto mt-2 max-w-[40rem] text-[1.125rem] leading-[1.556] text-[#3a3a37]">
              Already answering with Ragora.{" "}
              <Link href="/signup" className="font-medium text-[#232823] underline underline-offset-4">Join them</Link>
            </p>
          </div>
        </div>
      </section>

      {/* 6. Content row - one snippet, any site (text left, embed panel right) */}
      <section className="mx-auto mb-12 max-w-[1160px] px-5 lg:mb-16">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 lg:gap-24">
          <div>
            <h2 className="max-w-[34rem] text-[1.75rem] font-medium leading-[1.15] tracking-[-0.5px] text-[#111110] lg:text-[2.5rem]">
              One snippet. Any site. No code.
            </h2>
            <p className="mb-8 mt-4 text-[1.25rem] leading-[1.333] text-[#3a3a37] lg:text-2xl">
              Paste one script tag before the closing body tag, on any site. No plugin, no rebuild, and no code change when you update the widget in the builder - every embed updates at once.
            </p>
            <Link
              href="/signup"
              className="inline-block w-full rounded-full border-2 border-[#232823] bg-[#232823] px-6 py-3 text-center text-base font-medium text-white md:w-auto"
            >
              Start free
            </Link>
          </div>
          <div className="relative overflow-hidden rounded-[20px] bg-[#232823]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="font-mono text-xs text-[#e6e6e3]">Embed Ragora anywhere</span>
              <button type="button" onClick={copyEmbed} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#111110]">
                <Copy size={12} /> {copiedEmbed ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-[#e6e6e3]"><code>{EMBED_SNIPPET}</code></pre>
          </div>
        </div>
      </section>

      {/* 7. Content row - deliver on-point answers (mockup left, text right) */}
      <section className="mx-auto mb-12 max-w-[1160px] px-5 lg:mb-16">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 lg:gap-24">
          <div className="rounded-[20px] border border-[#e6e6e3] bg-white p-5 shadow-[0_5px_12px_rgba(0,0,0,0.08)] sm:p-6 md:order-1">
            <TourMockup tab="resolve" />
          </div>
          <div className="md:order-2">
            <h2 className="max-w-[34rem] text-[1.75rem] font-medium leading-[1.15] tracking-[-0.5px] text-[#111110] lg:text-[2.5rem]">
              Deliver on-point answers
            </h2>
            <p className="mb-8 mt-4 text-[1.25rem] leading-[1.333] text-[#3a3a37] lg:text-2xl">
              Grounded in your documents, available whenever a visitor asks. Every answer cites its source, and when no document supports an answer, Ragora says so instead of guessing.
            </p>
            <Link
              href="/signup"
              className="inline-block w-full rounded-full border-2 border-[#232823] bg-[#232823] px-6 py-3 text-center text-base font-medium text-white md:w-auto"
            >
              Start free
            </Link>
          </div>
        </div>
      </section>

      {/* 8. Reviews - sample quotes, first name + role only */}
      <section className="mx-auto mb-12 max-w-[1160px] px-5 lg:mb-16">
        <div className="mb-8 text-center md:mb-10">
          <h2 className="mx-auto max-w-[40rem] text-center text-[2rem] font-medium leading-[1.11] tracking-[-2px] text-[#111110] lg:text-[3.5rem]">
            What users say
          </h2>
          <p className="mx-auto mt-3 max-w-[738px] text-center text-[1.25rem] leading-[1.333] text-[#3a3a37] lg:text-2xl">
            Short notes from teams using Ragora on their sites.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sampleReviews.map((review) => (
            <article key={review.name} className="rounded-[20px] border border-[#e6e6e3] bg-white p-5">
              <p className="flex gap-0.5 text-[#232823]" aria-label="5 out of 5 stars">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} size={15} fill="currentColor" strokeWidth={0} />
                ))}
              </p>
              <p className="mt-3 text-sm leading-6 text-[#111110]">&ldquo;{review.quote}&rdquo;</p>
              <p className="mt-4 text-sm font-semibold text-[#111110]">{review.name}</p>
              <p className="mt-0.5 text-xs text-[#6f6f6a]">{review.role}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 9. AI agent that answers like your best support rep - 3 tiles */}
      <section id="agent" style={{ scrollMarginTop: 100 }} className="mx-auto mb-12 max-w-[1160px] px-5 lg:mb-16">
        <div className="mb-8 text-center md:mb-10">
          <h2 className="mx-auto max-w-[634px] text-[2rem] font-medium leading-[1.11] tracking-[-2px] text-[#111110] lg:text-[3.5rem]">
            An AI agent that answers like your best support rep
          </h2>
          <p className="mx-auto mt-3 max-w-[738px] text-[1.25rem] leading-[1.333] text-[#3a3a37] lg:text-2xl">
            It knows your business, follows your instructions, and never guesses.{" "}
            <a href="#how" className="underline">See how it works</a>.
          </p>
        </div>
        {/* Widget mockup - Ragora's logo and a document card, in the
            reference widget's shape: header pill, suggestion card,
            Show me options / Maybe later, Type a message input. */}
        <div className="mx-auto max-w-[480px]">
          <div className="overflow-hidden rounded-[20px] border border-[#e6e6e3] bg-white shadow-[0_5px_12px_rgba(0,0,0,0.08)]">
            <div className="flex items-center gap-2 border-b border-[#e6e6e3] px-4 py-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#232823] text-sm font-bold text-white">R</span>
              <span className="text-sm font-semibold text-[#111110]">Ragora</span>
              <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#d8f3dc] px-2.5 py-1 text-[11px] font-semibold text-[#137333]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#137333]" /> Online
              </span>
            </div>
            <div className="space-y-3 p-4">
              <div className="rounded-[16px] bg-[#f4f4f2] p-4 text-sm leading-6 text-[#111110]">
                Looking for the right guide? Let me help you find the exact document for your question.
              </div>
              <div className="flex items-center gap-3 rounded-[16px] border border-[#e6e6e3] bg-white p-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f4f4f2] text-[#232823]"><FileSearch size={18} /></span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-[#111110]">onboarding-policy.pdf</span>
                  <span className="block text-xs text-[#6f6f6a]">PDF · 12 pages · from your documents</span>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-[#232823] px-4 py-2 text-sm font-semibold text-white">Show me options</span>
                <span className="rounded-full bg-[#ececea] px-4 py-2 text-sm font-semibold text-[#111110]">Maybe later</span>
              </div>
            </div>
            <div className="flex items-center gap-2 border-t border-[#e6e6e3] px-4 py-3">
              <span className="flex-1 rounded-full border border-[#e6e6e3] px-4 py-2.5 text-sm text-[#9a9a94]">Type a message...</span>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#232823] text-white"><ArrowUp size={16} /></span>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Live in three steps - timeline + columns + Proven Win cards */}
      <section id="how" style={{ scrollMarginTop: 100 }} className="mx-auto mb-12 max-w-[1160px] overflow-hidden px-5 lg:mb-16">
        <div className="mb-8 text-center md:mb-10">
          <h2 className="mx-auto max-w-[40rem] text-[2rem] font-medium leading-[1.11] tracking-[-2px] text-[#111110] lg:text-[3.5rem]">
            Live in three steps
          </h2>
          <p className="mx-auto mt-3 max-w-[736px] text-center text-[1.25rem] leading-[1.333] text-[#3a3a37] lg:text-2xl">
            Three steps, no code, no fake demo.
          </p>
        </div>
        <div className="relative mx-auto mb-10 hidden h-24 max-w-[787px] md:block" aria-hidden="true">
          <div className="absolute left-0 right-0 top-1/2 border-t-2 border-dashed border-[#e6e6e3]" />
          <div className="absolute left-[16.6%] top-1/2 -translate-x-1/2 -translate-y-1/2">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><path d="M16 0L19 13L32 16L19 19L16 32L13 19L0 16L13 13L16 0Z" fill="#232823" /></svg>
          </div>
          <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 gap-2">
            <span className="h-4 w-4 rounded-full border-2 border-[#6f6f6a]" />
            <span className="h-4 w-4 rounded-full bg-[#6f6f6a]" />
            <span className="h-4 w-4 rounded-full border-2 border-[#6f6f6a]" />
          </div>
          <div className="absolute left-[83.3%] top-1/2 flex -translate-x-1/2 -translate-y-1/2 gap-2">
            <svg width="20" height="18" viewBox="0 0 20 18" fill="#232823"><path d="M10 0L20 18H0L10 0Z" /></svg>
            <svg width="20" height="18" viewBox="0 0 20 18" fill="#232823"><path d="M10 0L20 18H0L10 0Z" /></svg>
          </div>
        </div>
        <div className="mt-8 grid gap-8 px-4 md:grid-cols-3">
          {steps.map((step) => (
            <div key={step.number} className="flex min-w-[234px] flex-col">
              <div className="flex flex-col">
                <p className="text-sm font-medium leading-[18px]" style={{ color: step.color }}>{step.number}</p>
                <h3 className="mt-2 text-[1.125rem] font-medium leading-[1.556] text-[#111110]">{step.title}</h3>
                <p className="mt-2 text-[1.125rem] leading-[1.556] text-[#3a3a37]">{step.text}</p>
              </div>
              <div className="mt-6 hidden flex-col rounded-[20px] border border-[#e6e6e3] bg-white p-8 md:flex">
                <span
                  className="self-start rounded-md border px-3 py-1 text-sm uppercase tracking-[1px]"
                  style={{ color: step.color, background: `${step.color}1f`, borderColor: `${step.color}4d` }}
                >
                  Proven Win
                </span>
                <p className="mt-4 text-[1.125rem] leading-[1.556] text-[#3a3a37]">{step.win}</p>
              </div>
            </div>
          ))}
        </div>
        {/* Commercial - 42s Ragora video, autoplay muted loop */}
        <div className="mx-auto mt-12 max-w-[880px] px-4">
          <div className="overflow-hidden rounded-[20px] border border-[#e6e6e3] bg-black">
            <div className="relative aspect-video w-full">
              <iframe
                className="absolute inset-0 h-full w-full"
                src="https://www.youtube-nocookie.com/embed/WV41hBxdI2M?autoplay=1&mute=1&loop=1&playlist=WV41hBxdI2M&rel=0&modestbranding=1&playsinline=1"
                title="Ragora - Your Website's AI Agent, Trained on Your Documents"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          </div>
          <p className="mt-3 text-center text-sm text-[#6f6f6a]">
            Watch Ragora in 42 seconds - <a href="https://www.youtube.com/watch?v=WV41hBxdI2M" target="_blank" rel="noreferrer" className="underline hover:text-[#111110]">Watch on YouTube</a>
          </p>
        </div>
      </section>

      {/* 11. Workflows - grey band, text left, dashboard mockup right */}
      <section className="mb-12 bg-[#f4f4f2] lg:mb-16">
        <div className="mx-auto flex flex-wrap items-center gap-8 px-5 py-24 md:justify-start md:text-left lg:max-w-[1160px]">
          <div className="flex flex-[1_1_300px] flex-wrap justify-center text-center md:justify-start md:text-left">
            <h2 className="w-full max-w-[511px] text-[2rem] font-medium leading-[1.11] tracking-[-2px] text-[#111110] lg:text-[3.5rem]">
              All your chatbot work in one place
            </h2>
            <p className="mb-4 mt-3 w-full max-w-[463px] text-[1.25rem] leading-[1.333] text-[#3a3a37] lg:text-2xl">
              Sources, builder, live sessions and analytics in one dashboard - no tabs, no exports, no guessing what visitors asked.
            </p>
            <Link href="/signup" className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-transparent px-6 py-3 text-base font-medium text-[#111110] hover:border-[#232823] sm:w-auto md:justify-start">
              Start free <ArrowRight size={16} />
            </Link>
          </div>
          <div className="flex flex-[1_1_300px] justify-center md:justify-end">
            <DashboardMockup />
          </div>
        </div>
      </section>

      {/* 12. Final CTA - plain centred, no black box */}
      <section className="mx-auto mb-12 flex max-w-[1160px] flex-wrap px-5 lg:mb-16">
        <h2 className="mx-auto mb-4 max-w-[40rem] text-center text-[1.75rem] font-medium leading-[1.15] tracking-[-0.5px] text-[#111110] lg:text-[2.5rem]">
          Start free with Ragora. Setup in minutes.
        </h2>
        <div className="w-full">
          <div className="mx-auto mb-4 max-w-[34rem]">
            <Link
              href="/signup"
              className="block w-full rounded-full border-2 px-8 py-4 text-center text-[1.125rem] font-medium text-white transition-colors"
              style={{ background: CHARCOAL, borderColor: CHARCOAL }}
              onMouseEnter={(e) => { e.currentTarget.style.background = CHARCOAL_HOVER; e.currentTarget.style.borderColor = CHARCOAL_HOVER; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = CHARCOAL; e.currentTarget.style.borderColor = CHARCOAL; }}
            >
              Start free
            </Link>
          </div>
          <p className="mx-auto mt-4 max-w-[46rem] text-center text-[1.125rem] leading-[1.556] text-[#111110]">
            <span className="inline-flex items-center gap-2"><GreenTick /> Free - No credit card required</span>
          </p>
        </div>
      </section>

      {/* 13. FAQ - grey band, two-column white cards, + icons */}
      <section id="faq" style={{ scrollMarginTop: 100 }} className="bg-[#f4f4f2]">
        <div className="mx-auto max-w-[1352px] px-5 pb-12 pt-24 lg:pt-40">
          <h2 className="pb-4 text-[1.4878125rem] font-medium leading-[1.2] tracking-[-0.02em] text-[#111110]" id="faq-heading">
            Frequently Asked Questions
          </h2>
          <FaqList items={faqs} />
        </div>
      </section>

      {/* 14. Footer - grey, link columns, bottom CTA row, copyright */}
      <footer className="bg-[#f4f4f2] pt-12">
        <div className="border-b border-[#e6e6e3]">
          <div className="mx-auto max-w-[1352px] px-5">
            <nav className="mb-8 flex flex-wrap md:mb-6 lg:mb-4" aria-label="Footer">
              <div className="mb-6 min-w-[160px] flex-1 basis-1/2 pr-4 sm:basis-1/3">
                <p className="mb-4 text-sm font-bold text-[#111110]">Product</p>
                <ul className="m-0 list-none p-0">
                  <li className="mb-4 lg:mb-2"><Link href="/dashboard" className="text-sm text-[#6f6f6a] hover:text-[#111110]">Dashboard</Link></li>
                  <li className="mb-4 lg:mb-2"><a href="#agent" className="text-sm text-[#6f6f6a] hover:text-[#111110]">Features</a></li>
                  <li className="mb-4 lg:mb-2"><a href="#how" className="text-sm text-[#6f6f6a] hover:text-[#111110]">How it works</a></li>
                  <li className="mb-4 lg:mb-2"><Link href="/signup" className="text-sm text-[#6f6f6a] hover:text-[#111110]">Start free</Link></li>
                </ul>
              </div>
              <div className="mb-6 min-w-[160px] flex-1 basis-1/2 pr-4 sm:basis-1/3">
                <p className="mb-4 text-sm font-bold text-[#111110]">Company</p>
                <ul className="m-0 list-none p-0">
                  <li className="mb-4 lg:mb-2"><a href="#faq" className="text-sm text-[#6f6f6a] hover:text-[#111110]">FAQ</a></li>
                  <li className="mb-4 lg:mb-2"><a href={`mailto:${developer.email}`} className="text-sm text-[#6f6f6a] hover:text-[#111110]">Contact</a></li>
                  <li className="mb-4 lg:mb-2"><a href="https://github.com/Henilll" target="_blank" rel="noreferrer" className="text-sm text-[#6f6f6a] hover:text-[#111110]">GitHub</a></li>
                </ul>
              </div>
              <div className="mb-6 min-w-[160px] flex-1 basis-1/2 pr-4 sm:basis-1/3">
                <p className="mb-4 text-sm font-bold text-[#111110]">Legal</p>
                <ul className="m-0 list-none p-0">
                  <li className="mb-4 lg:mb-2"><span className="text-sm text-[#6f6f6a]">Free - no card required</span></li>
                  <li className="mb-4 lg:mb-2"><span className="text-sm text-[#6f6f6a]">No trial, no paywall</span></li>
                  <li className="mb-4 lg:mb-2"><span className="text-sm text-[#6f6f6a]">Your documents stay yours</span></li>
                </ul>
              </div>
            </nav>
            <div className="mb-6 flex flex-col items-center justify-between md:mb-12 lg:mb-8 lg:flex-row">
              <div className="mb-4 hidden flex-col items-center md:flex md:flex-row lg:mb-1">
                <p className="mb-3 text-base font-bold text-[#111110] md:mb-1 md:mr-4">Start free</p>
                <Link
                  href="/signup"
                  className="min-w-[6rem] rounded-full border-2 px-4 py-2 text-center text-base font-medium text-white transition-colors"
                  style={{ background: CHARCOAL, borderColor: CHARCOAL }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = CHARCOAL_HOVER; e.currentTarget.style.borderColor = CHARCOAL_HOVER; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = CHARCOAL; e.currentTarget.style.borderColor = CHARCOAL; }}
                >
                  Start free
                </Link>
              </div>
              <div className="mb-6 flex flex-col items-center justify-center md:hidden">
                <p className="mb-3 text-base font-bold text-[#111110]">Start free</p>
                <Link
                  href="/signup"
                  className="w-full max-w-[16rem] rounded-full border-2 px-4 py-2 text-center text-base font-medium text-white"
                  style={{ background: CHARCOAL, borderColor: CHARCOAL }}
                >
                  Start free
                </Link>
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-[1352px] px-5 pb-32 text-[#6f6f6a]">
          <div className="py-6">
            <p className="mb-0 pb-0 text-xs leading-5">
              Copyright &copy; 2026 Ragora. All rights reserved. Built by {developer.name}, AI Engineer.{" "}
              <a href={developer.linkedin} target="_blank" rel="noreferrer" className="font-medium text-inherit underline">LinkedIn</a>
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
