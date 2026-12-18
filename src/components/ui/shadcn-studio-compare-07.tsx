import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

/**
 * A comparison table: one feature per row, two options side by side, and a
 * plain-language takeaway. Adapted from shadcn-studio's compare-07 block to
 * the landing page palette: no shadcn theme tokens, no remote logos, and rows
 * that grow with the French copy instead of a fixed height.
 */

export interface CompareColumnHeader {
  title: string;
  /** Optional mark shown before the title. */
  icon?: ReactNode;
}

export interface CompareFeature {
  name: string;
  column1: ReactNode;
  column2: ReactNode;
  column3: ReactNode;
}

export interface ComparisonData {
  features: CompareFeature[];
  column1Header: CompareColumnHeader;
  column2Header: CompareColumnHeader;
  column3Header: string;
}

export interface Compare07Props {
  /** Comparison table content. */
  data: ComparisonData;
  /** Small label above the heading. */
  eyebrow?: string;
  /** Section heading. */
  title?: string;
  /** Text under the heading. */
  description?: string;
  /** Label of the first (feature name) column. */
  featuresLabel?: string;
  className?: string;
}

const cellClassName = "px-4 py-4 align-top sm:px-5";
const headerCellClassName = "px-4 py-4 align-top text-left sm:px-5";

export function Compare07({
  data,
  eyebrow,
  title = "ICEKEY, ou tout faire soi-même ?",
  description = "La même prospection, sans empiler les outils ni courir après les réponses. Ce qui change, ligne par ligne.",
  featuresLabel = "Critères",
  className,
}: Compare07Props) {
  return (
    <div className={cn("w-full", className)}>
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8a877f]">{eyebrow}</p>
      ) : null}
      <h2 className="mt-3 max-w-[26ch] text-[32px] font-semibold leading-[1.05] tracking-[-0.03em] text-[#151515] sm:text-[40px]">
        {title}
      </h2>
      <p className="mt-4 max-w-[62ch] text-[16px] leading-7 text-[#55534e]">{description}</p>

      <div
        role="region"
        aria-label={title}
        tabIndex={0}
        className="mt-7 overflow-x-auto overscroll-x-contain rounded-2xl border border-[#e7e4dd] bg-white outline-none focus-visible:ring-2 focus-visible:ring-[#141414] focus-visible:ring-offset-2"
      >
        <table className="w-full min-w-[860px] border-collapse text-left">
          <caption className="sr-only">{title}</caption>
          <thead className="bg-[#f4f1ea]">
            <tr>
              <th scope="col" className={cn(headerCellClassName, "w-[20%] text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6862]")}>
                {featuresLabel}
              </th>
              <th scope="col" className={cn(headerCellClassName, "w-[27%] bg-[#fdf1e3] text-base font-semibold text-[#151515]")}>
                <div className="flex items-center gap-2.5">
                  {data.column1Header.icon ? <span className="shrink-0">{data.column1Header.icon}</span> : null}
                  <span>{data.column1Header.title}</span>
                </div>
              </th>
              <th scope="col" className={cn(headerCellClassName, "w-[27%] text-base font-medium text-[#55534e]")}>
                <div className="flex items-center gap-2.5">
                  {data.column2Header.icon ? <span className="shrink-0">{data.column2Header.icon}</span> : null}
                  <span>{data.column2Header.title}</span>
                </div>
              </th>
              <th scope="col" className={cn(headerCellClassName, "text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6862]")}>
                {data.column3Header}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.features.map((feature) => (
              <tr key={feature.name} className="border-t border-[#e7e4dd]">
                <th scope="row" className={cn(cellClassName, "text-sm font-semibold text-[#151515]")}>
                  {feature.name}
                </th>
                <td className={cn(cellClassName, "bg-[#fffaf3] text-sm leading-6 text-[#151515]")}>{feature.column1}</td>
                <td className={cn(cellClassName, "text-sm leading-6 text-[#55534e]")}>{feature.column2}</td>
                <td className={cn(cellClassName, "text-sm leading-6 text-[#55534e]")}>{feature.column3}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-[#6b6862] sm:hidden">Faites défiler le tableau pour comparer les trois colonnes.</p>
    </div>
  );
}
