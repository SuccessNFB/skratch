import type { ReactNode } from "react";
import { RiLinkedinBoxFill, RiMailLine, RiWhatsappFill } from "@remixicon/react";
import type { PilotChannel } from "@/lib/pilot/types";

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-[#e7e4dd] bg-white ${className}`}>
      {children}
    </section>
  );
}

export function Eyebrow({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "orange" | "green" | "red" }) {
  const color = tone === "orange" ? "text-[#b45309]" : tone === "green" ? "text-[#2f6b4f]" : tone === "red" ? "text-[#a33a2b]" : "text-[#6b6862]";
  return <p className={`text-[12px] font-semibold uppercase tracking-[0.14em] ${color}`}>{children}</p>;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-2 max-w-[30ch] text-[26px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#151515] sm:text-[32px]">{title}</h2>
        {description ? <p className="mt-2 max-w-[72ch] text-[15px] leading-7 text-[#55534e]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "neutral" | "orange" | "green" | "red";
}) {
  const border = tone === "orange" ? "border-[#f0c9a8]" : tone === "green" ? "border-[#c9dfd1]" : tone === "red" ? "border-[#eccbc4]" : "border-[#e7e4dd]";
  const bg = tone === "orange" ? "bg-[#fff4e8]" : tone === "green" ? "bg-[#eef7f1]" : tone === "red" ? "bg-[#fdf1ee]" : "bg-[#fbfaf7]";
  return (
    <div className={`rounded-2xl border ${border} ${bg} p-4`}>
      <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-[#6b6862]">{label}</p>
      <p className="mt-1.5 text-[26px] font-semibold leading-none tracking-[-0.03em] text-[#151515]">{value}</p>
      {hint ? <p className="mt-2 text-[12px] leading-5 text-[#6b6862]">{hint}</p> : null}
    </div>
  );
}

export function Progress({ value, tone = "orange" }: { value: number; tone?: "orange" | "green" | "dark" }) {
  const color = tone === "green" ? "bg-[#2f6b4f]" : tone === "dark" ? "bg-[#151515]" : "bg-[#ff9a3d]";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#eeeae2]" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "orange" | "green" | "red" | "dark" }) {
  const styles = {
    neutral: "border-[#e7e4dd] bg-[#fbfaf7] text-[#55534e]",
    orange: "border-[#f0c9a8] bg-[#fff4e8] text-[#8a4b12]",
    green: "border-[#c9dfd1] bg-[#eef7f1] text-[#2f6b4f]",
    red: "border-[#eccbc4] bg-[#fdf1ee] text-[#a33a2b]",
    dark: "border-white/15 bg-white/10 text-white/80",
  } as const;
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styles[tone]}`}>{children}</span>;
}

export function ChannelIcon({ channel }: { channel: PilotChannel }) {
  if (channel === "linkedin") return <RiLinkedinBoxFill className="size-4 text-[#0a66c2]" aria-label="LinkedIn" />;
  if (channel === "whatsapp") return <RiWhatsappFill className="size-4 text-[#1f8f4e]" aria-label="WhatsApp" />;
  return <RiMailLine className="size-4 text-[#b45309]" aria-label="E-mail" />;
}

export function ChannelLabel({ channel }: { channel: PilotChannel }) {
  const label = channel === "linkedin" ? "LinkedIn" : channel === "whatsapp" ? "WhatsApp" : "E-mail";
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-[#6b6862]">
      <ChannelIcon channel={channel} />
      {label}
    </span>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#d9d4ca] bg-[#fbfaf7] px-5 py-8 text-center">
      <p className="text-[15px] font-semibold text-[#151515]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-[46ch] text-[13px] leading-6 text-[#6b6862]">{body}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
