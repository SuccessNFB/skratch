"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, LoaderCircle } from "lucide-react";

/**
 * The build screen between the request form and "Votre plan".
 *
 * Five phrases succeed one another while the progress bar and the skeleton
 * workspace fill in, so the wait reads as a workspace being built. The next
 * screen is already prepared server-side; this screen only paces the reveal
 * and keeps the motion off for visitors who ask for reduced motion.
 */

const STEPS = [
  "On prépare votre espace…",
  "On branche vos canaux…",
  "On construit vos séquences…",
  "On range votre pipeline…",
  "Dernière vérification avant l’ouverture…",
] as const;

const STEP_MS = 1600;
const TOTAL_MS = STEPS.length * STEP_MS + 500;

const CSS = `
@keyframes dpl-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes dpl-spin{to{transform:rotate(360deg)}}
@keyframes dpl-pulse{0%,100%{opacity:.45;transform:scale(.92)}50%{opacity:1;transform:scale(1)}}
@keyframes dpl-shimmer{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
@keyframes dpl-bar{0%,100%{transform:scaleY(.45)}50%{transform:scaleY(1)}}
@keyframes dpl-glow{0%,100%{opacity:.55}50%{opacity:.95}}
.dpl-rise{animation:dpl-rise .45s cubic-bezier(.2,.8,.2,1) both}
.dpl-spin{animation:dpl-spin 1.1s linear infinite}
.dpl-pulse{animation:dpl-pulse 1.5s ease-in-out infinite}
.dpl-glow{animation:dpl-glow 2.6s ease-in-out infinite}
.dpl-shimmer{animation:dpl-shimmer 1.8s ease-in-out infinite}
.dpl-bar{transform-origin:bottom;animation:dpl-bar 1.3s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){
  .dpl-rise,.dpl-spin,.dpl-pulse,.dpl-glow,.dpl-shimmer,.dpl-bar{animation:none!important}
  .dpl-shimmer{display:none}
}
`;

