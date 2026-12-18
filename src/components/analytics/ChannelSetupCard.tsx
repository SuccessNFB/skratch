"use client";

import Link from "next/link";
import { RiArrowRightLine } from "@remixicon/react";
import { Frame, FrameHeader, FramePanel } from "@/components/analytics/kit/Frame";
import { CHANNEL_META } from "@/components/analytics/theme";
import type { ChannelSetup, ChannelSetupState } from "@/lib/health/contract";
import { cn } from "@/utils/cn";

/**
 * The first thing a new client sees on the dashboard: the three channels, the
 * state of each from the saved accounts, and the one link that sets it up.
 * It never claims a service answers — the health checks run those probes.
 * Rows, not tiles: the content column is narrow beside the sidebar, and a
 * setup list reads as a checklist at any width.
 */

const STATE_META: Record<ChannelSetupState, { label: string; chip: string; dot: string }> = {
  ready: { label: "Set up", chip: "bg-success-lighter text-success-dark", dot: "bg-success-base" },
  attention: { label: "Needs attention", chip: "bg-error-lighter text-error-dark", dot: "bg-error-base" },
  off: { label: "Not connected", chip: "bg-bg-weak-50 text-text-sub-600", dot: "bg-text-soft-400" },
};

function highlightRank(id: string, highlight: readonly string[]): number {
  const index = highlight.indexOf(id);
  return index < 0 ? Number.MAX_SAFE_INTEGER : index;
}

export function ChannelSetupCard({
  channels,
  highlight = [],
}: {
  channels: ChannelSetup[];
  /** The public demo's visitor's own channels: listed first, marked "Your channel". */
  highlight?: readonly string[];
}) {
  // Stable sort: the channels they do not use keep their order.
  const rows = [...channels].sort((a, b) => highlightRank(a.id, highlight) - highlightRank(b.id, highlight));
  return (
    <Frame>
      <FrameHeader
        title="Connect your channels"
        description="From your saved accounts, not a live test. The health checks prove that each service answers."
        actions={
          <Link
            href="/settings/health"
            className="inline-flex items-center gap-1 rounded-lg bg-bg-white-0 px-2.5 py-1.5 text-label-xs text-text-sub-600 shadow-regular-xs outline-none ring-1 ring-inset ring-stroke-soft-200 transition hover:text-text-strong-950 focus-visible:ring-2 focus-visible:ring-primary-base"
          >
            Open health checks
            <RiArrowRightLine className="size-3.5" aria-hidden="true" />
          </Link>
        }
      />
      <FramePanel className="p-2 sm:p-3">
        <ul className="flex flex-col gap-1">
          {rows.map((channel) => {
            const meta = CHANNEL_META[channel.id];
            const Icon = meta.icon;
            const state = STATE_META[channel.state];
            return (
              <li
                key={channel.id}
                className="flex flex-col gap-2 rounded-lg p-2.5 transition-colors hover:bg-bg-weak-50 sm:flex-row sm:items-center sm:gap-4 sm:p-3"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: meta.color }}
                  >
                    <Icon className="size-4 text-white" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-label-sm text-text-strong-950">{meta.label}</p>
                      {highlight.includes(channel.id) ? (
                        <span className="inline-flex items-center rounded-full bg-bg-weak-50 px-2 py-0.5 text-label-xs text-text-strong-950 ring-1 ring-inset ring-stroke-soft-200">
                          Votre canal
                        </span>
                      ) : null}
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-label-xs",
                          state.chip,
                        )}
                      >
                        <span className={cn("size-1.5 rounded-full", state.dot)} aria-hidden="true" />
                        {state.label}
                      </span>
                    </div>
                    <p className="mt-1 text-paragraph-xs text-text-sub-600">
                      <span className="font-medium text-text-strong-950">{channel.headline}.</span> {channel.detail}
                    </p>
                  </div>
                </div>
                <Link
                  href={channel.action.href}
                  className="inline-flex shrink-0 items-center gap-1 self-start rounded text-paragraph-xs font-medium text-primary-base outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary-base sm:self-auto"
                >
                  {channel.action.label}
                  <RiArrowRightLine className="size-3.5" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </FramePanel>
    </Frame>
  );
}
