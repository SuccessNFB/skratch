"use client";

import { useId, useState } from "react";
import type { AnalyticsRange, TimeSeries } from "@/lib/analytics/contract";
import { AXIS_TEXT, formatBucket, formatCompact, GRID_STROKE, MUTED, SURFACE } from "../theme";
import { DataTableView, type TableColumn } from "./DataTableView";
import { EmptyChart } from "./EmptyChart";
import { useElementWidth } from "./useElementWidth";

/**
 * Time-series chart, following the mark specs: 2px lines, bars at most 24px
 * with a 4px round data-end (top segment only) and a 2px surface gap between
 * stacked segments, area fill at 10%, hairline solid gridlines, one y-axis.
 * Tooltip = crosshair + every series at that x, values first, keyed lines.
 * Render the legend yourself (ChartLegend) and the table with TimeSeriesTable.
 *
 * Props: `series` from the analytics contract, `keys` { key: { label, color } },
 * `type` "line" | "area" | "stackedBar" | "bar", `bucket` "day" | "week",
 * `height` px (default 260), `showYAxis` (default true), `valueFormat`, `highlight`
 * (a bucket date string) to dim other buckets, `barSize` max bar thickness
 * (default 24, 16 automatically past 20 points).
 * Companion: <TimeSeriesTable> renders the same data for ChartCard's `table`.
 */
export type SeriesKeys<K extends string> = Record<K, { label: string; color: string }>;
export type TimeSeriesType = "line" | "area" | "stackedBar" | "bar";

/** Bar/segment path: square at the baseline, 4px round at the data end when topmost. */
function Segment({
  x,
  y,
  width,
  height,
  fill,
  isTop,
  opacity = 1,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  isTop: boolean;
  opacity?: number;
}) {
  if (height <= 0 || width <= 0) return null;
  const r = isTop ? Math.min(4, width / 2, height) : 0;
  const d = `M${x},${y + height} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + width - r},${y} Q${x + width},${y} ${x + width},${y + r} L${x + width},${y + height} Z`;
  return <path d={d} fill={fill} fillOpacity={opacity} stroke={SURFACE} strokeWidth={2} />;
}

function niceTicks(maxValue: number): number[] {
  const max = Math.max(1, maxValue);
  const rough = max / 3;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const normalized = rough / magnitude;
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 3 ? 3 : normalized <= 4 ? 4 : normalized <= 5 ? 5 : 10;
  const step = Math.max(1, Math.ceil(factor * magnitude));
  const top = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let value = 0; value <= top + 1e-9; value += step) ticks.push(value);
  if (ticks[ticks.length - 1] < top) ticks.push(top);
  return ticks;
}

