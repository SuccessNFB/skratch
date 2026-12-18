"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import type { ShaderMount, ShaderMountUniforms } from "@paper-design/shaders";
import * as React from "react";
import { cn } from "@/utils/cn";

/**
 * The primary call to action of the public funnel.
 *
 * A WebGL liquid-metal face sits under a cream label. The face is decorative:
 * when WebGL is unavailable, or before the shader mounts, a warm metal
 * gradient stays in its place, so the button always reads as a button. The
 * shader pauses offscreen and when the tab is hidden (ShaderMount handles
 * both), and it stops moving for visitors who ask for reduced motion.
 *
 * It renders a Link when `href` is given, otherwise a button. Forms use
 * `type="submit"`. The visible label sits outside the hit layer, so the hit
 * layer carries the accessible name.
 */

type LiquidMetalButtonProps = {
  label?: string;
  href?: string;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  viewMode?: "text" | "icon";
  type?: "button" | "submit";
  /** Pixel width, or "full" to fill the parent. */
  width?: number | "full";
  /** Pixel height, or "full" to fill the parent. */
  height?: number | "full";
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
  /** Use the light focus ring on the dark closing section. */
  onDark?: boolean;
};

function buildUniforms(
  sizing: { worldWidth: number; worldHeight: number },
  cover: ShaderMountUniforms["u_fit"],
): ShaderMountUniforms {
  return {
    // Fit and position the metal shape inside the pill.
    u_fit: cover,
    u_scale: 8,
    u_rotation: 0,
    u_originX: 0.5,
    u_originY: 0.5,
    u_offsetX: 0.1,
    u_offsetY: -0.1,
    u_worldWidth: sizing.worldWidth,
    u_worldHeight: sizing.worldHeight,
    // A transparent background lets the warm CSS fallback show at the edges.
    u_colorBack: [0, 0, 0, 0],
    u_colorTint: [1, 1, 1, 1],
    u_image: undefined,
    u_isImage: false,
    u_repetition: 4,
    u_softness: 0.5,
    u_shiftRed: 0.3,
    u_shiftBlue: 0.3,
    u_distortion: 0,
    u_contour: 0,
    u_angle: 45,
    u_shape: 1,
  };
}

const RIPPLE_LIFETIME = 600;
const IDLE_SPEED = 0.6;
const HOVER_SPEED = 1.2;
const CLICK_SPEED = 2.4;

/** Avoid a WebGL context on phones, reduced-motion visitors and low-power PCs. */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return reduced;
}

function isLowPowerDevice(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 0;
  const memory = nav.deviceMemory ?? 0;
  return (cores > 0 && cores <= 4) || (memory > 0 && memory <= 4);
}

