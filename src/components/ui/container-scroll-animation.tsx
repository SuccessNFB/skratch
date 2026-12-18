"use client";

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";

/**
 * The demo's Analytics screen, shown on the landing page: the frame starts
 * tilted and small, then straightens and rises as the visitor scrolls past it.
 *
 * The effect follows the scroll position only: no timer, no autoplay. With
 * prefers-reduced-motion the frame stays straight and still.
 *
 * `title` sits above the frame and rises with it. `children` is the screen
 * itself, clipped inside the frame.
 */
export function ContainerScroll({ title, children }: { title: ReactNode; children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: containerRef, offset: ["start end", "center center"] });
  const still = useReducedMotion();

  const rotate = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [18, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [0.92, 1]);
  const lift = useTransform(scrollYProgress, [0, 1], still ? [0, 0] : [0, -24]);

  return (
    <div ref={containerRef} className="relative flex h-auto items-center justify-center md:min-h-[56rem]">
      <div className="relative w-full pb-3 pt-6 md:py-8" style={{ perspective: "1200px" }}>
        <Header lift={lift} title={title} />
        <Card rotate={rotate} scale={scale}>
          {children}
        </Card>
      </div>
    </div>
  );
}

function Header({ lift, title }: { lift: MotionValue<number>; title: ReactNode }) {
  return (
    <motion.div style={{ y: lift }} className="relative z-10 mx-auto max-w-5xl text-center">
      {title}
    </motion.div>
  );
}

function Card({
  rotate,
  scale,
  children,
}: {
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
  children: ReactNode;
}) {
  return (
    <motion.div
      style={{
        rotateX: rotate,
        scale,
        boxShadow: "0 30px 60px -20px rgba(0,0,0,.35), 0 10px 20px -10px rgba(0,0,0,.25)",
      }}
      className="relative mx-auto mt-3 aspect-[16/10] w-full max-w-5xl rounded-[18px] border-2 border-[#2a2a2a] bg-[#1b1b1b] p-1.5 md:mt-6 md:rounded-[30px] md:border-[3px] md:p-3"
    >
      <div className="h-full w-full overflow-hidden rounded-[13px] bg-[#f4f1ea] md:rounded-[22px]">{children}</div>
    </motion.div>
  );
}
