"use client";

import { motion, useInView, useReducedMotion, type Variants } from "framer-motion";
import * as React from "react";

const MOTION_TAGS = {
  a: motion.a,
  button: motion.button,
  div: motion.div,
  h1: motion.h1,
  h2: motion.h2,
  h3: motion.h3,
  h4: motion.h4,
  p: motion.p,
  span: motion.span,
} as const;

export type TimelineTag = keyof typeof MOTION_TAGS;

export type TimelineContentProps = {
  as?: TimelineTag;
  animationNum?: number;
  timelineRef?: React.RefObject<Element | null>;
  customVariants?: Variants;
  className?: string;
  children?: React.ReactNode;
  href?: string;
  target?: string;
  rel?: string;
  type?: "button" | "submit";
  onClick?: () => void;
};

// No blur filter here: animated filters on in-view reveals can leave black
// compositor rectangles while the visitor scrolls.
const DEFAULT_VARIANTS: Variants = {
  hidden: { opacity: 0, y: -20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

/**
 * Reveal an item when its parent timeline enters the viewport. The parent ref
 * (`timelineRef`) is shared by every item so they enter together, each with
 * its own delay from `customVariants` + `animationNum`.
 */
export function TimelineContent({
  as = "div",
  animationNum = 0,
  timelineRef,
  customVariants,
  className,
  children,
  href,
  target,
  rel,
  type,
  onClick,
}: TimelineContentProps) {
  const fallbackRef = React.useRef<HTMLDivElement | null>(null);
  const reduceMotion = useReducedMotion();
  const targetRef = (timelineRef ?? fallbackRef) as React.RefObject<Element | null>;
  // A low threshold matters on phones: the pricing block is taller than the
  // viewport, and the bottom of the reveal should still fire while scrolling.
  const inView = useInView(targetRef, { once: true, amount: 0.05 });
  const visible = reduceMotion === true || inView;
  const MotionTag = MOTION_TAGS[as] as React.ElementType;

  const props: Record<string, unknown> = {
    className,
    variants: customVariants ?? DEFAULT_VARIANTS,
    custom: animationNum,
    initial: reduceMotion ? false : "hidden",
    animate: visible ? "visible" : "hidden",
  };

  if (!timelineRef) props.ref = fallbackRef;
  if (as === "a") {
    props.href = href;
    props.target = target;
    props.rel = rel;
  }
  if (as === "button") {
    props.type = type ?? "button";
    props.onClick = onClick;
  }

  return <MotionTag {...props}>{children}</MotionTag>;
}

export default TimelineContent;