export function LiquidMetalButton({
  label = "Get Started",
  href,
  onClick,
  viewMode = "text",
  type = "button",
  width = 142,
  height = 46,
  className,
  disabled = false,
  ariaLabel,
  onDark = false,
}: LiquidMetalButtonProps) {
  const root = React.useRef<HTMLDivElement | null>(null);
  const shaderHost = React.useRef<HTMLDivElement | null>(null);
  const shaderMount = React.useRef<ShaderMount | null>(null);
  const [inView, setInView] = React.useState(false);
  const [allowShader, setAllowShader] = React.useState(false);
  const rippleId = React.useRef(0);
  const hovered = React.useRef(false);
  const [pressed, setPressed] = React.useState(false);
  const [ripples, setRipples] = React.useState<Array<{ x: number; y: number; id: number }>>([]);
  const still = usePrefersReducedMotion();

  // Keep the number of live WebGL contexts low: a button mounts its shader
  // only while it is near the viewport, and releases it when it leaves.
  React.useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "240px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // A phone or a coarse pointer gets the CSS metal face. It keeps the look
  // and saves a WebGL context, battery and GPU time on the device that can
  // least afford them.
  React.useEffect(() => {
    const query = window.matchMedia("(min-width: 768px) and (pointer: fine)");
    const sync = () => setAllowShader(query.matches && !isLowPowerDevice());
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  React.useEffect(() => {
    if (!inView || !allowShader) return;
    const host = shaderHost.current;
    if (!host) return;

    let cancelled = false;
    let instance: ShaderMount | null = null;

    const mount = async () => {
      try {
        // The shader package is a separate chunk: a phone, which never mounts
        // it, does not download it at all.
        const { ShaderMount, liquidMetalFragmentShader, ShaderFitOptions, defaultObjectSizing } =
          await import("@paper-design/shaders");
        if (cancelled) return;
        instance = new ShaderMount(
          host,
          liquidMetalFragmentShader,
          buildUniforms(defaultObjectSizing, ShaderFitOptions.cover),
          undefined,
          still ? 0 : IDLE_SPEED,
        );
        shaderMount.current = instance;
        // The canvas fades in over the CSS metal fallback once it exists.
        host.classList.remove("opacity-0");
        host.classList.add("opacity-100");
      } catch (error) {
        if (cancelled) return;
        // Keep the CSS metal fallback; remove any half-created canvas.
        host.replaceChildren();
        host.classList.add("opacity-0");
        console.warn("[ICEKEY] Liquid metal shader unavailable.", error);
      }
    };
    void mount();

    return () => {
      cancelled = true;
      instance?.dispose();
      if (shaderMount.current === instance) shaderMount.current = null;
      host.classList.add("opacity-0");
      host.classList.remove("opacity-100");
    };
  }, [allowShader, inView, still]);

  const setSpeed = (speed: number) => {
    if (still) return;
    shaderMount.current?.setSpeed(speed);
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!still) {
      setSpeed(CLICK_SPEED);
      window.setTimeout(() => setSpeed(hovered.current ? HOVER_SPEED : IDLE_SPEED), 300);
    }

    // A keyboard activation has no pointer position, and reduced motion has
    // no ripple; both still activate the button.
    if (!still && event.detail > 0) {
      const rect = event.currentTarget.getBoundingClientRect();
      const ripple = { x: event.clientX - rect.left, y: event.clientY - rect.top, id: rippleId.current++ };
      setRipples((current) => [...current, ripple]);
      window.setTimeout(() => setRipples((current) => current.filter((item) => item.id !== ripple.id)), RIPPLE_LIFETIME);
    }

    onClick?.(event);
  };

  const enter = () => {
    hovered.current = true;
    setSpeed(HOVER_SPEED);
  };

  const leave = () => {
    hovered.current = false;
    setPressed(false);
    setSpeed(IDLE_SPEED);
  };

  const hitClassName = cn(
    "absolute inset-0 z-40 overflow-hidden rounded-full touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
    onDark
      ? "focus-visible:ring-[#f4f1ea] focus-visible:ring-offset-[#0a0705]"
      : "focus-visible:ring-[#141414] focus-visible:ring-offset-[#fbfaf7]",
    disabled ? "cursor-wait" : "cursor-pointer",
  );

  const rippleNodes = ripples.map((ripple) => (
    <span
      key={ripple.id}
      aria-hidden="true"
      className="liquid-metal-ripple pointer-events-none absolute size-5 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.5)_0%,rgba(255,255,255,0)_70%)]"
      style={{ left: ripple.x, top: ripple.y }}
    />
  ));

  const content = (
    <>
      <span className="pointer-events-none absolute inset-0 flex select-none items-center justify-center gap-2 px-2 sm:px-4">
        {viewMode === "icon" ? (
          <Sparkles className="size-4 text-[#f7f3ea] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]" aria-hidden="true" />
        ) : (
          <span className="whitespace-normal px-1 text-center text-[14px] font-medium leading-tight tracking-[-0.01em] text-[#f7f3ea] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)] text-balance sm:whitespace-nowrap sm:px-1 sm:text-[16px] sm:leading-normal">
            {label}
          </span>
        )}
      </span>
      {rippleNodes}
    </>
  );

  const hit = href ? (
    <Link
      href={href}
      aria-label={ariaLabel ?? label}
      className={hitClassName}
      onClick={(event) => handleClick(event)}
      onPointerEnter={enter}
      onPointerLeave={leave}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onFocus={enter}
      onBlur={leave}
    >
      {content}
    </Link>
  ) : (
    <button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel ?? label}
      className={cn(hitClassName, disabled && "disabled:cursor-wait")}
      onClick={(event) => handleClick(event)}
      onPointerEnter={enter}
      onPointerLeave={leave}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onFocus={enter}
      onBlur={leave}
    >
      {content}
    </button>
  );

  const fullWidth = width === "full";
  const fullHeight = height === "full";

  return (
    <div
      ref={root}
      data-slot="liquid-metal-button"
      className={cn("relative align-middle", fullWidth ? "block w-full" : "inline-block", className)}
      style={{
        width: fullWidth ? "100%" : width,
        height: fullHeight ? "100%" : height,
      }}
    >
      <div
        className={cn(
          "group relative h-full w-full transition-transform duration-200 ease-out",
          pressed && !disabled && "translate-y-px scale-[0.99]",
        )}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-black shadow-[0_2px_5px_rgba(0,0,0,0.22),0_14px_28px_-16px_rgba(0,0,0,0.6)] transition-shadow duration-300 group-hover:shadow-[0_2px_5px_rgba(0,0,0,0.28),0_18px_34px_-14px_rgba(0,0,0,0.65)]"
        />
        <div className="absolute inset-0 overflow-hidden rounded-full">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(125%_160%_at_18%_0%,#8f887b_0%,#4a453d_24%,#171512_58%,#2b2722_100%)]"
          />
          <div
            ref={shaderHost}
            aria-hidden="true"
            className="liquid-metal-shader absolute inset-0 opacity-0 transition-opacity duration-500"
          />
          {/* A dark scrim keeps the cream label readable even when the metal
              shader catches a bright highlight. */}
          <div aria-hidden="true" className="absolute inset-0 bg-black/25" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.18)_0%,rgba(255,255,255,0)_36%,rgba(0,0,0,0.4)_100%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28)]"
          />
        </div>

        {hit}
      </div>
    </div>
  );
}

export default LiquidMetalButton;
