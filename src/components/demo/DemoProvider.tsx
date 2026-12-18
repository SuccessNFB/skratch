"use client";

import * as React from "react";
import { RiCloseLine, RiLockLine } from "@remixicon/react";

import type { DemoIdentity } from "@/lib/demo/identity-types";
import { DEMO_READ_ONLY_CODE } from "@/lib/demo/mode";

const SELF_HOST_DOCS = "https://docs.agentsdr.ai/self-hosting";

const DemoContext = React.createContext(false);
const DemoIdentityContext = React.createContext<DemoIdentity | null>(null);

/** True on the public demo (DEMO_MODE), where every change is refused. */
export function useDemoMode(): boolean {
  return React.useContext(DemoContext);
}

/** The visitor's name and company, when the demo has their request form. */
export function useDemoIdentity(): DemoIdentity | null {
  return React.useContext(DemoIdentityContext);
}

/**
 * Wraps the app on the public demo. The proxy answers every write with 403
 * DEMO_READ_ONLY; the ~175 places that call fetch each show errors their own
 * way, so this watches fetch once and, on that answer, shows one calm notice
 * instead of leaving each screen to word it.
 */
export function DemoProvider({
  enabled,
  identity = null,
  children,
}: {
  enabled: boolean;
  identity?: DemoIdentity | null;
  children: React.ReactNode;
}) {
  const [notice, setNotice] = React.useState(0);

  React.useEffect(() => {
    if (!enabled) return;
    const original = window.fetch;
    const watched = async (...args: Parameters<typeof fetch>) => {
      // Called on window: WebKit (Safari, every iPhone browser) may refuse a
      // detached fetch, and then every request on the page fails.
      const response = await original.apply(window, args);
      // Only a change the visitor asked for: a read the demo refuses (a
      // page's background request) is the page's own business to show.
      const [input, init] = args;
      const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
      if (response.status === 403 && method !== "GET" && method !== "HEAD") {
        response
          .clone()
          .json()
          .then((body: { code?: string }) => {
            if (body?.code === DEMO_READ_ONLY_CODE) setNotice((n) => n + 1);
          })
          .catch(() => undefined);
      }
      return response;
    };
    window.fetch = Object.assign(watched, original);
    return () => {
      window.fetch = original;
    };
  }, [enabled]);

  return (
    <DemoContext.Provider value={enabled}>
      <DemoIdentityContext.Provider value={identity}>
        {children}
        {enabled && notice > 0 && <ReadOnlyToast key={notice} onClose={() => setNotice(0)} />}
      </DemoIdentityContext.Provider>
    </DemoContext.Provider>
  );
}

function ReadOnlyToast({ onClose }: { onClose: () => void }) {
  React.useEffect(() => {
    const timer = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      role="status"
      // static-black, not bg-strong-950: that token flips to near-white in dark mode, which left white text on a white box.
      className="fixed inset-x-4 bottom-4 z-[100] mx-auto flex max-w-md items-start gap-3 rounded-xl bg-static-black p-3.5 text-static-white shadow-regular-md ring-1 ring-inset ring-white/10 animate-in fade-in-0 slide-in-from-bottom-2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
        <RiLockLine className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-label-sm">This is a read-only demo</p>
        <p className="mt-0.5 text-paragraph-xs text-white/70">
          Look around as much as you like. Changes are not saved here.{" "}
          <a href={SELF_HOST_DOCS} target="_blank" rel="noreferrer" className="text-static-white underline underline-offset-2">
            Self-host ICEKEY
          </a>{" "}
          to use it for real.
        </p>
      </div>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="rounded-md p-0.5 text-white/60 transition hover:text-static-white">
        <RiCloseLine className="size-4" />
      </button>
    </div>
  );
}