export function DemoPreparationLoader({
  leadId,
  firstName,
  company,
}: {
  leadId: string;
  firstName?: string;
  company?: string;
}) {
  const router = useRouter();
  const [elapsed, setElapsed] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const started = Date.now();
    const tick = window.setInterval(() => {
      setElapsed(Math.min(Date.now() - started, TOTAL_MS));
    }, 80);
    const done = window.setTimeout(() => {
      setLeaving(true);
      router.replace(`/demo/preparation?id=${encodeURIComponent(leadId)}`);
    }, TOTAL_MS);
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(done);
    };
  }, [leadId, router]);

  const step = Math.min(Math.floor(elapsed / STEP_MS), STEPS.length - 1);
  const progress = Math.min(100, Math.round((elapsed / TOTAL_MS) * 100));

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-hidden bg-[#0a0705] text-[#fbfaf7]">
      <style>{CSS}</style>
      <div
        aria-hidden="true"
        className="dpl-glow pointer-events-none absolute -left-32 top-[-18%] -z-10 size-[34rem] rounded-full bg-[#ff9a3d]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="dpl-glow pointer-events-none absolute -right-24 bottom-[-22%] -z-10 size-[30rem] rounded-full bg-[#e5321b]/20 blur-3xl"
      />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6">
        <span className="text-[22px] font-semibold tracking-[-0.035em] text-white">
          ICEKEY
          <span className="relative -top-1.5 ml-0.5 align-top text-[11px] text-white/55">°</span>
        </span>
        <span className="text-[13px] text-white/55">Étape 1 sur 2</span>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 pb-16 pt-2">
        <div className="flex w-full flex-col items-center text-center">
          <div className="relative flex size-14 items-center justify-center">
            <span
              aria-hidden="true"
              className="dpl-spin absolute inset-0 rounded-full border-2 border-white/10 border-t-[#ff6a3d] border-r-[#e5321b]"
            />
            <LoaderCircle className="size-5 text-[#ffb584]" aria-hidden="true" />
          </div>

          <p className="mt-6 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#ffb584]">
            {company ? `Espace ${company}` : "Préparation de votre espace"}
          </p>

          <h1
            key={step}
            aria-live="polite"
            className="dpl-rise mt-3 max-w-[22ch] text-balance text-[30px] font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:text-[44px]"
          >
            {STEPS[step]}
          </h1>
          <p className="mt-4 max-w-[48ch] text-[15px] leading-6 text-white/60">
            {firstName ? `${firstName}, ` : ""}nous construisons votre démo à partir de vos réponses. Quelques secondes, sans rien faire.
          </p>

          <div className="mt-8 w-full max-w-xl">
            <div className="flex items-center justify-between text-[12px] font-medium tabular-nums text-white/60">
              <span>Construction en cours</span>
              <span>{progress} %</span>
            </div>
            <div
              role="progressbar"
              aria-label="Préparation de votre espace"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10"
            >
              <div
                className="relative h-full rounded-full bg-gradient-to-r from-[#ff9a3d] via-[#ff6a3d] to-[#e5321b] transition-[width] duration-100 ease-linear"
                style={{ width: `${Math.max(4, progress)}%` }}
              >
                <span className="dpl-shimmer absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
              </div>
            </div>
            <p className="mt-2 text-left text-[12px] text-white/40">
              Étape {step + 1} sur {STEPS.length}
            </p>
          </div>

          <ul className="mt-7 grid w-full max-w-xl gap-2 text-left">
            {STEPS.map((label, index) => {
              const done = index < step || leaving;
              const active = index === step && !leaving;
              return (
                <li
                  key={label}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors ${
                    active ? "bg-white/[0.07] text-white" : done ? "text-white/75" : "text-white/35"
                  }`}
                >
                  <span
                    className={`flex size-5 shrink-0 items-center justify-center rounded-full ${
                      done
                        ? "bg-[#ff9a3d] text-[#1b0d06]"
                        : active
                          ? "border border-[#ff9a3d]/70 text-[#ff9a3d]"
                          : "border border-white/15"
                    }`}
                  >
                    {done ? (
                      <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                    ) : active ? (
                      <span className="dpl-pulse size-1.5 rounded-full bg-current" aria-hidden="true" />
                    ) : null}
                  </span>
                  <span>{label}</span>
                </li>
              );
            })}
          </ul>

          <div
            aria-hidden="true"
            className="relative mt-8 hidden w-full max-w-xl overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:block"
          >
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-white/20" />
              <span className="size-2 rounded-full bg-white/20" />
              <span className="size-2 rounded-full bg-[#ff9a3d]/70" />
              <span className="ml-2 h-2 w-24 rounded-full bg-white/10" />
            </div>
            <div className="mt-4 grid grid-cols-[0.8fr_1.2fr] gap-3">
              <div className="space-y-2 rounded-lg bg-white/[0.04] p-3">
                {[80, 60, 90, 50, 70].map((width, index) => (
                  <span
                    key={index}
                    className="block h-2 rounded-full bg-white/10"
                    style={{ width: `${width}%` }}
                  />
                ))}
              </div>
              <div className="rounded-lg bg-white/[0.04] p-3">
                <div className="flex h-20 items-end gap-1.5">
                  {[38, 62, 48, 78, 56, 88, 70, 94].map((height, index) => (
                    <span
                      key={index}
                      className="dpl-bar flex-1 rounded-t bg-gradient-to-t from-[#e5321b]/70 to-[#ff9a3d]"
                      style={{ height: `${height}%`, animationDelay: `${index * 0.12}s` }}
                    />
                  ))}
                </div>
                <div className="mt-3 space-y-1.5">
                  <span className="block h-2 w-3/4 rounded-full bg-white/10" />
                  <span className="block h-2 w-1/2 rounded-full bg-white/10" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
