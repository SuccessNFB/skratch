"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { isChromeless } from "@/components/chrome";

export { isChromeless };

/**
 * The signed-in frame is a separate chunk. A public page returns its children
 * immediately and never downloads the sidebar, the session gate or the
 * notification poller.
 */
const SignedInShell = dynamic(() => import("@/components/SignedInShell"), {
  ssr: true,
  loading: () => (
    <div className="flex min-h-screen bg-bg-white-0" aria-busy="true" aria-label="Loading workspace">
      <div className="hidden w-64 shrink-0 border-r border-stroke-soft-200 md:block" />
      <div className="flex-1 p-5">
        <div className="h-7 w-40 animate-pulse rounded-md bg-bg-weak-50" />
        <div className="mt-6 h-40 animate-pulse rounded-2xl bg-bg-weak-50" />
      </div>
    </div>
  ),
});

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isChromeless(pathname)) return children;
  return <SignedInShell>{children}</SignedInShell>;
}
