"use client";

/**
 * PrequelUI Animate — MIT — https://prequeluianimate.terravidhal.me
 *
 * Adapted for ICEKEY: the palette follows the landing page's price section
 * (warm paper, black, beige
 * borders) instead of the shadcn theme tokens, and motion comes from
 * framer-motion, already used by the landing page.
 */

import * as React from "react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";

type ClassValue = string | number | null | false | undefined;

function cn(...inputs: ClassValue[]): string {
  return inputs.filter(Boolean).join(" ");
}

const subscribe = () => () => {};

function useHydratedReducedMotion() {
  const reduce = useReducedMotion() ?? false;
  const mounted = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return mounted ? reduce : false;
}

type Point = { x: number; y: number };

function smoothPath(points: Point[]) {
  if (points.length === 0) return "";
  const first = points[0]!;
  if (points.length === 1) return `M ${first.x} ${first.y}`;
  let d = `M ${first.x} ${first.y}`;
  for (let index = 0; index < points.length - 1; index++) {
    const current = points[index]!;
    const next = points[index + 1]!;
    const midX = (current.x + next.x) / 2;
    d += ` C ${midX} ${current.y}, ${midX} ${next.y}, ${next.x} ${next.y}`;
  }
  return d;
}

function DeltaArrow({ tone }: { tone: "up" | "down" | "flat" }) {
  return (
    <svg viewBox="0 0 12 12" fill="none" aria-hidden="true" className="size-3">
      <path
        d={
          tone === "up"
            ? "M3 9 9 3M4.4 3H9v4.6"
            : tone === "down"
              ? "M3 3l6 6M4.4 9H9V4.4"
              : "M2.5 6h7"
        }
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export type KpiCounterVariant = "card" | "plain" | "glass";

export type KpiCounterChart = "area" | "line" | "bars" | "none";

export type KpiCounterDeltaTone = "auto" | "positive" | "negative" | "neutral";

export type KpiCounterProps = React.ComponentProps<"div"> & {
  /** Short metric name. */
  label: string;
  /** Final value of the counter. */
  value: number;
  /** Value the counter starts from. @default 0 */
  from?: number;
  /** Rendered before the number. */
  prefix?: string;
  /** Rendered after the number. */
  suffix?: string;
  /** Decimal places. @default 0 */
  decimals?: number;
  /** Percentage change; shows a coloured badge when provided. */
  delta?: number;
  /** Unit appended to the delta. @default "%" */
  deltaSuffix?: string;
  /** Colour treatment of the delta badge. @default "auto" */
  deltaTone?: KpiCounterDeltaTone;
  /**
   * Treat a falling value as positive, for metrics where lower is better.
   * @default false
   */
  invertDelta?: boolean;
  /** Sparkline or bar samples. @default a rising twelve-point series */
  points?: number[];
  /** Chart treatment. @default "area" */
  chart?: KpiCounterChart;
  /** Height of the chart area, in pixels. @default 80 */
  chartHeight?: number;
  /** Extra classes applied to the chart colour container. @default "text-[#141414]" */
  chartClassName?: string;
  /** Surface treatment. @default "card" */
  variant?: KpiCounterVariant;
  /** Animate when scrolled into view. @default true */
  inView?: boolean;
  /** Optional caption under the chart. */
  hint?: string;
  /** Optional icon rendered before the label. */
  icon?: React.ReactNode;
  /** Optional progress value, from 0 to 100, shown as a goal bar. */
  progress?: number;
  /** Caption for the goal bar. @default "Progress" */
  progressLabel?: string;
  /** Format large values with K/M/B notation. @default false */
  compact?: boolean;
  /** Count-up duration in seconds. @default 1.5 */
  duration?: number;
  /** Override the rendered number, e.g. for locale-aware formatting. */
  valueFormatter?: (value: number) => string;
  /** Extra classes applied to the value. @default "text-4xl" */
  valueClassName?: string;
  /** Extra classes applied to the label. */
  labelClassName?: string;
  /** Let a long label wrap instead of truncating it. @default false */
  labelWrap?: boolean;
  /** Extra classes applied to the hint. */
  hintClassName?: string;
  /** Render a skeleton while the data is loading. @default false */
  loading?: boolean;
  /** Render an empty state instead of the value and chart. @default false */
  empty?: boolean;
  /** Text shown in the empty state. @default "No data yet" */
  emptyLabel?: string;
  /** BCP 47 locale used to format the value. @default "en-US" */
  locale?: string;
  /** Reference value drawn as a dashed line across the chart. */
  target?: number;
  /** Caption shown next to the target line. */
  targetLabel?: string;
};

/**
 * A dashboard KPI with an animated counter, an optional change badge, a
 * self-drawing sparkline or bar chart, and a goal progress bar.
 *
 * @requires react, framer-motion
 */
export function KpiCounter({
  label,
  value,
  from = 0,
  prefix,
  suffix,
  decimals = 0,
  delta,
  deltaSuffix = "%",
  deltaTone = "auto",
  invertDelta = false,
  points = [18, 24, 21, 32, 29, 36, 34, 44, 48, 46, 57, 62],
  chart = "area",
  chartHeight = 80,
  chartClassName = "text-[#141414]",
  variant = "card",
  inView = true,
  hint,
  icon,
  progress,
  progressLabel = "Progress",
  compact = false,
  duration = 1.5,
  valueFormatter,
  valueClassName,
  labelClassName,
  labelWrap = false,
  hintClassName,
  loading = false,
  empty = false,
  emptyLabel = "No data yet",
  locale = "fr-FR",
  target,
  targetLabel,
  className,
  ...props
}: KpiCounterProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const seen = inView ? visible : true;
  const reduce = useHydratedReducedMotion();
  const started = React.useRef(false);
  const id = React.useId().replace(/[^a-zA-Z0-9-]/g, "");
  const width = 320;
  const height = Math.max(32, chartHeight);
  const numberFormatter = React.useMemo(
    () =>
      compact
        ? new Intl.NumberFormat(locale, {
            notation: "compact",
            maximumFractionDigits: decimals > 0 ? decimals : 1,
          })
        : new Intl.NumberFormat(locale, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals,
          }),
    [compact, decimals, locale],
  );

  // Start on the real value: the server HTML and a browser without JavaScript
  // show the price, never 0. The count-up starts on the client, once, when the
  // card is seen.
  const animatedValue = useMotionValue(value);
  const formattedValue = useTransform(animatedValue, (latest) =>
    valueFormatter ? valueFormatter(latest) : numberFormatter.format(latest),
  );

  React.useEffect(() => {
    if (loading || empty || !seen) return;
    if (reduce) {
      animatedValue.jump(value);
      return;
    }
    if (!started.current) {
      started.current = true;
      animatedValue.jump(from);
    }
    const controls = animate(animatedValue, value, {
      duration: Math.max(0.2, duration),
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [animatedValue, duration, empty, from, loading, reduce, seen, value]);

  const geometry = React.useMemo(() => {
    if (points.length < 2) return null;
    const domain = target === undefined ? points : [...points, target];
    const min = Math.min(...domain);
    const max = Math.max(...domain);
    const span = max - min || 1;
    const pad = 7;
    const coords = points.map((point, index) => ({
      x: (index / (points.length - 1)) * width,
      y: height - pad - ((point - min) / span) * (height - pad * 2),
    }));
    const line = smoothPath(coords);
    const area = `${line} L ${width} ${height} L 0 ${height} Z`;
    const last = coords[coords.length - 1]!;
    const bars = points.map((point) => 0.16 + ((point - min) / span) * 0.84);
    const targetY =
      target === undefined
        ? null
        : height - pad - ((target - min) / span) * (height - pad * 2);
    return { line, area, last, bars, targetY };
  }, [height, points, target]);

  const safeProgress =
    progress === undefined
      ? undefined
      : Math.min(100, Math.max(0, progress));

  const flat = (delta ?? 0) === 0;
  const up = (delta ?? 0) >= 0;
  const good = invertDelta ? !up : up;
  const tone =
    deltaTone !== "auto"
      ? deltaTone
      : flat
        ? "neutral"
        : good
          ? "positive"
          : "negative";
  const badgeTone =
    tone === "neutral"
      ? "bg-[#f1efea] text-[#6f6c64]"
      : tone === "positive"
        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        : "bg-rose-500/10 text-rose-600 dark:text-rose-400";

  const frame =
    variant === "plain"
      ? "text-[#151515]"
      : variant === "glass"
        ? "rounded-2xl border border-[#e7e4dd]/60 bg-white/70 p-6 text-[#151515] shadow-sm backdrop-blur"
        : "rounded-2xl border border-[#e7e4dd] bg-white p-6 text-[#151515] shadow-[0_18px_40px_-32px_rgba(40,35,25,.35)]";

  if (loading) {
    return (
      <div
        ref={ref}
        data-slot="kpi-counter"
        data-variant={variant}
        data-chart={chart}
        data-state="loading"
        aria-busy="true"
        className={cn("flex w-full flex-col gap-5", frame, className)}
        {...props}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-2">
            <span className="block h-3.5 w-24 rounded bg-[#eeeae2] motion-safe:animate-pulse" />
            <span className="block h-10 w-40 rounded-lg bg-[#eeeae2] motion-safe:animate-pulse" />
          </div>
          <span className="block h-6 w-14 rounded-md bg-[#eeeae2] motion-safe:animate-pulse" />
        </div>
        {chart !== "none" ? (
          <span
            className="block w-full rounded-lg bg-[#eeeae2] motion-safe:animate-pulse"
            style={{ height }}
          />
        ) : null}
        {safeProgress !== undefined ? (
          <span className="block h-1.5 w-full rounded-full bg-[#eeeae2] motion-safe:animate-pulse" />
        ) : null}
      </div>
    );
  }

  if (empty) {
    return (
      <div
        ref={ref}
        data-slot="kpi-counter"
        data-variant={variant}
        data-chart={chart}
        data-state="empty"
        className={cn("flex w-full flex-col gap-5", frame, className)}
        {...props}
      >
        <div className="flex min-w-0 items-start gap-3">
          {icon ? (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f1efea] text-[#6f6c64]">
              {icon}
            </span>
          ) : null}
          <div className="flex min-w-0 flex-col gap-1.5">
            <span
              className={cn(
                labelWrap ? "min-w-0 text-sm text-[#6f6c64]" : "truncate text-sm text-[#6f6c64]",
                labelClassName,
              )}
            >
              {label}
            </span>
            <span
              className={cn(
                "font-semibold leading-none tracking-[-0.04em] text-[#6f6c64]/50",
                valueClassName ?? "text-4xl",
              )}
              aria-hidden="true"
            >
              —
            </span>
          </div>
        </div>
        <p className="text-sm leading-5 text-[#6f6c64]">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      data-slot="kpi-counter"
      data-variant={variant}
      data-chart={chart}
      data-state="default"
      className={cn("flex w-full flex-col gap-5", frame, className)}
      {...props}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {icon ? (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#f1efea] text-[#141414]">
              {icon}
            </span>
          ) : null}
          <div className="flex min-w-0 flex-col gap-1.5">
            <span
              className={cn(
                labelWrap ? "min-w-0 text-sm text-[#6f6c64]" : "truncate text-sm text-[#6f6c64]",
                labelClassName,
              )}
            >
              {label}
            </span>
            <span
              className={cn(
                "flex items-baseline gap-0.5 font-semibold leading-none tracking-[-0.04em]",
                valueClassName ?? "text-4xl",
              )}
            >
              {prefix ? (
                <span className="text-[0.62em] font-medium text-[#6f6c64]">
                  {prefix}
                </span>
              ) : null}
              <motion.span className="tabular-nums">
                {formattedValue}
              </motion.span>
              {suffix ? (
                <span className="text-[0.42em] font-normal text-[#6f6c64]">
                  {suffix}
                </span>
              ) : null}
            </span>
          </div>
        </div>

        {delta !== undefined ? (
          <motion.span
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-sm font-medium tabular-nums",
              badgeTone,
            )}
          >
            <DeltaArrow tone={flat ? "flat" : up ? "up" : "down"} />
            <span className="sr-only">
              {flat ? "no change" : up ? "increase" : "decrease"}{" "}
            </span>
            <span aria-hidden="true">
              {Math.abs(delta)}
              {deltaSuffix}
            </span>
          </motion.span>
        ) : null}
      </div>

      {geometry && chart !== "none" ? (
        <div
          className={cn("relative w-full", chartClassName)}
          style={{ height }}
          aria-hidden="true"
        >
          {chart === "bars" ? (
            <div className="flex h-full w-full items-end gap-[3px]">
              {geometry.bars.map((bar, index) => (
                <motion.span
                  key={`bar-${index}`}
                  className="min-w-0 flex-1 origin-bottom rounded-[2px] bg-current"
                  style={{ height: `${bar * 100}%` }}
                  initial={reduce ? false : { scaleY: 0.6, opacity: 0.55 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{
                    duration: 0.5,
                    delay: index * 0.025,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
              ))}
            </div>
          ) : (
            <>
              <svg
                viewBox={`0 0 ${width} ${height}`}
                preserveAspectRatio="none"
                className="h-full w-full"
              >
                <defs>
                  <linearGradient id={`kpi-${id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="currentColor"
                      stopOpacity="0.26"
                    />
                    <stop
                      offset="100%"
                      stopColor="currentColor"
                      stopOpacity="0"
                    />
                  </linearGradient>
                </defs>
                {geometry.targetY !== null ? (
                  <line
                    x1="0"
                    x2={width}
                    y1={geometry.targetY}
                    y2={geometry.targetY}
                    stroke="currentColor"
                    strokeOpacity="0.32"
                    strokeWidth="1.4"
                    strokeDasharray="5 4"
                  />
                ) : null}
                {chart === "area" ? (
                  <path
                    d={geometry.area}
                    fill={`url(#kpi-${id})`}
                    stroke="none"
                  />
                ) : null}
                <path
                  d={geometry.line}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.28"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <motion.path
                  d={geometry.line}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{
                    duration: reduce ? 0 : 1,
                    ease: [0.33, 0, 0.2, 1],
                  }}
                />
              </svg>
              <span
                className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current"
                style={{
                  left: `${(geometry.last.x / width) * 100}%`,
                  top: `${(geometry.last.y / height) * 100}%`,
                  boxShadow: "0 0 12px currentColor",
                }}
              />
              {geometry.targetY !== null && targetLabel ? (
                <span
                  className="absolute right-0 -translate-y-1/2 rounded bg-[#fbfaf7]/80 px-1 text-[10px] font-medium uppercase tracking-wide text-[#6f6c64]"
                  style={{
                    top: `${(geometry.targetY / height) * 100}%`,
                  }}
                >
                  {targetLabel}
                </span>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {safeProgress !== undefined ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-[#6f6c64]">{progressLabel}</span>
            <span className="tabular-nums text-[#6f6c64]">
              {Math.round(safeProgress)}%
            </span>
          </div>
          <span
            role="progressbar"
            aria-label={progressLabel}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(safeProgress)}
            aria-valuetext={`${Math.round(safeProgress)}%`}
            className="block h-1.5 w-full overflow-hidden rounded-full bg-[#eeeae2]"
          >
            <motion.span
              className="block h-full rounded-full bg-[#141414]"
              initial={false}
              animate={{ width: `${safeProgress}%` }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 200, damping: 28 }
              }
            />
          </span>
        </div>
      ) : null}

      {hint ? (
        <p className={cn("text-sm leading-5 text-[#6f6c64]", hintClassName)}>{hint}</p>
      ) : null}
    </div>
  );
}

export default KpiCounter;
