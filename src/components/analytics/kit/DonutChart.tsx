"use client";

import { useRef, useState, type ComponentType, type CSSProperties, type PointerEvent } from "react";
import { cn } from "@/utils/cn";
import { formatCompact, formatPercent, MUTED, SURFACE } from "../theme";
import { EmptyChart } from "./EmptyChart";

/**
 * Part-to-whole at a glance: a thin donut with the total in the middle and a
 * legend of label, value and share beside it (below on narrow cards). The
 * legend doubles as the table view — every number is readable as text.
 *
 * Rules it enforces (see the dataviz notes in theme.ts):
 * - At most `maxSlices` (default 6) segments; the smallest fold into "Other"
 *   in the de-emphasis gray. A donut is for shares, not for comparing close
 *   values — use BarList for that.
 * - Slices keep the order of `items`, so colour follows the entity and a
 *   fixed order keeps adjacent colours distinguishable.
 * - 2px surface gaps between slices; per-slice hover tooltip.
 *
 * Props: `items` [{ key, label, value, color, icon? }] (an icon replaces the
 * legend dot — required when the colour is a status colour), `centerLabel`
 * (caption under the total), `valueFormat`, `size` (px, default 164),
 * `maxSlices`, `emptyLabel` / `emptyDescription` (the empty state's two lines).
 */
export type DonutItem = {
  key: string;
  label: string;
  value: number;
  color: string;
  icon?: ComponentType<{ className?: string; style?: CSSProperties }>;
};

function fold(items: DonutItem[], maxSlices: number): DonutItem[] {
  const nonZero = items.filter((i) => i.value > 0);
  if (nonZero.length <= maxSlices) return nonZero;
  const keep = new Set([...nonZero].sort((a, b) => b.value - a.value).slice(0, maxSlices - 1).map((i) => i.key));
  const rest = nonZero.filter((i) => !keep.has(i.key));
  return [
    ...nonZero.filter((i) => keep.has(i.key)),
    { key: "__other", label: `Other (${rest.length})`, value: rest.reduce((s, i) => s + i.value, 0), color: MUTED },
  ];
}

/** Hand-drawn SVG donut: same interface as before, without loading Recharts. */
export function DonutChart({
  items,
  centerLabel,
  valueFormat = formatCompact,
  size = 164,
  maxSlices = 6,
  emptyLabel = "Nothing in this period.",
  emptyDescription,
  className,
}: {
  items: DonutItem[];
  centerLabel?: string;
  valueFormat?: (value: number) => string;
  size?: number;
  maxSlices?: number;
  emptyLabel?: string;
  emptyDescription?: string;
  className?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ index: number; left: number; top: number } | null>(null);
  const slices = fold(items, maxSlices);
  const total = slices.reduce((s, i) => s + i.value, 0);
  if (total === 0) return <EmptyChart height={size} title={emptyLabel} description={emptyDescription} />;
  const share = (value: number) => formatPercent(value / total);

  const fractions = slices.map((slice) => slice.value / total);
  const withAngles = slices.map((slice, index) => {
    const start = fractions.slice(0, index).reduce((sum, fraction) => sum + fraction, 0) * 360;
    const fraction = fractions[index];
    return { ...slice, fraction, start, end: start + fraction * 360 };
  });

  const cx = size / 2;
  const cy = size / 2;
  const outerR = size / 2 - 1;
  const innerR = outerR * 0.74;
  const polar = (radius: number, angle: number) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  };

  const handleMove = (event: PointerEvent<SVGElement>, index: number) => {
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHover({ index, left: event.clientX - rect.left, top: event.clientY - rect.top });
  };

  const active = hover ? withAngles[hover.index] : null;

  return (
    // A container query, not a viewport one: side by side only when the card itself is wide enough.
    <div className={cn("@container", className)}>
      <div className="flex flex-col items-center gap-5 @sm:flex-row @sm:gap-6">
        <div
          ref={wrapRef}
          role="img"
          aria-label={`${centerLabel ?? "Total"} ${valueFormat(total)}: ${slices.map((s) => `${s.label} ${valueFormat(s.value)} (${share(s.value)})`).join(", ")}`}
          className="relative shrink-0"
          style={{ width: size, height: size }}
        >
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="block h-full w-full">
            {withAngles.map((slice, index) => {
              if (slice.fraction >= 0.9999) {
                return (
                  <circle
                    key={slice.key}
                    cx={cx}
                    cy={cy}
                    r={(outerR + innerR) / 2}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={outerR - innerR}
                    className="cursor-default outline-none transition-opacity hover:opacity-80"
                    onPointerMove={(event) => handleMove(event, index)}
                    onPointerLeave={() => setHover(null)}
                  />
                );
              }
              const p0 = polar(outerR, slice.start);
              const p1 = polar(outerR, slice.end);
              const p2 = polar(innerR, slice.end);
              const p3 = polar(innerR, slice.start);
              const large = slice.end - slice.start > 180 ? 1 : 0;
              const d = `M${p0.x.toFixed(2)},${p0.y.toFixed(2)} A${outerR},${outerR} 0 ${large} 1 ${p1.x.toFixed(2)},${p1.y.toFixed(2)} L${p2.x.toFixed(2)},${p2.y.toFixed(2)} A${innerR},${innerR} 0 ${large} 0 ${p3.x.toFixed(2)},${p3.y.toFixed(2)} Z`;
              return (
                <path
                  key={slice.key}
                  d={d}
                  fill={slice.color}
                  stroke={SURFACE}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  className="cursor-default outline-none transition-opacity hover:opacity-80"
                  onPointerMove={(event) => handleMove(event, index)}
                  onPointerLeave={() => setHover(null)}
                />
              );
            })}
          </svg>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-title-h5 font-semibold leading-none tracking-tight text-text-strong-950">{valueFormat(total)}</span>
            {centerLabel && <span className="mt-1 max-w-[70%] text-center text-paragraph-xs text-text-sub-600">{centerLabel}</span>}
          </div>

          {hover && active && (
            <div
              className="pointer-events-none absolute z-10 rounded-lg bg-bg-white-0 px-3 py-2 shadow-regular-md ring-1 ring-inset ring-stroke-soft-200"
              style={{
                left: Math.min(Math.max(hover.left, 70), size - 70),
                top: hover.top,
                transform: "translate(-50%, calc(-100% - 10px))",
              }}
            >
              <p className="flex items-center gap-2 text-paragraph-xs text-text-sub-600">
                <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: active.color }} />
                {active.label}
              </p>
              <p className="mt-1 whitespace-nowrap text-label-sm tabular-nums text-text-strong-950">
                {valueFormat(active.value)} <span className="text-paragraph-xs text-text-sub-600">· {share(active.value)}</span>
              </p>
            </div>
          )}
        </div>

        <ul className="w-full min-w-0 flex-1 divide-y divide-stroke-soft-200">
          {slices.map((s) => {
            const Icon = s.icon;
            return (
              <li key={s.key} className="flex items-center gap-2.5 py-2 first:pt-0 last:pb-0">
                {Icon ? (
                  <Icon aria-hidden="true" className="size-4 shrink-0" style={{ color: s.color }} />
                ) : (
                  <span aria-hidden="true" className="ml-1 mr-0.5 size-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                )}
                <span className="min-w-0 flex-1 truncate text-paragraph-sm text-text-sub-600" title={s.label}>{s.label}</span>
                <span className="text-label-sm tabular-nums text-text-strong-950">{valueFormat(s.value)}</span>
                <span className="w-10 text-right text-paragraph-xs tabular-nums text-text-soft-400">{share(s.value)}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
