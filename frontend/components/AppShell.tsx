"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Bell, CircleHelp } from "lucide-react";
import type { ReactNode } from "react";

export type RailItem = {
  key: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
};

type AppShellProps = {
  active: string;
  items: RailItem[];
  children: ReactNode;
  /** Dashboard keeps a full-height, internally-scrolling layout. */
  fillHeight?: boolean;
  mobileActions?: ReactNode;
  /** Admin-only chrome (the bell to admin paths) renders only for admins. */
  isAdmin?: boolean;
};

function RailButton({ item, active }: { item: RailItem; active: boolean }) {
  const Icon = item.icon;
  const cls = `grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-colors ${
    active ? "bg-[#0156F9] text-white" : "text-[#93A5CC] hover:bg-white/10 hover:text-white"
  }`;
  if (item.href) {
    return (
      <Link href={item.href} className={cls} title={item.label} aria-label={item.label} aria-current={active ? "page" : undefined}>
        <Icon size={20} />
      </Link>
    );
  }
  return (
    <button type="button" onClick={item.onClick} className={cls} title={item.label} aria-label={item.label} aria-current={active ? "page" : undefined}>
      <Icon size={20} />
    </button>
  );
}

/**
 * Shared app shell: navy icon rail on the left, white content area.
 * Same system on dashboard and admin pages - navy #0B1B3A rail, blue
 * #0156F9 active state, white content, black headings.
 */
export function AppShell({ active, items, children, fillHeight = false, mobileActions, isAdmin = false }: AppShellProps) {
  return (
    <div className={`app-shell flex bg-white text-[#0A0A0A] ${fillHeight ? "h-screen overflow-hidden" : "min-h-screen"}`}>
      {/* Desktop icon rail */}
      <aside className="hidden w-[60px] shrink-0 flex-col items-center gap-1.5 bg-[#0B1B3A] py-3 lg:flex" aria-label="App navigation">
        <Link href="/" className="mb-2 grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-[#0156F9] text-base font-bold text-white" aria-label="Ragora home">
          R
        </Link>
        {items.map((item) => (
          <RailButton key={item.key} item={item} active={item.key === active} />
        ))}
        <div className="flex-1" />
        {isAdmin && (
          <Link href="/admin/site-visitors" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[#93A5CC] transition-colors hover:bg-white/10 hover:text-white" title="Recent activity" aria-label="Recent activity">
            <Bell size={20} />
          </Link>
        )}
        <Link href="/#faq" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[#93A5CC] transition-colors hover:bg-white/10 hover:text-white" title="Help" aria-label="Help">
          <CircleHelp size={20} />
        </Link>
        <Link href="/dashboard" className="mt-1 grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-[#2E4A7A] text-[13px] font-bold text-white" title="Your workspace" aria-label="Your workspace">
          H
        </Link>
      </aside>

      {/* Mobile top bar: same icons, horizontal */}
      <div className="fixed inset-x-0 top-0 z-40 flex items-center gap-1 overflow-x-auto border-b border-[#E1E7F0] bg-white px-3 py-2 lg:hidden" aria-label="App navigation">
        <Link href="/" className="mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#0156F9] text-sm font-bold text-white" aria-label="Ragora home">
          R
        </Link>
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.key === active;
          const cls = `grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-colors ${isActive ? "bg-[#0156F9] text-white" : "text-[#5B6472] hover:bg-[#F5F8FE]"}`;
          return item.href ? (
            <Link key={item.key} href={item.href} className={cls} title={item.label} aria-label={item.label}>
              <Icon size={18} />
            </Link>
          ) : (
            <button key={item.key} type="button" onClick={item.onClick} className={cls} title={item.label} aria-label={item.label}>
              <Icon size={18} />
            </button>
          );
        })}
        {mobileActions && <div className="ml-auto flex shrink-0 items-center gap-2">{mobileActions}</div>}
      </div>

      {/* Content */}
      <div className={`min-w-0 flex-1 pt-[53px] lg:pt-0 ${fillHeight ? "flex flex-col overflow-hidden" : ""}`}>
        {children}
      </div>
    </div>
  );
}
