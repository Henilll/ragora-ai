"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  Clock,
  Copy,
  FileSearch,
  History,
  Menu,
  MessageSquareText,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  X,
} from "lucide-react";
import { useState } from "react";
import { RagoraLogo } from "@/components/RagoraLogo";
import { NumberTicker } from "@/components/ui/number-ticker";
import { FaqAccordion } from "@/components/ui/faq-accordion";

const RED = "#E63E30";
const RED_HOVER = "#C93327";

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

function LiveBotCard() {
  return (
    <div className="rounded-2xl border border-[#E1E7F0] bg-white p-0 text-[#0B1B3A] shadow-[0_24px_70px_rgba(11,27,58,0.12)]">
      <div className="flex items-center justify-between border-b border-[#E7ECF4] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-[10px] bg-[#0B1B3A] text-base font-bold text-white">R</div>
          <div>
            <p className="text-sm font-semibold">Ask Ragora</p>
            <p className="text-xs text-[#5B6472]">Answers from Ragora&apos;s own documents</p>
          </div>
        </div>
        <span className="rounded-full px-3 py-1 text-xs font-semibold" style={{ background: "rgba(230,62,48,0.10)", color: RED }}>Live bot</span>
      </div>
      <div className="space-y-4 px-5 py-5">
        <div className="rounded-xl bg-[#F5F8FE] p-4 text-sm leading-6">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#7A8494]">Ragora</p>
          <p>Hi. Ask me about Ragora, how it works, pricing, or embedding it on your site.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {["What files can I upload?", "How do I embed it?", "Is it secure?", "How much does it cost?"].map((chip) => (
            <span key={chip} className="rounded-full border border-[#D5DDEF] bg-white px-3 py-1.5 text-xs font-medium">{chip}</span>
          ))}
        </div>
        <button type="button" onClick={openHomepageBot} className="h-11 w-full rounded-full px-4 text-sm font-semibold text-white" style={{ background: RED }}>
          Start chatting
        </button>
        <p className="text-xs leading-5 text-[#7A8494]">
          Live bot, answers from Ragora&apos;s own documents with sources cited. It says so when it does not know.
        </p>
      </div>
    </div>
  );
}

