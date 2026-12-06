"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Check,
  Eye,
  FileSearch,
  Globe2,
  History,
  Linkedin,
  LockKeyhole,
  Mail,
  Menu,
  MessageSquareText,
  MessagesSquare,
  Palette,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Upload,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { RagoraLogo, RagoraMark } from "@/components/RagoraLogo";
import { NumberTicker } from "@/components/ui/number-ticker";
import { BentoCard } from "@/components/ui/bento-grid";
import { FaqAccordion } from "@/components/ui/faq-accordion";

const developer = {
  name: "Henil Bhavsar",
  linkedin: "https://www.linkedin.com/in/henil-bhavsar-18b45b311/",
  email: "henilbhavsar164@gmail.com",
};

function LogoMark() {
  return <RagoraLogo />;
}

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
          <RagoraMark size={40} variant="navy" />
          <div>
            <p className="text-sm font-semibold">Ask Ragora</p>
            <p className="text-xs text-[#5B6472]">Answers from Ragora&apos;s own documents</p>
          </div>
        </div>
        <span className="rounded-full bg-[#0156F9]/10 px-3 py-1 text-xs font-semibold text-[#0156F9]">Live bot</span>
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
        <button type="button" onClick={openHomepageBot} className="h-11 w-full rounded-lg bg-[#0156F9] px-4 text-sm font-semibold text-white hover:bg-[#0143C4]">
          Start chatting
        </button>
        <p className="text-xs leading-5 text-[#7A8494]">
          Live bot, answers from Ragora&apos;s own documents with sources cited. It says so when it does not know.
        </p>
      </div>
    </div>
  );
}

const valueProps = [
  {
    icon: Zap,
    title: "Answers on the spot",
    text: "Visitors ask in plain words and get an instant answer from your documents, with the source cited - no waiting for a human, no ticket queue.",
  },
  {
    icon: Users,
    title: "Turns chats into leads",
    text: "When a conversation turns to price, a demo or working together, the widget offers a lead card and sends the visitor's name, email and message to you in Widget History.",
  },
  {
    icon: ShieldCheck,
    title: "Knows when it does not know",
    text: "If no uploaded document supports an answer, Ragora says it cannot confirm instead of guessing - and logs the question so you can add the missing document.",
  },
];

const agentMain = [
  {
    icon: FileSearch,
    title: "Learns your business",
    text: "Upload PDF, TXT, Markdown or DOCX files. Ragora answers only from them, and cites each answer with [S1] sources, so visitors can check where it came from.",
  },
  {
    icon: SlidersHorizontal,
    title: "Custom instructions",
    text: "Set the role, tone, goal and fallback message in the builder. The agent follows your instructions, not a generic script.",
  },
  {
    icon: BarChart3,
    title: "Stays under your eye",
    text: "Live sessions and analytics in the dashboard show every conversation, top questions, unanswered topics and feedback votes, so you know what to fix next.",
  },
  {
    icon: RotateCcw,
    title: "Feedback and regenerate",
    text: "Visitors mark answers Helpful or Not helpful and ask for a regenerated answer. Owners see the votes next to unanswered questions.",
  },
];

const agentSmall = [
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
  {
    icon: ShieldCheck,
    title: "Abuse controls, not just auth",
    text: "Per-visitor and per-widget rate limits, optional domain allowlist, message size caps, and a disable switch that actually hides the widget.",
  },
];

const yoursItems = [
  {
    icon: Palette,
    title: "Match your brand",
    text: "Light or dark theme, your accent colour, logo and avatar, set in the builder. Every embed updates at once, with no code change on your site.",
  },
  {
    icon: MessagesSquare,
    title: "Open with a welcome",
    text: "Write the welcome message visitors see first, and add up to 4 suggested questions as chips - the first thing visitors tap.",
  },
  {
    icon: Smartphone,
    title: "Right place, every screen",
    text: "Pick the launcher style, side and position, and size. On a phone the panel becomes a bottom sheet instead of covering the page.",
  },
];

