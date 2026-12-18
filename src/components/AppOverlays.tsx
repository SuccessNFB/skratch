"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { isChromeless } from "@/components/chrome";

/**
 * App-only floating UI: the call bar, the dialer's wrap-up and pop-out, and
 * the pop-up recovery. They are split into their own chunks and mounted only
 * on signed-in routes, so the marketing pages do not download the calling
 * stack.
 */
const PopUpFallbackRecovery = dynamic(
  () => import("@/components/PopUpFallbackRecovery").then((module) => module.PopUpFallbackRecovery),
  { ssr: false },
);
const RemoteRepCallBar = dynamic(
  () => import("@/components/calls/RemoteRepCallBar").then((module) => module.RemoteRepCallBar),
  { ssr: false },
);
const DialerOverlay = dynamic(
  () => import("@/components/calling/ai/DialerOverlay").then((module) => module.DialerOverlay),
  { ssr: false },
);

export function AppOverlays() {
  const pathname = usePathname();
  if (isChromeless(pathname)) return null;

  return (
    <>
      <PopUpFallbackRecovery />
      <RemoteRepCallBar />
      <DialerOverlay />
    </>
  );
}