export function TimeSeriesChart<K extends string>({
  series,
  keys,
  type = "line",
  valueFormat = formatCompact,
  bucket,
  height = 260,
  showYAxis = true,
  highlight,
  barSize,
  className,
}: {
  series: TimeSeries<K>;
  keys: SeriesKeys<K>;
  type?: TimeSeriesType;
  valueFormat?: (value: number) => string;
  bucket: AnalyticsRange["bucket"];
  height?: number;
  showYAxis?: boolean;
  highlight?: string;
  barSize?: number;
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, "");
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);

  const order = (Object.keys(keys) as K[]).filter((k) => series.keys.includes(k));
  const hasData = series.points.some((p) => order.some((k) => p[k] > 0));
  if (!hasData) return <EmptyChart height={height} />;

  const points = series.points;
  const n = points.length;
  const valueAt = (point: (typeof points)[number], key: K) => point[key] ?? 0;

  const plotTop = 8;
  const plotBottom = height - 24;
  const plotLeft = showYAxis ? 42 : 8;
  const plotRight = Math.max(plotLeft + 1, width - 8);
  const plotW = Math.max(1, plotRight - plotLeft);
  const plotH = Math.max(1, plotBottom - plotTop);
  const band = plotW / Math.max(1, n);
  const xAt = (index: number) => plotLeft + band * (index + 0.5);

  const maxValue = points.reduce((max, point) => {
    if (type === "stackedBar") {
      return Math.max(max, order.reduce((sum, key) => sum + valueAt(point, key), 0));
    }
    return Math.max(max, ...order.map((key) => valueAt(point, key)));
  }, 0);
  const ticks = niceTicks(maxValue);
  const topValue = ticks[ticks.length - 1] || 1;
  const yAt = (value: number) => plotBottom - (Math.max(0, value) / topValue) * plotH;

  const maxLabels = Math.max(2, Math.floor(plotW / 56));
  const labelIndices = new Set<number>();
  if (n <= maxLabels) {
    for (let i = 0; i < n; i += 1) labelIndices.add(i);
  } else {
    labelIndices.add(0);
    labelIndices.add(n - 1);
    const slots = Math.max(1, maxLabels - 1);
    for (let j = 1; j < slots; j += 1) labelIndices.add(Math.round((j * (n - 1)) / slots));
  }

  const linePath = (key: K) =>
    points.map((point, index) => `${index ? "L" : "M"}${xAt(index).toFixed(2)},${yAt(valueAt(point, key)).toFixed(2)}`).join(" ");
  const maxBar = barSize ?? (n > 20 ? 16 : 24);
  const groupWidth = Math.min(maxBar, band * 0.8);
  const eachWidth = Math.max(1, Math.min(maxBar, (band * 0.8) / Math.max(1, order.length)));
  // `hover` may outlive the point it pointed at when the range or series changes.
  const activeHover = hover !== null && hover >= 0 && hover < n ? hover : null;
  const hoveredPoint = activeHover !== null ? points[activeHover] : null;
  const tipLeft = activeHover !== null ? Math.min(Math.max(xAt(activeHover) - 20, 8), Math.max(8, width - 190)) : 0;

  return (
    <div ref={ref} className={className ?? "relative w-full"} style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={order.map((key) => `${keys[key].label}: ${valueFormat(seriesTotal(series, key))}`).join(", ")}
          className="block touch-pan-y"
        >
          <defs>
            {order.map((k) => (
              <linearGradient key={k} id={`${gradientId}-${k}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={keys[k].color} stopOpacity={0.14} />
                <stop offset="100%" stopColor={keys[k].color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>

          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={plotLeft}
                x2={plotRight}
                y1={yAt(tick)}
                y2={yAt(tick)}
                stroke={GRID_STROKE}
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              {showYAxis && (
                <text x={plotLeft - 8} y={yAt(tick)} fontSize={12} fill={AXIS_TEXT} textAnchor="end" dominantBaseline="middle">
                  {formatCompact(tick)}
                </text>
              )}
            </g>
          ))}

          {[...labelIndices].sort((a, b) => a - b).map((index) => (
            <text
              key={index}
              x={index === 0 ? plotLeft : index === n - 1 ? plotRight : xAt(index)}
              y={height - 6}
              fontSize={12}
              fill={AXIS_TEXT}
              textAnchor={index === 0 ? "start" : index === n - 1 ? "end" : "middle"}
            >
              {formatBucket(points[index].date, bucket)}
            </text>
          ))}

          {activeHover !== null && (type === "bar" || type === "stackedBar") && (
            <rect
              x={xAt(activeHover) - band / 2}
              y={plotTop}
              width={band}
              height={plotH}
              fill={GRID_STROKE}
              fillOpacity={0.18}
              pointerEvents="none"
            />
          )}

          {type === "area" &&
            order.map((k) => {
              const line = linePath(k);
              return (
                <path
                  key={k}
                  d={`${line} L${xAt(n - 1).toFixed(2)},${plotBottom} L${xAt(0).toFixed(2)},${plotBottom} Z`}
                  fill={`url(#${gradientId}-${k})`}
                  stroke="none"
                />
              );
            })}

          {(type === "line" || type === "area") &&
            order.map((k) => (
              <path
                key={k}
                d={linePath(k)}
                fill="none"
                stroke={keys[k].color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            ))}

          {(type === "stackedBar" || type === "bar") &&
            points.map((point, index) => {
              const dim = highlight !== undefined && String(point.date) !== highlight;
              if (type === "stackedBar") {
                let cumulative = 0;
                return order.map((k, keyIndex) => {
                  const value = valueAt(point, k);
                  if (value <= 0) return null;
                  const yBottom = yAt(cumulative);
                  cumulative += value;
                  const yTop = yAt(cumulative);
                  const isTop = !order.slice(keyIndex + 1).some((above) => valueAt(point, above) > 0);
                  return (
                    <Segment
                      key={`${index}-${k}`}
                      x={xAt(index) - groupWidth / 2}
                      y={yTop}
                      width={groupWidth}
                      height={yBottom - yTop}
                      fill={dim ? MUTED : keys[k].color}
                      opacity={dim ? 0.6 : 1}
                      isTop={isTop}
                    />
                  );
                });
              }
              const totalW = eachWidth * order.length;
              return order.map((k, keyIndex) => {
                const value = valueAt(point, k);
                if (value <= 0) return null;
                const yTop = yAt(value);
                return (
                  <Segment
                    key={`${index}-${k}`}
                    x={xAt(index) - totalW / 2 + keyIndex * eachWidth}
                    y={yTop}
                    width={Math.max(1, eachWidth - (order.length > 1 ? 1 : 0))}
                    height={plotBottom - yTop}
                    fill={dim ? MUTED : keys[k].color}
                    opacity={dim ? 0.6 : 1}
                    isTop
                  />
                );
              });
            })}

          {activeHover !== null && (type === "line" || type === "area") && (
            <line
              x1={xAt(activeHover)}
              x2={xAt(activeHover)}
              y1={plotTop}
              y2={plotBottom}
              stroke={GRID_STROKE}
              strokeWidth={1}
              pointerEvents="none"
            />
          )}

          {activeHover !== null &&
            (type === "line" || type === "area") &&
            order.map((k) => (
              <circle
                key={k}
                cx={xAt(activeHover)}
                cy={yAt(valueAt(points[activeHover], k))}
                r={4}
                fill={keys[k].color}
                stroke={SURFACE}
                strokeWidth={2}
                pointerEvents="none"
              />
            ))}

          <rect
            x={plotLeft}
            y={plotTop}
            width={plotW}
            height={plotH}
            fill="transparent"
            pointerEvents="all"
            onPointerMove={(event) => {
              // The transparent rect starts at plotLeft, so clientX - rect.left is already
              // relative to the plot area (do not subtract plotLeft a second time).
              const rect = event.currentTarget.getBoundingClientRect();
              const x = event.clientX - rect.left;
              const index = Math.min(n - 1, Math.max(0, Math.floor(x / band)));
              setHover(index);
            }}
            onPointerLeave={() => setHover(null)}
            onPointerCancel={() => setHover(null)}
          />
        </svg>
      )}

      {activeHover !== null && hoveredPoint && width > 0 && (
        <div
          className="pointer-events-none absolute z-10 min-w-44 rounded-lg bg-bg-white-0 p-3 shadow-regular-md ring-1 ring-inset ring-stroke-soft-200"
          style={{ left: tipLeft, top: 8 }}
        >
          <p className="mb-2 text-paragraph-xs text-text-sub-600">{formatBucket(String(hoveredPoint.date), bucket, true)}</p>
          <ul className="space-y-1.5">
            {order.map((k) => (
              <li key={k} className="flex items-center gap-2">
                <span aria-hidden="true" className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: keys[k].color }} />
                <span className="text-label-sm tabular-nums text-text-strong-950">{valueFormat(valueAt(hoveredPoint, k))}</span>
                <span className="text-paragraph-xs text-text-sub-600">{keys[k].label}</span>
              </li>
            ))}
          </ul>
          {type === "stackedBar" && order.length > 1 && (
            <div className="mt-2 flex items-center justify-between gap-4 border-t border-stroke-soft-200 pt-2">
              <span className="text-paragraph-xs text-text-sub-600">Total</span>
              <span className="text-label-sm tabular-nums text-text-strong-950">
                {valueFormat(order.reduce((sum, k) => sum + valueAt(hoveredPoint, k), 0))}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** The table twin of a TimeSeriesChart: one row per bucket, one column per key (plus Total when stacked/multi). */
export function TimeSeriesTable<K extends string>({ series, keys, bucket, valueFormat = (n) => n.toLocaleString("en-US"), caption }: { series: TimeSeries<K>; keys: SeriesKeys<K>; bucket: AnalyticsRange["bucket"]; valueFormat?: (value: number) => string; caption: string }) {
  const order = (Object.keys(keys) as K[]).filter((k) => series.keys.includes(k));
  const columns: TableColumn[] = [
    { key: "date", label: bucket === "week" ? "Week of" : "Date" },
    ...order.map((k) => ({ key: k, label: keys[k].label, align: "right" as const, swatch: keys[k].color, format: (v: string | number | null) => valueFormat(Number(v ?? 0)) })),
  ];
  if (order.length > 1) columns.push({ key: "total", label: "Total", align: "right", format: (v) => valueFormat(Number(v ?? 0)) });
  const rows = series.points.map((point) => ({
    date: formatBucket(point.date, bucket, true),
    ...Object.fromEntries(order.map((k) => [k, point[k]])),
    total: order.reduce((sum, k) => sum + point[k], 0),
  }));
  return <DataTableView columns={columns} rows={rows} caption={caption} />;
}

/** Sum of one key across the series, for legend totals. */
export function seriesTotal<K extends string>(series: TimeSeries<K>, key: K): number {
  return series.points.reduce((sum, p) => sum + p[key], 0);
}
