"use client";

import { motion, useReducedMotion, type Transition } from "framer-motion";
import * as React from "react";
import { cn } from "@/lib/utils";

export type VerticalCutRevealProps = {
  children: React.ReactNode;
  reverse?: boolean;
  transition?: Transition;
  splitBy?: "words" | "characters" | "lines" | (string & {});
  staggerDuration?: number;
  staggerFrom?: "first" | "last" | "center" | "random" | number;
  containerClassName?: string;
  wordLevelClassName?: string;
  elementLevelClassName?: string;
  onClick?: () => void;
};

type MotionTransition = Transition & { delay?: number };

function splitText(text: string, splitBy: NonNullable<VerticalCutRevealProps["splitBy"]>): string[] {
  if (!text) return [];
  if (splitBy === "words") {
    return text.split(/\s+/).filter(Boolean);
  }
  if (splitBy === "characters") {
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
      const segmenter = new Intl.Segmenter("fr", { granularity: "grapheme" });
      return Array.from(segmenter.segment(text), ({ segment }) => segment);
    }
    return Array.from(text);
  }
  if (splitBy === "lines") {
    return text.split(/\r?\n/).filter((line) => line.length > 0);
  }
  return text.split(splitBy).filter(Boolean);
}

function staggerRank(
  index: number,
  count: number,
  from: NonNullable<VerticalCutRevealProps["staggerFrom"]>,
): number {
  if (typeof from === "number") return Math.abs(index - from);
  if (from === "last") return count - 1 - index;
  if (from === "center") return Math.abs(index - (count - 1) / 2);
  if (from === "random") {
    // Deterministic pseudo-random rank: no hydration mismatch on the server.
    return (index * 7 + 3) % Math.max(count, 1);
  }
  return index;
}

/**
 * Text reveal: each word, character or line slides up from behind a clipped
 * mask. Words are kept in one piece so the line keeps its natural wrapping.
 */
export function VerticalCutReveal({
  children,
  reverse = false,
  transition,
  splitBy = "words",
  staggerDuration = 0.05,
  staggerFrom = "first",
  containerClassName,
  wordLevelClassName,
  elementLevelClassName,
  onClick,
}: VerticalCutRevealProps) {
  const reduceMotion = useReducedMotion();
  const text = React.Children.toArray(children)
    .map((child) => (typeof child === "string" || typeof child === "number" ? String(child) : ""))
    .join("");
  const pieces = React.useMemo(() => splitText(text, splitBy), [splitBy, text]);
  const baseTransition: MotionTransition = transition ?? {
    type: "spring",
    stiffness: 250,
    damping: 35,
  };
  const baseDelay = typeof baseTransition.delay === "number" ? baseTransition.delay : 0;

  return (
    <span
      onClick={onClick}
      className={cn("inline-flex flex-wrap items-baseline", containerClassName)}
    >
      {pieces.map((piece, index) => {
        const rank = staggerRank(index, pieces.length, staggerFrom);
        const delay = baseDelay + rank * staggerDuration;
        const isWord = splitBy === "words";
        return (
          <span
            key={`${piece}-${index}`}
            className={cn(
              "inline-block overflow-hidden pb-[0.08em] align-bottom",
              isWord && "mr-[0.24em] last:mr-0",
              wordLevelClassName,
            )}
          >
            <motion.span
              className={cn("inline-block", elementLevelClassName)}
              initial={reduceMotion ? false : { y: reverse ? "-115%" : "115%" }}
              animate={{ y: "0%" }}
              transition={reduceMotion ? { duration: 0 } : { ...baseTransition, delay }}
            >
              {piece}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

export default VerticalCutReveal;
