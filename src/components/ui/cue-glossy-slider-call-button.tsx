import styles from "./cue-glossy-slider-call-button.module.css";

/**
 * Glossy slider call button.
 *
 * A dark pill whose acid-green slider expands on hover. The dotted arrow
 * slides out, the phone icon slides in, and the label fades. Keyboard focus
 * keeps the label visible and adds an outline, so the CTA stays readable.
 *
 * Adapted from Cue Foundations (cue172) for the ICEKEY landing page. The
 * component has no runtime dependencies and uses the project's Inter font.
 */

type Props = {
  label?: string;
  href: string;
  /** Pixel width, or "full" to fill the parent. */
  width?: number | "full";
  /** Hero CTA is compact on stacked mobile; pricing CTA stays wide on tablets. */
  size?: "hero" | "pricing";
};

export default function GlossySliderCallButton({
  label = "Réserver un appel",
  href,
  width = 280,
  size = "pricing",
}: Props) {
  return (
    <a
      className={`${styles.button} ${size === "hero" ? styles.hero : styles.pricing}`}
      href={href}
      style={width === "full" ? { width: "100%" } : { width }}
    >
      <span className={styles.slider} aria-hidden="true">
        {/* Dotted right-arrow */}
        <svg className={styles.iconArrow} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="6" cy="12" r="1.5" />
          <circle cx="10" cy="12" r="1.5" />
          <circle cx="14" cy="12" r="1.5" />
          <circle cx="18" cy="12" r="1.5" />
          <circle cx="14" cy="8" r="1.5" />
          <circle cx="10" cy="4" r="1.5" />
          <circle cx="14" cy="16" r="1.5" />
          <circle cx="10" cy="20" r="1.5" />
        </svg>

        {/* Phone ringing */}
        <svg
          className={styles.iconPhone}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M15.05 5 A 5 5 0 0 1 19 8.95" />
          <path d="M15.05 1 A 9 9 0 0 1 23 8.94" />
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      </span>
      <span className={styles.text}>{label}</span>
    </a>
  );
}
