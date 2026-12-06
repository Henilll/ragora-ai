"use client";

import { cn } from "@/lib/utils";

type BentoGridProps = {
  className?: string;
  children: React.ReactNode;
};

/** Three-column bento grid. Cards span with `lg:col-span-2` on the card. */
export function BentoGrid({ className, children }: BentoGridProps) {
  return (
    <div className={cn("grid gap-4 md:grid-cols-2 lg:grid-cols-3", className)}>
      {children}
    </div>
  );
}

type BentoCardProps = {
  className?: string;
  icon: React.ReactNode;
  title: string;
  text: string;
};

/**
 * Bento card. On hover the border turns blue and the card lifts
 * slightly. Flat white surface, no gradient, no glow.
 */
export function BentoCard({ className, icon, title, text }: BentoCardProps) {
  return (
    <article
      className={cn(
        "group rounded-xl border border-[#E1E7F0] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0156F9]/60",
        className
      )}
    >
      <div className="mb-5 grid h-11 w-11 place-items-center rounded-lg bg-[#0156F9]/10 text-[#0156F9]">
        {icon}
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-[#5B6472]">{text}</p>
    </article>
  );
}
