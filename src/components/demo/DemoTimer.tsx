"use client";

import { useEffect } from "react";

import { useDemoMode } from "@/components/demo/DemoProvider";
import { DEMO_DONE_COOKIE, DEMO_LIMIT_MS, DEMO_LOCALE_COOKIE, DEMO_START_COOKIE, demoExitPath } from "@/lib/demo/timer";

const FALLBACK_KEY = "icekey:demo-deadline";
let fallbackDeadline: number | null = null;

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const value = part.trim();
    if (value.startsWith(prefix)) return decodeURIComponent(value.slice(prefix.length));
  }
  return null;
}

function readDeadline(): number {
  const raw = readCookie(DEMO_START_COOKIE);
  const startedAt = raw ? Number(raw) : Number.NaN;
  if (Number.isFinite(startedAt) && startedAt > 0) {
    return startedAt + DEMO_LIMIT_MS;
  }

  if (fallbackDeadline !== null) return fallbackDeadline;

  try {
    const stored = Number(window.sessionStorage.getItem(FALLBACK_KEY));
    if (Number.isFinite(stored) && stored > 0) {
      fallbackDeadline = stored;
      return stored;
    }
  } catch {
    // Storage can be blocked; the in-memory deadline still works for this page.
  }

  fallbackDeadline = Date.now() + DEMO_LIMIT_MS;
  try {
    window.sessionStorage.setItem(FALLBACK_KEY, String(fallbackDeadline));
  } catch {
    // Keep the in-memory value.
  }
  return fallbackDeadline;
}

/**
 * Ends the demo after thirty minutes, without a countdown or any visible hint.
 * The deadline survives navigation and reloads; a new /demo sign-in resets it.
 */
export function DemoTimer() {
  const demo = useDemoMode();

  useEffect(() => {
    if (!demo) return;

    let timer: number | undefined;
    let leaving = false;

    const leave = () => {
      if (leaving) return;
      leaving = true;
      // A finished demo must not restart from the paywall's demo links.
      document.cookie = `${DEMO_DONE_COOKIE}=1; path=/; max-age=86400; samesite=lax`;
      window.location.replace(demoExitPath(readCookie(DEMO_LOCALE_COOKIE)));
    };

    const schedule = () => {
      if (leaving) return;
      if (timer) window.clearTimeout(timer);

      const remaining = readDeadline() - Date.now();
      if (remaining <= 0) {
        leave();
        return;
      }

      // Re-check at least once a minute: a sleeping tab can delay a long timer.
      timer = window.setTimeout(schedule, Math.min(remaining, 60_000));
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") schedule();
    };

    schedule();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", schedule);

    return () => {
      if (timer) window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", schedule);
    };
  }, [demo]);

  return null;
}
