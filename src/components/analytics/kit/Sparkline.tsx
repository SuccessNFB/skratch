"use client";

import { ACCENT, SURFACE } from "../theme";
import { useElementWidth } from "./useElementWidth";

/**
 * Tiny axis-less trend for KPI cells and table rows. Decorative (aria-hidden):
 * the values live in the chart or table it accompanies.
 *
 * Props: `data` number[] (2+ points), `color` (default slot 1), `type` "line" |
 * "area", `height` px (default 28), `className` for width, `highlightLast`
 * draws the current (last) point as an accent dot — pair with a gray `color`
 * for the "history in gray, now in accent" look.
 */
export function Sparkline({
  data,
  color = ACCENT,
  type = "line",
  height = 28,
  className,
  highlightLast,
}: {
  data: number[];
  color?: string;
  type?: "line" | "area";
  height?: number;
  className?: string;
  highlightLast?: boolean;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  if (data.length < 2) return null;

  const margin = { top: 4, right: 4, bottom: 4, left: 2 };
  const innerW = Math.max(1, width - margin.left - margin.right);
  const innerH = Math.max(1, height - margin.top - margin.bottom);
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const points = data.map((value, index) => ({
    x: margin.left + (index / (data.length - 1)) * innerW,
    y: margin.top + (1 - (value - min) / span) * innerH,
  }));
  const line = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  const area = `${line} L${last.x.toFixed(2)},${height - margin.bottom} L${first.x.toFixed(2)},${height - margin.bottom} Z`;

  return (
    <div ref={ref} aria-hidden="true" className={className ?? "w-20"} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block h-full w-full overflow-visible">
          {type === "area" && <path d={area} fill={color} fillOpacity={0.1} stroke="none" />}
          <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          {highlightLast && <circle cx={last.x} cy={last.y} r={3.5} fill={ACCENT} stroke={SURFACE} strokeWidth={2} />}
        </svg>
      )}
    </div>
  );
}
