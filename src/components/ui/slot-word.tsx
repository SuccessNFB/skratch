"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/utils/cn";

/**
 * A word that changes like a Rolodex: the old word tips backward on its X axis
 * and the new one hinges up from its bottom edge.
 *
 * The component is inline by design, so it can sit directly after a heading or
 * a sentence ("Prospection, relances et [word] au même endroit"). Its box takes the
 * width of the current word and the text stays left-aligned: short words do not
 * leave a gap before the rest of the line.
 *
 * The stage keeps its 3D perspective and is not clipped, so the full turn stays
 * visible. With reduced motion, or in the hero's `?still` / automation mode,
 * the first word is shown without a timer.
 */

type SlotWordProps = {
  words: readonly string[];
  /** Time each word stays on screen, in milliseconds. */
  intervalMs?: number;
  className?: string;
};

export function SlotWord({ words, intervalMs = 2800, className }: SlotWordProps) {
  const list = words.length > 0 ? words : [""];
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const current = list[index % list.length];

  useEffect(() => {
    if (reduceMotion || list.length < 2) return;
    // Match the hero's still frame: screenshots and browser checks keep the
    // first word instead of capturing a different rotation on every run.
    if (navigator.webdriver || /[?&]still(?:&|=|$)/.test(window.location.search)) {
      return;
    }
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % list.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, list.length, reduceMotion]);

  const frameClass = cn(
    "relative inline-block whitespace-nowrap text-left align-baseline",
    className,
  );

  if (reduceMotion) {
    return <span className={frameClass}>{current}</span>;
  }

  return (
    <span className={frameClass} style={{ perspective: "900px" }}>
      {/* Empty sizer: generated content takes the current word width without
          putting a second copy of the word in the heading. */}
      <span
        aria-hidden="true"
        data-word={current}
        className="invisible block before:whitespace-pre before:content-[attr(data-word)]"
      />

      <span
        className="pointer-events-none absolute inset-0 block"
        style={{ transformStyle: "preserve-3d" }}
      >
        <AnimatePresence initial={false}>
          <motion.span
            key={current}
            className="absolute inset-0 block text-left will-change-transform"
            style={{
              backfaceVisibility: "hidden",
              transformOrigin: "center bottom",
              transformStyle: "preserve-3d",
            }}
            initial={{ rotateX: 90, y: "0.12em", opacity: 0 }}
            animate={{ rotateX: 0, y: "0em", opacity: 1 }}
            exit={{ rotateX: -90, y: "-0.12em", opacity: 0 }}
            transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
          >
            {current}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}