const featureStrip = [
  "Grounded answers with sources",
  "Instant setup, one snippet",
  "Answers from your documents",
  "Feedback and regenerate",
  "Live visitor sessions",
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
          <div key={doc.name} className="flex items-center justify-between gap-3 rounded-xl border border-[#E1E7F0] bg-white px-4 py-3">
            <span className="flex min-w-0 items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#F5F8FE] text-[#0B1B3A]"><FileSearch size={16} /></span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-[#0A0A0A]">{doc.name}</span>
                <span className="block text-xs text-[#7A8494]">{doc.meta}</span>
              </span>
            </span>
            <span className="shrink-0 rounded-full bg-[#E5F4EA] px-2.5 py-1 text-[11px] font-semibold text-[#1E7A3C]">Ready</span>
          </div>
        ))}
        <p className="pt-1 text-center text-xs text-[#7A8494]">3 sources ready - 63 chunks indexed</p>
      </div>
    );
  }
  if (tab === "tune") {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[#E1E7F0] bg-white p-4">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#7A8494]">Accent colour</p>
          <div className="flex items-center gap-3">
            {["#E63E30", "#0156F9", "#2E7D5B", "#0F766E", "#D97706", "#0B1B3A"].map((color) => (
              <span key={color} className="h-9 w-9 rounded-full border-2 border-white shadow" style={{ background: color, outline: color === "#E63E30" ? `2px solid ${color}` : "none", outlineOffset: 2 }} />
            ))}
            <span className="ml-1 font-mono text-xs text-[#5B6472]">#E63E30</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border-2 border-[#0A0A0A] bg-white p-4">
            <p className="text-sm font-semibold text-[#0A0A0A]">Light</p>
            <p className="mt-1 text-xs text-[#7A8494]">White panel, dark text</p>
          </div>
          <div className="rounded-xl border border-[#E1E7F0] bg-[#0B1B3A] p-4">
            <p className="text-sm font-semibold text-white">Dark</p>
            <p className="mt-1 text-xs text-[#B9C6E4]">Navy panel, light text</p>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-[#E1E7F0] bg-white px-4 py-3">
          <span className="text-sm font-semibold text-[#0A0A0A]">Launcher</span>
          <span className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full text-white" style={{ background: RED }}><MessageSquareText size={15} /></span>
            <span className="rounded-full border border-[#E1E7F0] px-3 py-2 text-xs font-semibold text-[#0A0A0A]">Ask Ragora</span>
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
        <div className="max-w-[92%] rounded-2xl rounded-bl-md border border-[#E1E7F0] bg-white px-4 py-3">
          <p className="text-sm leading-6 text-[#0A0A0A]">Refunds are available within 14 days of purchase, as long as the product is unused and in its original packaging.</p>
          <p className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-full border border-[#D5DDEF] bg-[#F5F8FE] px-2.5 py-1 font-mono text-[11px] text-[#39424F]">[S1] refund-policy.pdf</span>
            <span className="rounded-full border border-[#D5DDEF] bg-[#F5F8FE] px-2.5 py-1 font-mono text-[11px] text-[#39424F]">[S2] terms.md</span>
          </p>
        </div>
        <p className="pt-1 text-center text-xs text-[#7A8494]">Every answer cites the document it came from</p>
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
          <div key={stat.label} className="rounded-xl border border-[#E1E7F0] bg-white p-4 text-center">
            <p className="text-2xl font-bold text-[#0A0A0A]">{stat.value}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-[#7A8494]">{stat.label}</p>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-[#E1E7F0] bg-white p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#7A8494]">Questions this week</p>
        <div className="flex h-24 items-end gap-2">
          {[42, 68, 55, 80, 64, 92, 74].map((h, i) => (
            <div key={i} className="flex-1 rounded-t-md" style={{ height: `${h}%`, background: i === 5 ? RED : "#D5DDEF" }} />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-[#7A8494]"><span>Mon</span><span>Sun</span></div>
      </div>
    </div>
  );
}

const deliverCards = [
  {
    icon: FileSearch,
    title: "Grounded answers with sources",
    text: "Every answer comes from your uploaded documents, with [S1] citations, so visitors can check where it came from instead of taking the bot's word for it.",
  },
  {
    icon: Clock,
    title: "Answers 24/7, no queue",
    text: "Visitors get an answer at 2 in the morning as fast as at 2 in the afternoon. No waiting for a human, no ticket queue, no office hours.",
  },
  {
    icon: ShieldCheck,
    title: "Knows when it does not know",
    text: "If no uploaded document supports an answer, Ragora says it cannot confirm instead of guessing - and logs the question so you can add the missing document.",
  },
];

const supportCards = [
  {
    icon: FileSearch,
    title: "Learns your business",
    text: "Upload PDF, TXT, Markdown or DOCX files. Ragora answers only from them, and cites each answer with [S1] sources.",
  },
  {
    icon: SlidersHorizontal,
    title: "Custom instructions",
    text: "Set the role, tone, goal and fallback message in the builder. The agent follows your instructions, not a generic script.",
  },
  {
    icon: BarChart3,
    title: "Stays under your eye",
    text: "Live sessions and analytics show every conversation, top questions, unanswered topics and feedback votes, so you know what to fix next.",
  },
  {
    icon: RotateCcw,
    title: "Feedback and regenerate",
    text: "Visitors mark answers Helpful or Not helpful and ask for a regenerated answer. Owners see the votes next to unanswered questions.",
  },
  {
    icon: MessageSquareText,
    title: "Remembers your visitors",
    text: "The last few visitor messages are part of the prompt, so 'tell me more' and 'what about the second one' stay on topic.",
  },
  {
    icon: History,
    title: "Recognises returning visitors",
    text: "A returning visitor picks up where they left off - the widget restores their conversation from the last visit.",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your bot",
    text: "Sign up, name your assistant, and set its role, tone and fallback message in the builder.",
  },
  {
    number: "02",
    title: "Upload your documents",
    text: "Drop in PDF, TXT, Markdown, or DOCX files. Ragora chunks and embeds them, and shows processing, then ready, then failed, never a silent stuck state.",
  },
  {
    number: "03",
    title: "Paste one snippet and go live",
    text: "Copy the embed code from the builder and paste it on your site. Visitors get cited answers, and you see unanswered questions and feedback in analytics.",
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
    <main className="min-h-screen bg-white text-[#0B1B3A]">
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

      {/* 1. Header */}
      <nav className="sticky top-0 z-50 border-b border-[#E1E7F0] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Ragora home"><RagoraLogo /></Link>
          <div className="hidden items-center gap-7 text-sm text-[#5B6472] md:flex">
            <a href="#how" className="hover:text-[#0A0A0A]">How it works</a>
            <a href="#agent" className="hover:text-[#0A0A0A]">Features</a>
            <a href="#faq" className="hover:text-[#0A0A0A]">FAQ</a>
            <Link href="/dashboard" className="hover:text-[#0A0A0A]">Dashboard</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden rounded-full border border-[#0A0A0A] px-4 py-2 text-sm font-semibold text-[#0A0A0A] hover:bg-[#F5F8FE] sm:block">Log in</Link>
            <Link href="/signup" className="rounded-full px-5 py-2 text-sm font-semibold text-white" style={{ background: RED }}>Start free</Link>
            <button type="button" aria-label="Open menu" onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg border border-[#E1E7F0] p-2 md:hidden">
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="border-t border-[#E7ECF4] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm">
              <a href="#how" onClick={() => setMenuOpen(false)}>How it works</a>
              <a href="#agent" onClick={() => setMenuOpen(false)}>Features</a>
              <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
              <Link href="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</Link>
              <Link href="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
            </div>
          </div>
        )}
      </nav>

      {/* 2. Hero - renders immediately, no fade-in delay */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <h1 className="text-5xl font-bold leading-[1.05] tracking-tight text-[#0A0A0A] sm:text-[64px] lg:text-7xl">
              Your website&apos;s AI agent, trained on your documents
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#5B6472]">
              Drop it on any site with one snippet. The AI answers from your documents, with sources.
            </p>
            <div className="mt-8">
              <Link href="/signup" className="inline-flex items-center gap-2 rounded-full px-8 py-3.5 font-semibold text-white" style={{ background: RED }}>
                Start free <ArrowRight size={18} />
              </Link>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-[#0A0A0A]">
              <span className="inline-flex items-center gap-1.5"><Check size={16} className="text-[#1E7A3C]" /> Free - No credit card required</span>
              <span className="inline-flex items-center gap-1.5"><Check size={16} className="text-[#1E7A3C]" /> Setup in minutes</span>
            </p>
          </div>
          <div className="relative">
            <div aria-hidden className="absolute -right-6 -top-10 hidden h-56 w-56 rounded-full border-[22px] border-[#FFD02F] opacity-70 sm:block" />
            <div aria-hidden className="absolute -bottom-8 -left-8 hidden h-40 w-40 rounded-full bg-[#FFD02F] opacity-25 sm:block" />
            <div className="relative">
              <LiveBotCard />
            </div>
          </div>
        </div>
      </section>

      {/* 3. Feature strip */}
      <section className="bg-black px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-3">
          {featureStrip.map((item) => (
            <span key={item} className="inline-flex items-center gap-2 text-sm font-semibold text-white">
              <Check size={15} className="text-white" /> {item}
            </span>
          ))}
        </div>
      </section>

      {/* 4. Product tour tabs */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="text-center text-4xl font-bold tracking-tight text-[#0A0A0A] sm:text-5xl">What would Ragora do for you?</h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-lg leading-8 text-[#5B6472]">
          Four jobs, one widget. Pick a tab to see how each one works on a real site.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Product tour">
          {tourTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tourTab === tab.id}
              onClick={() => setTourTab(tab.id)}
              className="rounded-full px-5 py-2.5 text-sm font-semibold"
              style={tourTab === tab.id ? { background: "#0A0A0A", color: "#fff" } : { background: "#F5F8FE", color: "#39424F" }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="mx-auto mt-10 max-w-4xl">
          <h3 className="text-center text-2xl font-bold tracking-tight text-[#0A0A0A]">{activeTour.title}</h3>
          <p className="mx-auto mt-3 max-w-2xl text-center leading-7 text-[#5B6472]">{activeTour.text}</p>
          <div className="mt-8 rounded-2xl border border-[#E1E7F0] bg-[#F8FAFF] p-5 sm:p-6">
            <TourMockup tab={tourTab} />
          </div>
        </div>
      </section>

      {/* 5. Proof strip */}
      <section className="border-y border-[#E7ECF4] bg-white px-4 py-20 text-center sm:px-6">
        <p className="text-6xl font-bold tracking-tight text-[#0A0A0A] sm:text-7xl"><NumberTicker value={250} suffix="+" /> live users</p>
        <p className="mx-auto mt-4 max-w-xl text-lg leading-8 text-[#5B6472]">One honest widget, in production on real sites.</p>
      </section>

      {/* 6. Works on every website */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="text-center text-4xl font-bold tracking-tight text-[#0A0A0A] sm:text-5xl">One snippet. Any site. No code.</h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-lg leading-8 text-[#5B6472]">
          Paste one script tag before the closing body tag, on any site. No plugin, no rebuild, and no code change when you update the widget in the builder - every embed updates at once.
        </p>
        <div className="relative mx-auto mt-10 max-w-3xl overflow-hidden rounded-xl bg-[#0B1B3A]">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <span className="font-mono text-xs text-[#B9C6E4]">Embed Ragora anywhere</span>
            <button type="button" onClick={copyEmbed} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0A0A0A]">
              <Copy size={12} /> {copiedEmbed ? "Copied!" : "Copy"}
            </button>
          </div>
          <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-[#D7E3FF]"><code>{EMBED_SNIPPET}</code></pre>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { title: "One script tag", text: "Copy the embed code from the builder. That is the whole install." },
            { title: "Any site", text: "A plain HTML page, a store, a docs site, a portfolio - if it loads a script tag, it loads Ragora." },
            { title: "No rebuild", text: "Change the title, colours or questions in the builder and every live embed follows, with no deploy." },
          ].map((item) => (
            <article key={item.title} className="rounded-2xl border border-[#E1E7F0] bg-white p-6">
              <p className="flex items-start gap-2 text-base font-semibold text-[#0A0A0A]"><Check size={18} className="mt-0.5 shrink-0" style={{ color: RED }} /> {item.title}</p>
              <p className="mt-3 text-sm leading-6 text-[#5B6472]">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 7. Deliver on-point answers */}
      <section className="border-y border-[#E7ECF4] bg-[#F8FAFF] px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center text-4xl font-bold tracking-tight text-[#0A0A0A] sm:text-5xl">Deliver on-point answers</h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-lg leading-8 text-[#5B6472]">
            Grounded in your documents, available whenever a visitor asks.
          </p>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {deliverCards.map((card) => {
              const Icon = card.icon;
              return (
                <article key={card.title} className="rounded-2xl border border-[#E1E7F0] bg-white p-6">
                  <div className="mb-5 grid h-11 w-11 place-items-center rounded-lg bg-[#F5F8FE] text-[#0A0A0A]">
                    <Icon size={20} />
                  </div>
                  <h3 className="text-lg font-semibold text-[#0A0A0A]">{card.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#5B6472]">{card.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. AI agent that answers like your best support rep */}
      <section id="agent" style={{ scrollMarginTop: 84 }} className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="text-center text-4xl font-bold tracking-tight text-[#0A0A0A] sm:text-5xl">An AI agent that answers like your best support rep</h2>
        <p className="mx-auto mt-4 max-w-2xl text-center text-lg leading-8 text-[#5B6472]">
          It knows your business, follows your instructions, and never guesses.
        </p>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {supportCards.map((card) => {
            const Icon = card.icon;
            return (
              <article key={card.title} className="rounded-2xl border border-[#E1E7F0] bg-white p-6">
                <div className="mb-5 grid h-11 w-11 place-items-center rounded-lg bg-[#F5F8FE] text-[#0A0A0A]">
                  <Icon size={20} />
                </div>
                <h3 className="text-lg font-semibold text-[#0A0A0A]">{card.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#5B6472]">{card.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 9. Live in three steps */}
      <section id="how" style={{ scrollMarginTop: 84 }} className="border-y border-[#E7ECF4] bg-[#F8FAFF] px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-center text-4xl font-bold tracking-tight text-[#0A0A0A] sm:text-5xl">Live in three steps</h2>
          <p className="mx-auto mt-4 max-w-2xl text-center text-lg leading-8 text-[#5B6472]">
            Three steps, no code, no fake demo.
          </p>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {steps.map((step) => (
              <article key={step.number} className="rounded-2xl border border-[#E1E7F0] bg-white p-6">
                <p className="text-sm font-bold" style={{ color: RED }}>{step.number}</p>
                <h3 className="mt-4 text-lg font-semibold text-[#0A0A0A]">{step.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#5B6472]">{step.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Testimonial - the one real quote, alone */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="text-center text-4xl font-bold tracking-tight text-[#0A0A0A] sm:text-5xl">What one user says</h2>
        <article className="mx-auto mt-12 max-w-2xl rounded-2xl border border-[#E1E7F0] bg-white p-8 text-center shadow-[0_12px_32px_rgba(11,27,58,0.06)]">
          <p className="flex justify-center gap-1 text-[#0A0A0A]" aria-label="5 out of 5 stars">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} size={18} fill="currentColor" strokeWidth={0} />
            ))}
          </p>
          <p className="mt-5 text-xl font-semibold leading-8 text-[#0A0A0A]">&ldquo;Ragora made our help center feel alive in one afternoon. The quality bar feels like a product we would happily pay for.&rdquo;</p>
          <p className="mt-6 text-sm font-semibold text-[#0A0A0A]">Yug Khatri</p>
          <p className="mt-1 text-sm text-[#7A8494]">Uses Ragora on his portfolio site</p>
        </article>
      </section>

      {/* 11. Final CTA */}
      <section className="px-4 pb-24 sm:px-6">
        <div className="mx-auto max-w-7xl rounded-3xl bg-black px-6 py-16 text-center sm:px-14">
          <h2 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">Start free with Ragora. Setup in minutes.</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white/70">Upload, build, embed. If Ragora does not know, it will say so, and you will see exactly what to add next.</p>
          <Link href="/signup" className="mt-8 inline-flex items-center gap-2 rounded-full px-8 py-3.5 font-semibold text-white" style={{ background: RED }}>
            Start free <ArrowRight size={18} />
          </Link>
          <p className="mt-4 text-sm text-white/60">Free - No credit card required</p>
        </div>
      </section>

      {/* 12. FAQ */}
      <section id="faq" style={{ scrollMarginTop: 84 }} className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-4xl font-bold tracking-tight text-[#0A0A0A] sm:text-5xl">Questions, answered honestly.</h2>
          <p className="mx-auto mt-4 max-w-2xl leading-7 text-[#5B6472]">
            A chat widget is the small chat window that sits on a website, usually at the bottom corner, so visitors can ask questions without leaving the page. Ragora&apos;s widget is powered by an AI agent that answers from your own uploaded documents, cites its sources, and says so when it does not know.
          </p>
        </div>
        <div className="mx-auto mt-10 max-w-3xl">
          <FaqAccordion items={faqs} />
        </div>
        <div className="mt-12 text-center">
          <p className="text-lg font-semibold text-[#0A0A0A]">Still have questions?</p>
          <Link href="/signup" className="mt-4 inline-flex items-center gap-2 rounded-full px-8 py-3.5 font-semibold text-white" style={{ background: RED }}>
            Start free <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* 13. Footer */}
      <footer className="border-t border-[#E7ECF4] px-4 py-14 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <RagoraLogo />
            <p className="mt-5 max-w-md text-sm leading-7 text-[#5B6472]">
              Ragora turns documents into a website chatbot with cited answers, widget memory, feedback, and analytics for support, sales, and operations teams.
            </p>
            <p className="mt-8 text-sm text-[#7A8494]">Built by {developer.name}, AI Engineer.</p>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <div>
              <p className="mb-4 text-sm font-semibold text-[#0A0A0A]">Product</p>
              <div className="space-y-3 text-sm text-[#7A8494]">
                <Link href="/dashboard" className="block hover:text-[#0A0A0A]">Dashboard</Link>
                <a href="#agent" className="block hover:text-[#0A0A0A]">Features</a>
                <a href="#how" className="block hover:text-[#0A0A0A]">How it works</a>
                <Link href="/signup" className="block hover:text-[#0A0A0A]">Start free</Link>
              </div>
            </div>
            <div>
              <p className="mb-4 text-sm font-semibold text-[#0A0A0A]">Company</p>
              <div className="space-y-3 text-sm text-[#7A8494]">
                <a href="#faq" className="block hover:text-[#0A0A0A]">FAQ</a>
                <a href={`mailto:${developer.email}`} className="block hover:text-[#0A0A0A]">Contact</a>
                <a href="https://github.com/Henilll" target="_blank" rel="noreferrer" className="block hover:text-[#0A0A0A]">GitHub</a>
              </div>
            </div>
            <div>
              <p className="mb-4 text-sm font-semibold text-[#0A0A0A]">Legal</p>
              <div className="space-y-3 text-sm text-[#7A8494]">
                <p>Free - no card required</p>
                <p>No trial, no paywall</p>
                <p>Your documents stay yours</p>
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-12 max-w-7xl border-t border-[#E7ECF4] pt-6 text-sm text-[#7A8494]">
          <p>© 2026 Ragora. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
