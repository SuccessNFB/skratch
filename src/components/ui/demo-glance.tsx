"use client";

import Image from "next/image";
import Link from "next/link";
import * as Popover from "@radix-ui/react-popover";
import { ArrowRight, Inbox, Mail } from "lucide-react";
import { cn } from "@/utils/cn";
import { firstSentence } from "@/lib/i18n/mobile";

/**
 * A visual band built on the testimonial-1 layout: screens sit inline in the
 * headline, widen on hover or focus, and explain themselves in a tooltip; a
 * strip of figures closes the block.
 *
 * The landing page has no customer quotes, so the inline media are real demo
 * screens and the figures are product facts, not invented testimonials.
 */

export type GlanceMedia = {
  src: string;
  alt: string;
  title: string;
  caption: string;
  icon: "mail" | "inbox";
};

const MEDIA_ICONS = { mail: Mail, inbox: Inbox } as const;

export type GlanceStat = {
  value: string;
  label: string;
};

export type DemoGlanceProps = {
  eyebrow: string;
  lead: string;
  middle: string;
  tail: string;
  description: string;
  media: [GlanceMedia, GlanceMedia];
  stats: GlanceStat[];
  cta?: { label: string; href: string };
  className?: string;
};

function MediaCircle({ media }: { media: GlanceMedia }) {
  const Icon = MEDIA_ICONS[media.icon];

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={media.title}
          className="group relative mx-1 hidden h-11 w-11 translate-y-[-0.12em] items-center justify-center rounded-full bg-[#151515] align-middle text-[#fbfaf7] shadow-[0_6px_18px_rgba(21,21,21,0.28)] outline-none transition-transform duration-300 hover:scale-105 focus-visible:scale-105 focus-visible:ring-2 focus-visible:ring-[#151515] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f1ea] motion-reduce:transition-none sm:inline-flex sm:h-14 sm:w-14"
        >
          <Icon size={20} strokeWidth={1.8} aria-hidden="true" className="transition-transform duration-300 group-hover:-rotate-6 motion-reduce:transition-none sm:size-6" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          sideOffset={10}
          className="z-50 w-[19rem] rounded-2xl border border-[#e7e4dd] bg-white p-2.5 text-start shadow-[0_16px_50px_rgba(21,21,21,0.18)] outline-none"
        >
          <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-[#f4f1ea]">
            <Image src={media.src} alt={media.alt} fill sizes="300px" className="object-cover object-left-top" />
          </div>
          <p className="mt-2.5 px-1 text-[13px] font-semibold text-[#151515]">{media.title}</p>
          <p className="mt-1 px-1 pb-1 text-[13px] leading-5 text-[#55534e]">{media.caption}</p>
          <Popover.Arrow className="fill-white" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function DemoGlance({
  eyebrow,
  lead,
  middle,
  tail,
  description,
  media,
  stats,
  cta,
  className,
}: DemoGlanceProps) {
  return (
    <div className={cn("rounded-[1.75rem] bg-[#f4f1ea] px-4 py-8 text-center sm:rounded-[2rem] sm:px-10 sm:py-16", className)}>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6862]">{eyebrow}</p>

      <h2 className="mx-auto mt-3 max-w-[24ch] text-[25px] font-semibold leading-[1.12] tracking-[-0.03em] text-[#151515] sm:mt-4 sm:text-[40px] sm:leading-[1.1] lg:text-[46px]">
          {lead} <MediaCircle media={media[0]} /> {middle} <MediaCircle media={media[1]} /> {tail}
      </h2>

      <p className="mx-auto mt-5 hidden max-w-[58ch] text-[16px] leading-7 text-[#55534e] sm:block">{description}</p>
      <p className="mx-auto mt-3 max-w-[36ch] text-[15px] leading-6 text-[#55534e] sm:hidden">
        {firstSentence(description)}
      </p>

      <div className="mx-auto mt-6 grid max-w-4xl grid-cols-2 gap-y-5 rounded-2xl border border-[#e7e4dd] bg-white px-2 py-5 sm:mt-10 sm:gap-y-0 sm:px-3 sm:py-8 sm:grid-cols-4">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={cn(
              "flex flex-col items-center gap-1 px-2",
              index > 0 && "sm:border-l sm:border-dashed sm:border-[#d9d5cc]",
            )}
          >
            <span className="text-[26px] font-semibold leading-none tracking-[-0.03em] text-[#151515] sm:text-[36px]">
              {stat.value}
            </span>
            <span className="text-[12px] text-[#6b6862] sm:text-[13px]">{stat.label}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col items-center gap-3 sm:mt-8">
        {cta ? (
          <Link
            href={cta.href}
            className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-[#151515] underline decoration-[#c9c4ba] decoration-1 underline-offset-4 transition-colors hover:decoration-[#151515] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141414] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f4f1ea]"
          >
            {cta.label}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
