"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Briefcase,
  Mail,
  Pause,
  Play,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/utils/cn";
import type { CarouselCopy } from "@/lib/i18n/types";

/**
 * The four channels, one card at a time. Each card is a real screen from the
 * demo; the chips on the left step through them, and the carousel advances on
 * its own until the pointer, the keyboard focus or the Pause button stops it.
 *
 * Every step restarts the 4 s window, so a screen the visitor just picked
 * stays for a full look. With prefers-reduced-motion the carousel does not
 * advance by itself.
 */

type FeatureId = keyof CarouselCopy;
type Feature = {
  id: FeatureId;
  icon: LucideIcon;
  image: string;
};

const DEFAULT_COPY: CarouselCopy = {
  email: {
    label: "E-mail",
    description: "Campagnes e-mail dans votre base : chaque réponse arrive avec la fiche et la relance prête.",
  },
  linkedin: {
    label: "LinkedIn",
    description: "Invitations et messages dans votre base, avec le suivi et les relances au même endroit.",
  },
  crm: {
    label: "CRM",
    description: "Qui relancer, quand, et où en est chaque rendez-vous : tout est dans la fiche.",
  },
  ai: {
    label: "IA",
    description: "Les réponses sont triées chaque matin, avec un brouillon prêt à relire et à envoyer.",
  },
};

const FEATURES: Feature[] = [
  { id: "email", icon: Mail, image: "/features/email.png" },
  { id: "linkedin", icon: Briefcase, image: "/features/linkedin.png" },
  { id: "crm", icon: Users, image: "/features/leads.png" },
  { id: "ai", icon: Sparkles, image: "/features/inbox-master.png" },
];

const AUTO_PLAY_MS = 4000;
const ITEM_HEIGHT = 64;

const wrap = (min: number, max: number, value: number) => {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
};

