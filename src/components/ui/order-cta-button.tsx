import { ArrowUpRight } from "lucide-react";
import { cn } from "@/utils/cn";

/**
 * The direct-order call to action.
 *
 * It opens the Stripe Payment Link server-side, so the visitor pays the
 * deposit without passing through a call page or a checkout form here.
 * Vermilion red keeps it visible on the warm landing sections and on the
 * dark closing band.
 */
export function OrderCtaButton({
  href,
  label,
  width = "full",
  height = 56,
  className,
  onDark = false,
}: {
  href: string;
  label: string;
  width?: number | "full";
  height?: number | "full";
  className?: string;
  onDark?: boolean;
}) {
  return (
    <a
      href={href}
      className={cn(
        "group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full bg-gradient-to-b from-[#ef3b22] to-[#ca1e0a] px-6 text-center text-[15px] font-semibold leading-tight tracking-[-0.01em] text-white shadow-[0_18px_36px_-16px_rgba(214,38,15,.9),inset_0_1px_0_rgba(255,255,255,.3)] ring-1 ring-[#8f1507]/20 transition-[background-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:from-[#dc2e17] hover:to-[#b31706] hover:shadow-[0_22px_42px_-16px_rgba(214,38,15,.95),inset_0_1px_0_rgba(255,255,255,.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e5321b] focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        onDark ? "focus-visible:ring-offset-[#0a0705]" : "focus-visible:ring-offset-[#fbfaf7]",
        className,
      )}
      style={{
        width: width === "full" ? "100%" : width,
        height: height === "full" ? "100%" : height,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_28%,rgba(255,255,255,.24)_48%,transparent_68%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:hidden"
      />
      <span className="relative z-10 min-w-0">{label}</span>
      <ArrowUpRight
        aria-hidden="true"
        strokeWidth={2.4}
        className="relative z-10 size-[18px] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
      />
    </a>
  );
}
