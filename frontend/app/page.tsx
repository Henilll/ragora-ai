"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Copy,
  FileSearch,
  Menu,
  MessageSquareText,
  Plus,
  RotateCcw,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { RagoraLogo } from "@/components/RagoraLogo";

const RED = "#ee0007";
const RED_HOVER = "#c90006";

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
    <svg width="11" height="10" viewBox="0 0 11 10" aria-hidden="true" className="shrink-0 text-[#00c057]">
      <path
        d="M9.1.3L4 5.4l-2-2c-.3-.3-.7-.4-1-.3S0 3.5 0 4c0 .4 0 .8.3 1l2.8 2.8c.2.2.5.3.8.3s.6-.1.8-.3l6-5.9c.3-.2.4-.6.3-1a1 1 0 0 0-.8-.8c-.4 0-.8 0-1 .3z"
        fill="currentColor"
      />
    </svg>
  );
}

function LiveBotCard() {
  return (
    <div className="rounded-2xl border border-[#e2e2e4] bg-white text-[#1b1b20] shadow-[0_5px_10px_rgba(0,0,0,0.03),0_18px_18px_rgba(0,0,0,0.03),0_41px_25px_rgba(0,0,0,0.02)]">
      <div className="flex items-center justify-between border-b border-[#eeeeef] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-[10px] bg-[#0f0f10] text-base font-bold text-white">R</div>
          <div>
            <p className="text-sm font-semibold">Ask Ragora</p>
            <p className="text-xs text-[#767680]">Answers from Ragora&apos;s own documents</p>
          </div>
        </div>
        <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "rgba(238,0,7,0.10)", color: RED }}>Live bot</span>
      </div>
      <div className="space-y-4 px-5 py-5">
        <div className="rounded-xl bg-[#f6f6f7] p-4 text-sm leading-6">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#767680]">Ragora</p>
          <p>Hi. Ask me about Ragora, how it works, pricing, or embedding it on your site.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {["What files can I upload?", "How do I embed it?", "Is it secure?", "How much does it cost?"].map((chip) => (
            <span key={chip} className="rounded-full border border-[#d4d4d7] bg-white px-3 py-1.5 text-xs font-medium">{chip}</span>
          ))}
        </div>
        <button
          type="button"
          onClick={openHomepageBot}
          className="h-11 w-full rounded-[10px] px-4 text-sm font-semibold text-white transition-colors"
          style={{ background: RED }}
          onMouseEnter={(e) => { e.currentTarget.style.background = RED_HOVER; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = RED; }}
        >
          Start chatting
        </button>
        <p className="text-xs leading-5 text-[#767680]">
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
          <div key={doc.name} className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e2e4] bg-white px-4 py-3">
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#f6f6f7] text-[#0f0f10]"><FileSearch size={16} /></span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-[#1b1b20]">{doc.name}</span>
                <span className="block text-xs text-[#767680]">{doc.meta}</span>
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-[rgba(0,192,87,0.10)] px-2.5 py-1 text-[11px] font-semibold text-[#007a3d]">Ready</span>
          </div>
        ))}
        <p className="pt-1 text-center text-xs text-[#767680]">3 sources ready - 63 chunks indexed</p>
      </div>
    );
  }
  if (tab === "tune") {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#e2e2e4] bg-white p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#767680]">Accent colour</p>
          <div className="flex items-center gap-3">
            {["#ee0007", "#0156F9", "#2E7D5B", "#0F766E", "#D97706", "#0f0f10"].map((color) => (
              <span key={color} className="h-9 w-9 rounded-full border-2 border-white shadow" style={{ background: color, outline: color === "#ee0007" ? `2px solid ${color}` : "none", outlineOffset: 2 }} />
            ))}
            <span className="ml-1 font-mono text-xs text-[#3b3b43]">#ee0007</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border-2 border-[#0f0f10] bg-white p-4">
            <p className="text-sm font-semibold text-[#0f0f10]">Light</p>
            <p className="mt-1 text-xs text-[#767680]">White panel, dark text</p>
          </div>
          <div className="rounded-xl border border-[#e2e2e4] bg-[#0f0f10] p-4">
            <p className="text-sm font-semibold text-white">Dark</p>
            <p className="mt-1 text-xs text-[#e2e2e4]">Near-black panel, light text</p>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[#e2e2e4] bg-white px-4 py-3">
          <span className="text-sm font-semibold text-[#0f0f10]">Launcher</span>
          <span className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: RED }}><MessageSquareText size={15} /></span>
            <span className="rounded-full border border-[#e2e2e4] px-3 py-2 text-xs font-semibold text-[#0f0f10]">Ask Ragora</span>
          </span>
        </div>
      </div>
    );
  }
  if (tab === "resolve") {
    return (
      <div className="space-y-3">
        <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-md px-4 py-3 text-sm text-white" style={{ background: RED }}>
          What is the refund policy?
        </div>
        <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-[#e2e2e4] bg-white px-4 py-3">
          <p className="text-sm leading-6 text-[#1b1b20]">Refunds are available within 14 days of purchase, as long as the product is unused and in its original packaging.</p>
          <p className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-full border border-[#d4d4d7] bg-[#f6f6f7] px-2.5 py-1 font-mono text-[11px] text-[#3b3b43]">[S1] refund-policy.pdf</span>
            <span className="rounded-full border border-[#d4d4d7] bg-[#f6f6f7] px-2.5 py-1 font-mono text-[11px] text-[#3b3b43]">[S2] terms.md</span>
          </p>
        </div>
        <p className="pt-1 text-center text-xs text-[#767680]">Every answer cites the document it came from</p>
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
          <div key={stat.label} className="rounded-xl border border-[#e2e2e4] bg-white p-4 text-center">
            <p className="text-2xl font-bold text-[#1b1b20]">{stat.value}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-[#767680]">{stat.label}</p>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-[#e2e2e4] bg-white p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#767680]">Questions this week</p>
        <div className="flex h-24 items-end gap-2">
          {[42, 68, 55, 80, 64, 92, 74].map((h, i) => (
            <div key={i} className="flex-1 rounded-t-md" style={{ height: `${h}%`, background: i === 5 ? RED : "#d4d4d7" }} />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-[#767680]"><span>Mon</span><span>Sun</span></div>
      </div>
    </div>
  );
}

const steps = [
  {
    number: "Step 1",
    color: "#d76031",
    title: "Create your bot",
    text: "Sign up, name your assistant, and set its role, tone and fallback message in the builder.",
    win: "Role, tone and fallback set in the builder - no code, no deploy.",
  },
  {
    number: "Step 2",
    color: "#a2aa7d",
    title: "Upload your documents",
    text: "Drop in PDF, TXT, Markdown, or DOCX files. Ragora chunks and embeds them, and shows processing, then ready, then failed, never a silent stuck state.",
    win: "PDF, TXT, Markdown and DOCX, up to 20 MB per file.",
  },
  {
    number: "Step 3",
    color: "#da851e",
    title: "Paste one snippet and go live",
    text: "Copy the embed code from the builder and paste it on your site. Visitors get cited answers, and you see unanswered questions and feedback in analytics.",
    win: "Every live embed updates at once when you save.",
  },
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
          <div key={question} className="mb-4 rounded-[10px] bg-white transition-shadow hover:shadow-[0_5px_12px_rgba(0,0,0,0.08)]">
            <h3 className="my-0">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? -1 : index)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-4 rounded-[10px] bg-white px-4 py-4 pr-16 text-left text-[1.125rem] leading-7 text-[#1b1b20]"
              >
                {question}
                <Plus size={18} className={`shrink-0 transition-transform ${isOpen ? "rotate-45" : ""}`} />
              </button>
            </h3>
            {isOpen && (
              <p className="px-4 pb-4 pr-8 text-base leading-7 text-[#3b3b43]">{answer}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function DashboardMockup() {
  return (
    <div className="w-full max-w-[640px] overflow-hidden rounded-2xl border border-[#e2e2e4] bg-white shadow-[0_5px_12px_rgba(0,0,0,0.08)]">
      <div className="flex items-center gap-2 border-b border-[#eeeeef] px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-[#e2e2e4]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#e2e2e4]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#e2e2e4]" />
        <span className="ml-3 rounded-md bg-[#f6f6f7] px-3 py-1 font-mono text-[11px] text-[#767680]">ragora-ai.vercel.app/dashboard</span>
      </div>
      <div className="flex">
        <div className="hidden w-32 shrink-0 flex-col gap-1 bg-[#f6f6f7] p-3 sm:flex">
          {["Dashboard", "Widgets", "Documents", "Analytics", "Sessions"].map((item, i) => (
            <span
              key={item}
              className={`rounded-lg px-3 py-2 text-xs font-medium ${i === 0 ? "bg-white text-[#0f0f10] shadow-sm" : "text-[#767680]"}`}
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
              <div key={stat.label} className="rounded-xl border border-[#e2e2e4] p-3 text-center">
                <p className="text-lg font-bold text-[#1b1b20]">{stat.value}</p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#767680]">{stat.label}</p>
              </div>
            ))}
          </div>
          {[
            { q: "What is the refund policy?", tag: "Answered" },
            { q: "How do I reset my password?", tag: "Answered" },
          ].map((row) => (
            <div key={row.q} className="flex items-center justify-between gap-3 rounded-xl border border-[#e2e2e4] px-3 py-2.5">
              <span className="min-w-0 truncate text-xs font-medium text-[#1b1b20]">{row.q}</span>
              <span className="shrink-0 rounded-full bg-[rgba(0,192,87,0.10)] px-2 py-0.5 text-[10px] font-semibold text-[#007a3d]">{row.tag}</span>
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
    <main className="landing min-h-screen bg-white text-[#1b1b20]">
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
      <header className="sticky top-0 z-50 border-b border-[#f6f6f7] bg-white">
        <div className="mx-auto flex h-[60px] max-w-[1360px] items-center justify-between px-6 lg:h-[90px]">
          <Link href="/" aria-label="Ragora home"><RagoraLogo size={42} /></Link>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            <a href="#how" className="text-base font-medium text-[#0f0f10] hover:text-[#767680]">How it works</a>
            <a href="#agent" className="text-base font-medium text-[#0f0f10] hover:text-[#767680]">Features</a>
            <a href="#faq" className="text-base font-medium text-[#0f0f10] hover:text-[#767680]">FAQ</a>
            <Link href="/dashboard" className="text-base font-medium text-[#0f0f10] hover:text-[#767680]">Dashboard</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden min-w-[6rem] rounded-[10px] border-2 border-[#0f0f10] bg-white px-4 py-2 text-center text-base font-medium text-[#0f0f10] sm:block"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="min-w-[6rem] rounded-[10px] border-2 px-4 py-2 text-center text-base font-medium text-white transition-colors"
              style={{ background: RED, borderColor: RED }}
              onMouseEnter={(e) => { e.currentTarget.style.background = RED_HOVER; e.currentTarget.style.borderColor = RED_HOVER; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = RED; e.currentTarget.style.borderColor = RED; }}
            >
              Start free
            </Link>
            <button type="button" aria-label="Open menu" onClick={() => setMenuOpen(!menuOpen)} className="rounded-[10px] border border-[#eeeeef] p-2 md:hidden">
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="border-t border-[#eeeeef] px-6 py-2 md:hidden">
            <div className="flex flex-col text-[1.125rem] font-medium text-[#0f0f10]">
              <a href="#how" onClick={() => setMenuOpen(false)} className="border-b border-[#eeeeef] py-[18px]">How it works</a>
              <a href="#agent" onClick={() => setMenuOpen(false)} className="border-b border-[#eeeeef] py-[18px]">Features</a>
              <a href="#faq" onClick={() => setMenuOpen(false)} className="border-b border-[#eeeeef] py-[18px]">FAQ</a>
              <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="border-b border-[#eeeeef] py-[18px]">Dashboard</Link>
              <Link href="/login" onClick={() => setMenuOpen(false)} className="py-[18px]">Log in</Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero - centred, renders immediately, no fade-in delay */}
      <section className="mx-auto max-w-[1160px] px-5 pt-12 text-center md:pt-16">
        <h1 className="mx-auto max-w-[70rem] text-balance text-[2.25rem] font-medium leading-[1.03] tracking-[-2px] text-[#0f0f10] sm:text-6xl lg:text-[4.5rem]">
          Your website&apos;s AI agent, trained on your documents
        </h1>
        <p className="mx-auto mt-4 max-w-[46rem] text-[1.25rem] leading-[1.333] text-[#1b1b20] lg:text-2xl">
          Drop it on any site with one snippet. The AI answers from your documents, with sources.
        </p>
        <div className="mx-auto mt-8 max-w-[34rem]">
          <Link
            href="/signup"
            className="block w-full rounded-[10px] border-2 px-8 py-4 text-center text-[1.125rem] font-medium text-white transition-colors"
            style={{ background: RED, borderColor: RED }}
            onMouseEnter={(e) => { e.currentTarget.style.background = RED_HOVER; e.currentTarget.style.borderColor = RED_HOVER; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = RED; e.currentTarget.style.borderColor = RED; }}
          >
            Start free
          </Link>
        </div>
        <p className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-base text-[#1b1b20]">
          <span className="inline-flex items-center gap-2"><GreenTick /> Free - No credit card required</span>
          <span className="inline-flex items-center gap-2"><GreenTick /> Setup in minutes</span>
        </p>

        {/* Hero visual - wide site mockup with the real bot card overlaid, yellow arcs behind */}
        <div className="relative mx-auto mt-12 max-w-[1352px] md:mt-16">
          <div aria-hidden className="absolute -left-4 top-[6%] hidden h-56 w-56 rounded-full border-[22px] border-[#ffd000] opacity-70 md:block" />
          <div aria-hidden className="absolute -bottom-6 right-[30%] hidden h-40 w-40 rounded-full bg-[#ffd000] opacity-25 md:block" />
          <div className="relative hidden h-[560px] overflow-hidden rounded-[20px] border border-[#e2e2e4] bg-[#f6f6f7] md:block">
            <div className="flex items-center gap-2 border-b border-[#e2e2e4] bg-white px-5 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-[#e2e2e4]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e2e2e4]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e2e2e4]" />
              <span className="ml-3 rounded-md bg-[#f6f6f7] px-3 py-1 font-mono text-[11px] text-[#767680]">your-website.com</span>
            </div>
            <div className="px-10 pt-10 text-left">
              <div className="flex items-center justify-between">
                <div className="h-4 w-28 rounded bg-[#e2e2e4]" />
                <div className="flex items-center gap-6">
                  <div className="h-3 w-14 rounded bg-[#e2e2e4]" />
                  <div className="h-3 w-14 rounded bg-[#e2e2e4]" />
                  <div className="h-3 w-14 rounded bg-[#e2e2e4]" />
                  <div className="h-8 w-24 rounded-[10px] bg-[#ee0007]" />
                </div>
              </div>
              <div className="ml-[420px] mt-14 space-y-4">
                <div className="h-7 w-4/5 rounded bg-[#e2e2e4]" />
                <div className="h-7 w-3/5 rounded bg-[#e2e2e4]" />
                <div className="h-4 w-1/2 rounded bg-[#e2e2e4]" />
                <div className="pt-2">
                  <div className="h-10 w-40 rounded-[10px] bg-[#0f0f10]" />
                </div>
              </div>
              <div className="ml-[420px] mt-12 grid grid-cols-3 gap-4">
                <div className="h-24 rounded-2xl border border-[#e2e2e4] bg-white" />
                <div className="h-24 rounded-2xl border border-[#e2e2e4] bg-white" />
                <div className="h-24 rounded-2xl border border-[#e2e2e4] bg-white" />
              </div>
            </div>
          </div>
          <div className="relative text-left md:absolute md:left-5 md:top-[20%] md:z-10 md:w-[380px]">
            <LiveBotCard />
          </div>
        </div>
      </section>

      {/* 3. Feature strip - dark grey band, 72px, 5 items */}
      <section className="mb-12 mt-12 bg-[#29292f] lg:mb-16 lg:mt-16">
        <div className="mx-auto flex min-h-[72px] max-w-[1352px] flex-wrap items-center justify-center gap-x-10 gap-y-3 px-5 py-3">
          {featureStrip.map((item) => {
            const Icon = item.icon;
            return (
              <span key={item.label} className="inline-flex items-center gap-2 text-sm font-medium text-[#e2e2e4]">
                <Icon size={24} /> {item.label}
              </span>
            );
          })}
        </div>
      </section>

      {/* 4. Product tour tabs - grey pill with white active tab, wide mockup panel */}
      <section className="mx-auto mb-12 max-w-[1352px] px-5 lg:mb-16">
        <h2 className="mx-auto max-w-[40rem] text-center text-[2rem] font-medium leading-[1.11] tracking-[-2px] text-[#0f0f10] lg:text-[3.5rem]">
          What would Ragora do for you?
        </h2>
        <p className="mx-auto mt-4 max-w-[738px] text-center text-[1.25rem] leading-[1.333] text-[#131317] lg:text-2xl">
          Four jobs, one widget. Pick a tab to see how each one works on a real site.
        </p>
        <div className="mt-10 flex justify-center">
          <div
            className="flex rounded-2xl bg-[#f6f6f7] p-2 shadow-[inset_0_4px_14px_rgba(0,0,0,0.03)]"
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
                className={`h-9 w-20 rounded-xl text-base transition-all md:h-11 md:w-[120px] ${
                  tourTab === tab.id ? "bg-white font-medium text-[#29292f] shadow" : "text-[#767680]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-[1312px]">
          <h3 className="text-center text-[1.75rem] font-medium leading-[1.15] tracking-[-0.5px] text-[#0f0f10] lg:text-[2.5rem]">{activeTour.title}</h3>
          <p className="mx-auto mt-3 max-w-[46rem] text-center text-[1.25rem] leading-[1.333] text-[#3b3b43] lg:text-2xl">{activeTour.text}</p>
          <div className="mt-8 rounded-[20px] border border-[#e2e2e4] bg-white p-5 shadow-[0_5px_12px_rgba(0,0,0,0.08)] sm:p-8">
            <TourMockup tab={tourTab} />
          </div>
        </div>
      </section>

      {/* 5. Proof strip - 250+ live users, no fake logos */}
      <section className="mb-12 lg:mb-16">
        <div className="mx-auto max-w-[1352px] px-5 text-center">
          <p className="mx-auto mb-4 max-w-[40rem] text-[1.125rem] leading-[1.556] text-[#1b1b20]">
            Over <span className="font-medium text-[#0f0f10]">250+ live users</span> already answer with Ragora.{" "}
            <Link href="/signup" className="font-medium text-[#0156f9]">Join them</Link>
          </p>
        </div>
      </section>

      {/* 6. Content row - one snippet, any site (text left, embed panel right) */}
      <section className="mx-auto mb-12 max-w-[1160px] px-5 lg:mb-16">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 lg:gap-24">
          <div>
            <h2 className="max-w-[34rem] text-[1.75rem] font-medium leading-[1.15] tracking-[-0.5px] text-[#0f0f10] lg:text-[2.5rem]">
              One snippet. Any site. No code.
            </h2>
            <p className="mb-8 mt-4 text-[1.25rem] leading-[1.333] text-[#3b3b43] lg:text-2xl">
              Paste one script tag before the closing body tag, on any site. No plugin, no rebuild, and no code change when you update the widget in the builder - every embed updates at once.
            </p>
            <Link
              href="/signup"
              className="inline-block w-full rounded-[10px] border-2 border-[#0f0f10] bg-[#0f0f10] px-6 py-3 text-center text-base font-medium text-white md:w-auto"
            >
              Start free
            </Link>
          </div>
          <div className="relative overflow-hidden rounded-[20px] bg-[#0f0f10]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="font-mono text-xs text-[#e2e2e4]">Embed Ragora anywhere</span>
              <button type="button" onClick={copyEmbed} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0f0f10]">
                <Copy size={12} /> {copiedEmbed ? "Copied!" : "Copy"}
              </button>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-[#e2e2e4]"><code>{EMBED_SNIPPET}</code></pre>
          </div>
        </div>
      </section>

      {/* 7. Content row - deliver on-point answers (mockup left, text right) */}
      <section className="mx-auto mb-12 max-w-[1160px] px-5 lg:mb-16">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 lg:gap-24">
          <div className="rounded-[20px] border border-[#e2e2e4] bg-white p-5 shadow-[0_5px_12px_rgba(0,0,0,0.08)] sm:p-6 md:order-1">
            <TourMockup tab="resolve" />
          </div>
          <div className="md:order-2">
            <h2 className="max-w-[34rem] text-[1.75rem] font-medium leading-[1.15] tracking-[-0.5px] text-[#0f0f10] lg:text-[2.5rem]">
              Deliver on-point answers
            </h2>
            <p className="mb-8 mt-4 text-[1.25rem] leading-[1.333] text-[#3b3b43] lg:text-2xl">
              Grounded in your documents, available whenever a visitor asks. Every answer cites its source, and when no document supports an answer, Ragora says so instead of guessing.
            </p>
            <Link
              href="/signup"
              className="inline-block w-full rounded-[10px] border-2 border-[#0f0f10] bg-[#0f0f10] px-6 py-3 text-center text-base font-medium text-white md:w-auto"
            >
              Start free
            </Link>
          </div>
        </div>
      </section>

      {/* 8. Testimonial card - the one real quote, Wembley structure */}
      <section className="mx-auto mb-12 max-w-[1160px] px-5 lg:mb-16">
        <div className="rounded-[40px] border border-[#e2e2e4] bg-[#f6f6f7]">
          <div className="flex flex-col flex-wrap items-center justify-center gap-8 rounded-[40px] border border-[#e2e2e4] bg-white p-5 shadow-[0_5px_10px_rgba(0,0,0,0.03),0_18px_18px_rgba(0,0,0,0.03),0_41px_25px_rgba(0,0,0,0.02)] md:flex-row">
            <div className="grid h-40 w-40 shrink-0 place-items-center overflow-hidden rounded-[30px] bg-[#0f0f10] text-6xl font-medium text-white md:h-64 md:w-64">
              YK
            </div>
            <div className="relative flex-1">
              <p className="mb-2 text-[1.5rem] font-medium leading-[1.2] tracking-[-0.4px] text-[#1b1b20] lg:text-[2rem]">
                Ragora made our help center feel alive in one afternoon. The quality bar feels like a product we would happily pay for.
              </p>
              <p className="text-[1.125rem] leading-[1.556] text-[#29292f]">
                <strong>Yug Khatri</strong>, uses Ragora on his portfolio site
              </p>
              <svg
                aria-hidden="true"
                className="absolute bottom-0 right-6 opacity-10"
                width="56"
                height="48"
                viewBox="0 0 56 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M0 48V28.8C0 20.267 1.867 13.333 5.6 8C9.467 2.667 15.2 0 22.8 0v9.6C19.467 10.133 16.933 11.6 15.2 14c-1.6 2.4-2.4 5.333-2.4 8.8H24v25.2H0zm31.2 0V28.8c0-8.533 1.867-15.467 5.6-20.8C40.667 2.667 46.4 0 54 0v9.6c-3.333.533-5.867 2-7.6 4.4-1.6 2.4-2.4 5.333-2.4 8.8h11.2v25.2H31.2z"
                  fill="#1b1b20"
                />
              </svg>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4 p-6">
            <p className="text-[1.25rem] leading-[1.333] text-[#1b1b20] lg:text-2xl">
              Live on a real portfolio site, answering from real documents
            </p>
            <Link href="/signup" className="inline-flex items-center gap-2 rounded-[10px] border-2 border-transparent px-6 py-3 text-base font-medium text-[#0f0f10] hover:border-[#0f0f10]">
              Start free <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 9. AI agent that answers like your best support rep - 3 tiles */}
      <section id="agent" style={{ scrollMarginTop: 100 }} className="mx-auto mb-12 max-w-[1160px] px-5 lg:mb-16">
        <div className="mb-8 text-center md:mb-10">
          <h2 className="mx-auto max-w-[634px] text-[2rem] font-medium leading-[1.11] tracking-[-2px] text-[#22272d] lg:text-[3.5rem]">
            An AI agent that answers like your best support rep
          </h2>
          <p className="mx-auto mt-3 max-w-[738px] text-[1.25rem] leading-[1.333] text-[#131317] lg:text-2xl">
            It knows your business, follows your instructions, and never guesses.{" "}
            <a href="#how" className="underline">See how it works</a>.
          </p>
        </div>
        <ul className="flex flex-col gap-4 md:flex-row">
          <li className="flex min-h-[202px] flex-1 items-end overflow-hidden rounded-2xl bg-[#f7a482] p-6 md:h-[352px] md:max-w-[352px]">
            <p className="text-[1.75rem] font-medium leading-[1.143] tracking-[-0.5px] text-[#0f0f10]">
              Answers from your documents, with sources cited.
            </p>
          </li>
          <li className="flex min-h-[202px] flex-[2] flex-col justify-between overflow-hidden rounded-2xl border border-[#e2e2e4] bg-[#f6f6f7] p-6 md:h-[352px] md:max-w-[900px]">
            <div className="space-y-3">
              <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-md px-4 py-3 text-sm text-white" style={{ background: RED }}>
                What is the refund policy?
              </div>
              <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-[#e2e2e4] bg-white px-4 py-3">
                <p className="text-sm leading-6 text-[#1b1b20]">Refunds are available within 14 days of purchase, as long as the product is unused and in its original packaging.</p>
                <p className="mt-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full border border-[#d4d4d7] bg-[#f6f6f7] px-2.5 py-1 font-mono text-[11px] text-[#3b3b43]">[S1] refund-policy.pdf</span>
                </p>
              </div>
            </div>
            <p className="pt-4 text-[1.75rem] font-medium leading-[1.143] tracking-[-0.5px] text-[#0f0f10]">
              Every answer cites the document it came from.
            </p>
          </li>
          <li className="flex min-h-[202px] flex-1 items-end overflow-hidden rounded-2xl bg-[#e27042] p-6 md:h-[352px] md:max-w-[352px]">
            <p className="text-[1.75rem] font-medium leading-[1.143] tracking-[-0.5px] text-white">
              Available 24/7, and honest when it does not know.
            </p>
          </li>
        </ul>
      </section>

      {/* 10. Live in three steps - timeline + columns + Proven Win cards */}
      <section id="how" style={{ scrollMarginTop: 100 }} className="mx-auto mb-12 max-w-[1160px] overflow-hidden px-5 lg:mb-16">
        <div className="mb-8 text-center md:mb-10">
          <h2 className="mx-auto max-w-[40rem] text-[2rem] font-medium leading-[1.11] tracking-[-2px] text-[#0f0f10] lg:text-[3.5rem]">
            Live in three steps
          </h2>
          <p className="mx-auto mt-3 max-w-[736px] text-center text-[1.25rem] leading-[1.333] text-[#3b3b43] lg:text-2xl">
            Three steps, no code, no fake demo.
          </p>
        </div>
        <div className="relative mx-auto mb-10 hidden h-24 max-w-[787px] md:block" aria-hidden="true">
          <div className="absolute left-0 right-0 top-1/2 border-t-2 border-dashed border-[#d4d4d7]" />
          <div className="absolute left-[16.6%] top-1/2 -translate-x-1/2 -translate-y-1/2">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none"><path d="M16 0L19 13L32 16L19 19L16 32L13 19L0 16L13 13L16 0Z" fill="#e27042" /></svg>
          </div>
          <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 gap-2">
            <span className="h-4 w-4 rounded-full border-2 border-[#a2aa7d]" />
            <span className="h-4 w-4 rounded-full bg-[#a2aa7d]" />
            <span className="h-4 w-4 rounded-full border-2 border-[#a2aa7d]" />
          </div>
          <div className="absolute left-[83.3%] top-1/2 flex -translate-x-1/2 -translate-y-1/2 gap-2">
            <svg width="20" height="18" viewBox="0 0 20 18" fill="#eca44b"><path d="M10 0L20 18H0L10 0Z" /></svg>
            <svg width="20" height="18" viewBox="0 0 20 18" fill="#eca44b"><path d="M10 0L20 18H0L10 0Z" /></svg>
          </div>
        </div>
        <div className="mt-8 grid gap-8 px-4 md:grid-cols-3">
          {steps.map((step) => (
            <div key={step.number} className="flex min-w-[234px] flex-col">
              <div className="flex flex-col">
                <p className="text-sm font-medium leading-[18px]" style={{ color: step.color }}>{step.number}</p>
                <h3 className="mt-2 text-[1.125rem] font-medium leading-[1.556] text-[#1b1b20]">{step.title}</h3>
                <p className="mt-2 text-[1.125rem] leading-[1.556] text-[#3b3b43]">{step.text}</p>
              </div>
              <div className="mt-6 hidden flex-col rounded-2xl border border-black/10 bg-white/90 p-8 md:flex">
                <span
                  className="self-start rounded-md border px-3 py-1 text-sm uppercase tracking-[1px]"
                  style={{ color: step.color, background: `${step.color}1f`, borderColor: `${step.color}4d` }}
                >
                  Proven Win
                </span>
                <p className="mt-4 text-[1.125rem] leading-[1.556] text-[#3b3b43]">{step.win}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 11. Workflows - grey band, text left, dashboard mockup right */}
      <section className="mb-12 bg-[#f6f6f7] lg:mb-16">
        <div className="mx-auto flex flex-wrap items-center gap-8 px-5 py-24 md:justify-start md:text-left lg:max-w-[1160px]">
          <div className="flex flex-[1_1_300px] flex-wrap justify-center text-center md:justify-start md:text-left">
            <h2 className="w-full max-w-[511px] text-[2rem] font-medium leading-[1.11] tracking-[-2px] text-[#1b1b20] lg:text-[3.5rem]">
              All your chatbot work in one place
            </h2>
            <p className="mb-4 mt-3 w-full max-w-[463px] text-[1.25rem] leading-[1.333] text-[#3b3b43] lg:text-2xl">
              Sources, builder, live sessions and analytics in one dashboard - no tabs, no exports, no guessing what visitors asked.
            </p>
            <Link href="/signup" className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] border-2 border-transparent px-6 py-3 text-base font-medium text-[#0f0f10] hover:border-[#0f0f10] sm:w-auto md:justify-start">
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
        <h2 className="mx-auto mb-4 max-w-[40rem] text-center text-[1.75rem] font-medium leading-[1.15] tracking-[-0.5px] text-[#0f0f10] lg:text-[2.5rem]">
          Start free with Ragora. Setup in minutes.
        </h2>
        <div className="w-full">
          <div className="mx-auto mb-4 max-w-[34rem]">
            <Link
              href="/signup"
              className="block w-full rounded-[10px] border-2 px-8 py-4 text-center text-[1.125rem] font-medium text-white transition-colors"
              style={{ background: RED, borderColor: RED }}
              onMouseEnter={(e) => { e.currentTarget.style.background = RED_HOVER; e.currentTarget.style.borderColor = RED_HOVER; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = RED; e.currentTarget.style.borderColor = RED; }}
            >
              Start free
            </Link>
          </div>
          <p className="mx-auto mt-4 max-w-[46rem] text-center text-[1.125rem] leading-[1.556] text-[#1b1b20]">
            <span className="inline-flex items-center gap-2"><GreenTick /> Free - No credit card required</span>
          </p>
        </div>
      </section>

      {/* 13. FAQ - grey band, two-column white cards, + icons */}
      <section id="faq" style={{ scrollMarginTop: 100 }} className="bg-[#f6f6f7]">
        <div className="mx-auto max-w-[1352px] px-5 pb-12 pt-24 lg:pt-40">
          <h2 className="pb-4 text-[1.4878125rem] font-medium leading-[1.2] tracking-[-0.02em] text-[#1b1b20]" id="faq-heading">
            Frequently Asked Questions
          </h2>
          <FaqList items={faqs} />
        </div>
      </section>

      {/* 14. Footer - grey, link columns, bottom CTA row, copyright */}
      <footer className="bg-[#f6f6f7] pt-12">
        <div className="border-b border-[#e2e2e4]">
          <div className="mx-auto max-w-[1352px] px-5">
            <nav className="mb-8 flex flex-wrap md:mb-6 lg:mb-4" aria-label="Footer">
              <div className="mb-6 min-w-[160px] flex-1 basis-1/2 pr-4 sm:basis-1/3">
                <p className="mb-4 text-sm font-bold text-[#1b1b20]">Product</p>
                <ul className="m-0 list-none p-0">
                  <li className="mb-4 lg:mb-2"><Link href="/dashboard" className="text-sm text-[#767581] hover:text-[#0f0f10]">Dashboard</Link></li>
                  <li className="mb-4 lg:mb-2"><a href="#agent" className="text-sm text-[#767581] hover:text-[#0f0f10]">Features</a></li>
                  <li className="mb-4 lg:mb-2"><a href="#how" className="text-sm text-[#767581] hover:text-[#0f0f10]">How it works</a></li>
                  <li className="mb-4 lg:mb-2"><Link href="/signup" className="text-sm text-[#767581] hover:text-[#0f0f10]">Start free</Link></li>
                </ul>
              </div>
              <div className="mb-6 min-w-[160px] flex-1 basis-1/2 pr-4 sm:basis-1/3">
                <p className="mb-4 text-sm font-bold text-[#1b1b20]">Company</p>
                <ul className="m-0 list-none p-0">
                  <li className="mb-4 lg:mb-2"><a href="#faq" className="text-sm text-[#767581] hover:text-[#0f0f10]">FAQ</a></li>
                  <li className="mb-4 lg:mb-2"><a href={`mailto:${developer.email}`} className="text-sm text-[#767581] hover:text-[#0f0f10]">Contact</a></li>
                  <li className="mb-4 lg:mb-2"><a href="https://github.com/Henilll" target="_blank" rel="noreferrer" className="text-sm text-[#767581] hover:text-[#0f0f10]">GitHub</a></li>
                </ul>
              </div>
              <div className="mb-6 min-w-[160px] flex-1 basis-1/2 pr-4 sm:basis-1/3">
                <p className="mb-4 text-sm font-bold text-[#1b1b20]">Legal</p>
                <ul className="m-0 list-none p-0">
                  <li className="mb-4 lg:mb-2"><span className="text-sm text-[#767581]">Free - no card required</span></li>
                  <li className="mb-4 lg:mb-2"><span className="text-sm text-[#767581]">No trial, no paywall</span></li>
                  <li className="mb-4 lg:mb-2"><span className="text-sm text-[#767581]">Your documents stay yours</span></li>
                </ul>
              </div>
            </nav>
            <div className="mb-6 flex flex-col items-center justify-between md:mb-12 lg:mb-8 lg:flex-row">
              <div className="mb-4 hidden flex-col items-center md:flex md:flex-row lg:mb-1">
                <p className="mb-3 text-base font-bold text-[#1b1b20] md:mb-1 md:mr-4">Start free</p>
                <Link
                  href="/signup"
                  className="min-w-[6rem] rounded-[10px] border-2 px-4 py-2 text-center text-base font-medium text-white transition-colors"
                  style={{ background: RED, borderColor: RED }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = RED_HOVER; e.currentTarget.style.borderColor = RED_HOVER; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = RED; e.currentTarget.style.borderColor = RED; }}
                >
                  Start free
                </Link>
              </div>
              <div className="mb-6 flex flex-col items-center justify-center md:hidden">
                <p className="mb-3 text-base font-bold text-[#1b1b20]">Start free</p>
                <Link
                  href="/signup"
                  className="w-full max-w-[16rem] rounded-[10px] border-2 px-4 py-2 text-center text-base font-medium text-white"
                  style={{ background: RED, borderColor: RED }}
                >
                  Start free
                </Link>
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-[1352px] px-5 pb-32 text-[#767581]">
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