export function FeatureCarousel({ copy = DEFAULT_COPY }: { copy?: CarouselCopy }) {
  const features = FEATURES.map((feature) => ({ ...feature, ...copy[feature.id] }));
  const [step, setStep] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [hidden, setHidden] = useState(false);
  const still = useReducedMotion();
  const isPaused = hovered || stopped || Boolean(still) || hidden;

  const currentIndex = ((step % features.length) + features.length) % features.length;

  const nextStep = useCallback(() => {
    setStep((previous) => previous + 1);
  }, []);

  const handleChipClick = (index: number) => {
    const length = features.length;
    let diff = (index - currentIndex + length) % length;
    // A chip shown above the active one is one step back, not a full lap.
    if (diff > length / 2) diff -= length;
    if (diff !== 0) setStep((current) => current + diff);
    // On a phone there is no Pause button: picking a screen stops the auto-play
    // so the visitor can read it at their own pace.
    if (window.matchMedia("(max-width: 1023px)").matches) setStopped(true);
  };

  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    // `step` is read so a manual chip click also restarts the 4 s window:
    // the visitor gets a full look at the screen they picked.
    void step;
    const timeout = setTimeout(nextStep, AUTO_PLAY_MS);
    return () => clearTimeout(timeout);
  }, [nextStep, isPaused, step]);

  const cardStatus = (index: number) => {
    const distance = index - currentIndex;
    const length = features.length;

    let normalized = distance;
    if (distance > length / 2) normalized -= length;
    if (distance < -length / 2) normalized += length;

    if (normalized === 0) return "active";
    if (normalized === -1) return "prev";
    if (normalized === 1) return "next";
    return "hidden";
  };

  return (
    <div
      className="w-full"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovered(false);
      }}
      onFocus={(event) => {
        // A tap focuses the chip on a phone; only a keyboard focus pauses.
        if ((event.target as HTMLElement).matches(":focus-visible")) setHovered(true);
      }}
      onBlur={() => setHovered(false)}
    >
      <div className="relative flex min-h-0 flex-col overflow-hidden rounded-[1.5rem] border border-[#e7e4dd] bg-[#f4f1ea] sm:rounded-[2rem] lg:min-h-[480px] lg:flex-row">
        <div className="relative z-30 flex min-h-0 w-full flex-col items-start justify-center overflow-hidden bg-[#151515] px-4 py-4 sm:px-8 sm:py-6 md:px-16 lg:h-auto lg:min-h-[300px] lg:w-[38%] lg:px-12 lg:py-0">
          <div className="pointer-events-none absolute inset-x-0 top-0 z-40 hidden h-16 bg-gradient-to-b from-[#151515] via-[#151515]/85 to-transparent lg:block" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 hidden h-16 bg-gradient-to-t from-[#151515] via-[#151515]/85 to-transparent lg:block" />
          <div className="relative z-20 hidden h-auto w-full flex-wrap items-center justify-center gap-2 lg:flex lg:h-full lg:flex-nowrap lg:justify-start lg:gap-0">
            {features.map((feature, index) => {
              const isActive = index === currentIndex;
              const distance = wrap(-(features.length / 2), features.length / 2, index - currentIndex);
              const Icon = feature.icon;

              const y = distance * ITEM_HEIGHT;
              const opacity = 1 - Math.abs(distance) * 0.28;

              return (
                <motion.div
                  key={feature.id}
                  data-feature-chip
                  style={{ height: ITEM_HEIGHT, width: "fit-content", transform: `translateY(${y}px)`, opacity }}
                  animate={{ y, opacity }}
                  transition={still ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 22, mass: 1 }}
                  className="absolute flex items-center justify-start"
                >
                  <button
                    type="button"
                    onClick={() => handleChipClick(index)}
                    aria-pressed={isActive}
                    className={cn(
                      "relative flex items-center gap-3.5 rounded-full border px-6 py-3 text-start transition-all duration-200 md:px-8",
                      isActive
                        ? "border-white bg-white text-[#151515]"
                        : "border-white/15 bg-transparent text-white/55 hover:border-white/40 hover:text-white",
                    )}
                  >
                    <Icon size={17} strokeWidth={2} className={isActive ? "text-[#151515]" : "text-white/40"} />
                    <span className="whitespace-nowrap text-[14px] font-medium uppercase tracking-[0.08em]">
                      {feature.label}
                    </span>
                  </button>
                </motion.div>
              );
            })}
          </div>

          {/* Phones: four compact tabs instead of the rotating desktop wheel. */}
          <div className="relative z-20 grid w-full grid-cols-2 gap-2 lg:hidden">
            {features.map((feature, index) => {
              const isActive = index === currentIndex;
              const Icon = feature.icon;
              return (
                <button
                  key={feature.id}
                  type="button"
                  onClick={() => handleChipClick(index)}
                  aria-pressed={isActive}
                  className={cn(
                    "flex min-h-11 items-center justify-center gap-2 rounded-full border px-3 py-2 text-[13px] font-medium transition-colors",
                    isActive
                      ? "border-white bg-white text-[#151515]"
                      : "border-white/15 bg-transparent text-white/65 active:bg-white/10",
                  )}
                >
                  <Icon size={15} strokeWidth={2} aria-hidden="true" />
                  <span className="whitespace-nowrap">{feature.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setStopped((value) => !value)}
            aria-label={stopped ? "Relancer le carrousel" : "Mettre le carrousel en pause"}
            className="relative z-50 mt-5 hidden min-h-11 items-center gap-1.5 self-center rounded-full border border-white/20 px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-white/70 transition-colors hover:border-white/40 hover:text-white lg:absolute lg:bottom-6 lg:left-12 lg:mt-0 lg:flex lg:self-auto"
          >
            {stopped ? <Play size={11} /> : <Pause size={11} />}
            {stopped ? "Lecture" : "Pause"}
          </button>
        </div>

        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-5 sm:px-6 sm:py-8 md:px-12 md:py-12 lg:px-10 lg:py-10">
          <div className="relative aspect-[16/9] w-full max-w-[600px]">
            {features.map((feature, index) => {
              const status = cardStatus(index);
              const isActive = status === "active";
              const isPrev = status === "prev";
              const isNext = status === "next";

              const x = isActive ? 0 : isPrev ? -90 : isNext ? 90 : 0;
              const scale = isActive ? 1 : isPrev || isNext ? 0.86 : 0.7;
              const opacity = isActive ? 1 : isPrev || isNext ? 0.45 : 0;
              const rotate = isPrev ? -3 : isNext ? 3 : 0;
              const zIndex = isActive ? 20 : isPrev || isNext ? 10 : 0;

              return (
                <motion.div
                  key={feature.id}
                  aria-hidden={!isActive}
                  initial={false}
                  style={{
                    transform: `translateX(${x}px) scale(${scale}) rotate(${rotate}deg)`,
                    opacity,
                    zIndex,
                    pointerEvents: isActive ? "auto" : "none",
                  }}
                  animate={{ x, scale, opacity, rotate, zIndex }}
                  transition={
                    still
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 260,
                          damping: 26,
                          mass: 0.8,
                          // The incoming screen is opaque from the first frame:
                          // the beige panel never shows during the slide.
                          opacity: { duration: 0 },
                        }
                  }
                  className="absolute inset-0 overflow-hidden rounded-[1.4rem] border-[6px] border-[#fbfaf7] bg-[#fbfaf7]"
                >
                  <Image
                    src={feature.image}
                    alt={`${feature.label} — ICEKEY`}
                    fill
                    sizes="(min-width: 1024px) 600px, (min-width: 640px) 590px, calc(100vw - 40px)"
                    quality={70}
                    loading={isActive ? "eager" : "lazy"}
                    className="object-cover object-left-top"
                  />

                  <AnimatePresence>
                    {isActive && (
                      <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        className="pointer-events-none absolute inset-x-0 bottom-0 hidden flex-col justify-end bg-gradient-to-t from-black/85 via-black/30 to-transparent p-5 pt-14 md:flex md:p-6 md:pt-16"
                      >
                        <span className="mb-2.5 w-fit rounded-full border border-white/20 bg-[#fbfaf7] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[#151515]">
                          {index + 1} · {feature.label}
                        </span>
                        <p className="max-w-[38ch] text-base leading-snug tracking-tight text-white md:text-lg">
                          {feature.description}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>

          {/* Stack every caption in one grid cell, so the pane is always as tall as
              the longest one and the auto-play never shifts the page. */}
          <div className="mt-2 grid w-full text-[14px] leading-5 text-[#55534e] sm:mt-3 sm:text-[16px] sm:leading-6 md:hidden">
            {features.map((feature, index) => (
              <p
                key={feature.id}
                aria-hidden={index !== currentIndex}
                className={cn(
                  "col-start-1 row-start-1",
                  index === currentIndex ? "visible" : "invisible",
                )}
              >
                {feature.description}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
