import { GradientBars } from "./gradient-bars-background";

/**
 * The warm backdrop shared by every public page.
 *
 * It keeps the orange bars of the hero behind the whole page, adds soft
 * radial washes so the top and bottom are not flat, and stays decorative:
 * content sits above it with `relative z-10`.
 */
export function MarketingGradient({ bars = true }: { bars?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#fff6ea_0%,#fbfaf7_24%,#fdf8f1_58%,#fff3e4_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_92%_52%_at_50%_-8%,rgba(255,146,43,0.24),transparent_64%),radial-gradient(ellipse_54%_44%_at_100%_42%,rgba(255,174,92,0.18),transparent_70%),radial-gradient(ellipse_62%_46%_at_0%_84%,rgba(255,154,61,0.14),transparent_72%)]" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#ffb36b]/50 to-transparent" />
      {bars ? (
        <GradientBars
          numBars={8}
          gradientFrom="rgb(255, 154, 61)"
          gradientTo="transparent"
          className="hidden opacity-[0.10] sm:block"
        />
      ) : null}
    </div>
  );
}
