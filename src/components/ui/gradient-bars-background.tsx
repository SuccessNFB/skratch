import React from "react";

interface GradientBarsProps {
  numBars?: number;
  gradientFrom?: string;
  gradientTo?: string;
  className?: string;
}

const DEFAULT_FROM = "rgb(255, 60, 0)";
const DEFAULT_TO = "transparent";

function safeBarCount(value: number): number {
  return Number.isFinite(value) ? Math.max(1, Math.floor(value)) : 1;
}

/**
 * Decorative vertical bars painted once as a static backdrop.
 *
 * The bars used to animate with a transform on full-page-height layers. On
 * some GPUs those huge composited layers could leave black rectangles
 * flickering while the visitor scrolled. Static bars paint with the page and
 * have no layer of their own, so the backdrop stays calm and cheap to render.
 */
const GradientBars: React.FC<GradientBarsProps> = ({
  numBars = 15,
  gradientFrom = DEFAULT_FROM,
  gradientTo = DEFAULT_TO,
  className = "",
}) => {
  const count = safeBarCount(numBars);

  const calculateHeight = (index: number, total: number) => {
    const position = total <= 1 ? 0.5 : index / (total - 1);
    const maxHeight = 100;
    const minHeight = 30;

    const center = 0.5;
    const distanceFromCenter = Math.abs(position - center);
    const heightPercentage = Math.pow(distanceFromCenter * 2, 1.2);

    return minHeight + (maxHeight - minHeight) * heightPercentage;
  };

  return (
    <div
      aria-hidden="true"
      data-gradient-bars
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden ${className}`}
    >
      <div className="flex h-full items-end">
        {Array.from({ length: count }).map((_, index) => {
          const height = calculateHeight(index, count);
          return (
            <div
              key={index}
              data-gradient-bar
              style={{
                flex: `1 0 calc(100% / ${count})`,
                maxWidth: `calc(100% / ${count})`,
                height: `${height}%`,
                background: `linear-gradient(to top, ${gradientFrom}, ${gradientTo})`,
                boxSizing: "border-box",
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

/**
 * Decorative backdrop used behind the final CTA and footer. It stays absolute
 * and pointer-transparent, so the sections above keep their own content and
 * spacing.
 */
export { GradientBars };