const visitItems = [
  {
    icon: Users,
    title: "Returning visitors recognised",
    text: "The widget knows a visitor who has chatted before, and their conversation is there waiting for them.",
  },
  {
    icon: History,
    title: "The widget remembers the conversation",
    text: "Reload the page and your conversation comes back. Nothing a visitor said is lost between visits.",
  },
  {
    icon: Eye,
    title: "Live sessions in the dashboard",
    text: "Every visitor conversation lands in Live sessions, with sources, timestamps and export to CSV or JSON.",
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
      <nav className="sticky top-0 z-50 border-b border-[#E1E7F0] bg-white/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Ragora home"><LogoMark /></Link>
          <div className="hidden items-center gap-7 text-sm text-[#5B6472] md:flex">
            <a href="#how" className="hover:text-[#0A0A0A]">How it works</a>
            <a href="#agent" className="hover:text-[#0A0A0A]">Features</a>
            <a href="#faq" className="hover:text-[#0A0A0A]">FAQ</a>
            <Link href="/dashboard" className="hover:text-[#0A0A0A]">Dashboard</Link>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden rounded-lg px-4 py-2 text-sm font-semibold text-[#5B6472] hover:text-[#0A0A0A] sm:block">Log in</Link>
            <Link href="/signup" className="rounded-lg bg-[#0156F9] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0143C4]">Start free</Link>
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

      {/* 1. Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
        <div className="grid items-start gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D5DDEF] bg-[#F5F8FE] px-3 py-1 text-xs font-semibold text-[#0156F9]">
              <span className="h-2 w-2 rounded-full bg-[#0156F9]" /> Website chat widget, built for real sites
            </p>
            <h1 className="text-5xl font-semibold leading-[1.05] tracking-tight text-[#0A0A0A] sm:text-6xl">
              A chat widget with an <span className="text-[#0156F9]">AI agent</span> inside.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-[#5B6472]">
              Drop it on any site with one snippet. The AI answers from your documents, with sources.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#0156F9] px-6 font-semibold text-white hover:bg-[#0143C4]">
                Start free <ArrowRight size={18} />
              </Link>
              <a href="#how" className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-[#C9D4E8] px-6 font-semibold text-[#0B1B3A] hover:bg-[#F5F8FE]">
                See how it works
              </a>
            </div>
            <p className="mt-6 text-sm font-semibold text-[#0A0A0A]">Free - No credit card required</p>
            <p className="mt-6 text-sm text-[#7A8494]">
              For support, sales, operations, and founder-led teams that need fast, accurate answers from private knowledge.
            </p>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <LiveBotCard />
            <p className="mt-4 text-center text-xs text-[#7A8494]">Live bot - click Start chatting or the chat button at the bottom right. It answers from Ragora&apos;s own documents.</p>
          </motion.div>
        </div>
      </section>

      {/* 2. Three value props */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          {valueProps.map((prop) => {
            const Icon = prop.icon;
            return (
              <article key={prop.title} className="rounded-[14px] border border-[#E1E7F0] bg-white p-6">
                <div className="mb-5 grid h-11 w-11 place-items-center rounded-lg bg-[#0156F9]/10 text-[#0156F9]">
                  <Icon size={20} />
                </div>
                <h3 className="text-lg font-semibold text-[#0A0A0A]">{prop.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#5B6472]">{prop.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. The agent behind the widget */}
      <section id="agent" style={{ scrollMarginTop: 84 }} className="border-y border-[#E7ECF4] bg-[#F8FAFF] px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#7A8494]">The agent behind the widget</p>
          <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-[#0A0A0A] sm:text-5xl">More than a chat box. An agent that knows your business.</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {agentMain.map((feature) => {
              const Icon = feature.icon;
              return <BentoCard key={feature.title} icon={<Icon size={20} />} title={feature.title} text={feature.text} />;
            })}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {agentSmall.map((feature) => {
              const Icon = feature.icon;
              return <BentoCard key={feature.title} icon={<Icon size={20} />} title={feature.title} text={feature.text} />;
            })}
          </div>
        </div>
      </section>

      {/* 4. Make the widget yours */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#7A8494]">Make the widget yours</p>
        <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-[#0A0A0A] sm:text-5xl">Your brand, your welcome, your place on the page.</h2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {yoursItems.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="rounded-[14px] border border-[#E1E7F0] bg-white p-6">
                <div className="mb-5 grid h-11 w-11 place-items-center rounded-lg bg-[#0156F9]/10 text-[#0156F9]">
                  <Icon size={20} />
                </div>
                <h3 className="text-lg font-semibold text-[#0A0A0A]">{item.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#5B6472]">{item.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. Every visit, taken personally */}
      <section className="border-y border-[#E7ECF4] bg-[#F8FAFF] px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#7A8494]">Every visit, taken personally</p>
          <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-[#0A0A0A] sm:text-5xl">Visitors are not strangers. The widget remembers them.</h2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {visitItems.map((item) => {
              const Icon = item.icon;
              return (
                <article key={item.title} className="rounded-[14px] border border-[#E1E7F0] bg-white p-6">
                  <div className="mb-5 grid h-11 w-11 place-items-center rounded-lg bg-[#0156F9]/10 text-[#0156F9]">
                    <Icon size={20} />
                  </div>
                  <h3 className="text-lg font-semibold text-[#0A0A0A]">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#5B6472]">{item.text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Live in three steps */}
      <section id="how" style={{ scrollMarginTop: 84 }} className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#7A8494]">Live in three steps</p>
        <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-[#0A0A0A] sm:text-5xl">Three steps, no code, no fake demo.</h2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {steps.map((step) => (
            <article key={step.number} className="rounded-[14px] border border-[#E1E7F0] bg-white p-6">
              <p className="text-sm font-semibold text-[#0156F9]">{step.number}</p>
              <h3 className="mt-4 text-lg font-semibold text-[#0A0A0A]">{step.title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#5B6472]">{step.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 7. Proof strip */}
      <section className="border-y border-[#E7ECF4] bg-[#F8FAFF] px-4 py-20 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#7A8494]">Used in production</p>
            <p className="text-4xl font-semibold tracking-tight text-[#0A0A0A]"><NumberTicker value={250} suffix="+" /> live users, one honest widget.</p>
          </div>
          <article className="rounded-[14px] border border-[#E1E7F0] bg-white p-6">
            <p className="text-base leading-7 text-[#0B1B3A]">&ldquo;Ragora made our help center feel alive in one afternoon. The quality bar feels like a product we would happily pay for.&rdquo;</p>
            <a href="https://www.linkedin.com/in/yug04/" target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 font-semibold text-[#0B1B3A] hover:text-[#0156F9]">
              <Linkedin size={16} /> Yug Khatri
            </a>
            <p className="text-sm text-[#7A8494]">Uses Ragora on his portfolio site</p>
          </article>
        </div>
      </section>

      {/* 8. Works on every website */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#7A8494]">Works on every website</p>
        <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-[#0A0A0A] sm:text-5xl">One snippet. Any site. No code.</h2>
        <p className="mt-4 max-w-xl leading-7 text-[#5B6472]">
          Paste one script tag before the closing body tag, on any site. No plugin, no rebuild, and no code change when you update the widget in the builder - every embed updates at once.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            { title: "One script tag", text: "Copy the embed code from the builder. That is the whole install." },
            { title: "Any site", text: "A plain HTML page, a store, a docs site, a portfolio - if it loads a script tag, it loads Ragora." },
            { title: "No rebuild", text: "Change the title, colours or questions in the builder and every live embed follows, with no deploy." },
          ].map((item) => (
            <article key={item.title} className="rounded-[14px] border border-[#E1E7F0] bg-white p-6">
              <p className="flex items-start gap-2 text-sm font-semibold text-[#0A0A0A]"><Check size={18} className="mt-0.5 shrink-0 text-[#0156F9]" /> {item.title}</p>
              <p className="mt-3 text-sm leading-6 text-[#5B6472]">{item.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 9. What is a chat widget? + FAQ */}
      <section id="faq" style={{ scrollMarginTop: 84 }} className="border-t border-[#E7ECF4] bg-[#F8FAFF] px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-4xl font-semibold tracking-tight text-[#0A0A0A]">What is a chat widget?</h2>
          <p className="mt-4 leading-7 text-[#5B6472]">
            A chat widget is the small chat window that sits on a website, usually at the bottom corner, so visitors can ask questions without leaving the page. Ragora&apos;s widget is powered by an AI agent that answers from your own uploaded documents, cites its sources, and says so when it does not know - instead of a human agent, a contact form, or a guess.
          </p>
          <h3 className="mb-8 mt-14 text-center text-4xl font-semibold tracking-tight text-[#0A0A0A]">Questions, answered honestly.</h3>
          <FaqAccordion items={faqs} />
        </div>
      </section>

      {/* 10. Final CTA */}
      <section className="px-4 pb-20 pt-20 sm:px-6">
        <div className="mx-auto max-w-7xl rounded-2xl bg-[#0B1B3A] p-8 text-center sm:p-14">
          <Globe2 className="mx-auto mb-5 h-10 w-10 text-[#7FA6FF]" />
          <h2 className="text-4xl font-semibold tracking-tight text-white">Turn your website into a conversation.</h2>
          <p className="mx-auto mt-4 max-w-xl text-[#B9C6E4]">Upload, build, embed. If Ragora does not know, it will say so, and you will see exactly what to add next.</p>
          <Link href="/signup" className="mt-8 inline-flex h-12 items-center gap-2 rounded-lg bg-[#0156F9] px-6 font-semibold text-white hover:bg-[#0143C4]">
            Start free <ArrowRight size={18} />
          </Link>
          <p className="mt-4 text-sm text-[#8FA3CC]">Free - No credit card required</p>
        </div>
      </section>

      <footer className="border-t border-[#E7ECF4] px-4 py-14 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <LogoMark />
            <p className="mt-5 max-w-md text-sm leading-7 text-[#5B6472]">
              Ragora turns documents into a website chatbot with cited answers, widget memory, feedback, and analytics for support, sales, and operations teams.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={developer.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-[#E1E7F0] px-4 py-2 text-sm font-medium text-[#0B1B3A] hover:bg-[#F5F8FE]">
                <Linkedin size={16} /> LinkedIn
              </a>
              <a href={`mailto:${developer.email}`} className="inline-flex items-center gap-2 rounded-lg border border-[#E1E7F0] px-4 py-2 text-sm font-medium text-[#0B1B3A] hover:bg-[#F5F8FE]">
                <Mail size={16} /> Contact
              </a>
            </div>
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
              <p className="mb-4 text-sm font-semibold text-[#0A0A0A]">Resources</p>
              <div className="space-y-3 text-sm text-[#7A8494]">
                <a href="https://github.com/Henilll" target="_blank" rel="noreferrer" className="block hover:text-[#0A0A0A]">GitHub</a>
                <a href={developer.linkedin} target="_blank" rel="noreferrer" className="block hover:text-[#0A0A0A]">LinkedIn</a>
                <a href={`mailto:${developer.email}`} className="block hover:text-[#0A0A0A]">Contact</a>
              </div>
            </div>
            <div>
              <p className="mb-4 text-sm font-semibold text-[#0A0A0A]">Company</p>
              <div className="space-y-3 text-sm text-[#7A8494]">
                <a href="#faq" className="block hover:text-[#0A0A0A]">FAQ</a>
                <a href="#how" className="block hover:text-[#0A0A0A]">How it works</a>
                <a href="#agent" className="block hover:text-[#0A0A0A]">Features</a>
              </div>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-12 flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-[#E7ECF4] pt-6 text-sm text-[#7A8494] sm:flex-row">
          <p>© 2026 Ragora. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <a href={developer.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className="hover:text-[#0A0A0A]"><Linkedin size={16} /></a>
            <a href={`mailto:${developer.email}`} aria-label="Email" className="hover:text-[#0A0A0A]"><Mail size={16} /></a>
            <LockKeyhole size={16} />
            <Upload size={16} />
            <Sparkles size={16} />
          </div>
        </div>
      </footer>
    </main>
  );
}
