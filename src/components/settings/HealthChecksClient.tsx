"use client";

import Link from "next/link";
import { useState } from "react";
import {
  RiArrowRightLine,
  RiCheckLine,
  RiCloseLine,
  RiLinkedinBoxLine,
  RiLoader4Line,
  RiMailLine,
  RiRefreshLine,
  RiSubtractLine,
  RiWhatsappLine,
} from "@remixicon/react";
import * as Badge from "@/components/alignui/badge";
import * as Button from "@/components/alignui/button";
import { Frame, FrameHeader, FramePanel } from "@/components/analytics/kit/Frame";
import { Callout } from "@/components/settings/SettingsKit";
import type { HealthCheckStatus, HealthGroup, HealthReport } from "@/lib/health/contract";
import { cn } from "@/utils/cn";

const CHANNEL_LINKS = [
  { href: "/settings/email-accounts", label: "Connect email", icon: RiMailLine },
  { href: "/settings/linkedin-accounts", label: "Connect LinkedIn", icon: RiLinkedinBoxLine },
  { href: "/settings/whatsapp-accounts", label: "Connect WhatsApp", icon: RiWhatsappLine },
] as const;

const STATUS_META = {
  ok: {
    label: "Passed",
    badge: "green" as const,
    icon: RiCheckLine,
    iconBox: "bg-success-lighter text-success-dark",
  },
  fail: {
    label: "Failed",
    badge: "red" as const,
    icon: RiCloseLine,
    iconBox: "bg-error-lighter text-error-dark",
  },
  skip: {
    label: "Skipped",
    badge: "gray" as const,
    icon: RiSubtractLine,
    iconBox: "bg-bg-weak-50 text-text-soft-400",
  },
} satisfies Record<
  HealthCheckStatus,
  { label: string; badge: "green" | "red" | "gray"; icon: typeof RiCheckLine; iconBox: string }
>;

function formatRanAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function HealthChecksClient({ canRun }: { canRun: boolean }) {
  const [report, setReport] = useState<HealthReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  async function run() {
    if (!canRun || running) return;
    setRunning(true);
    setError(null);
    try {
      const response = await fetch("/api/settings/health", {
        method: "POST",
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      const body = (await response.json().catch(() => null)) as
        | { ranAt?: string; groups?: HealthGroup[]; error?: string }
        | null;
      if (!response.ok) {
        throw new Error(body?.error ?? `The tests failed to run (HTTP ${response.status}).`);
      }
      if (!body || typeof body.ranAt !== "string" || !Array.isArray(body.groups)) {
        throw new Error("The server returned an unexpected answer.");
      }
      setReport({ ranAt: body.ranAt, groups: body.groups });
    } catch (err) {
      setReport(null);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  }

  if (!canRun) {
    return (
      <Callout tone="warning" title="A manager is needed">
        Only owners and admins can run these tests.
      </Callout>
    );
  }

  const checks = report?.groups.flatMap((group) => group.checks) ?? [];
  const count = (status: HealthCheckStatus) => checks.filter((item) => item.status === status).length;
  const failed = count("fail");

  return (
    <div className="flex flex-col gap-4">
      <Frame>
        <FrameHeader
          title="Connect your channels"
          description="Each button opens the form for that channel. Run the tests below to see what is already working."
        />
        <FramePanel className="flex flex-wrap items-center gap-2">
          {CHANNEL_LINKS.map(({ href, label, icon: Icon }) => (
            <Button.Root key={href} asChild variant="neutral" mode="stroke" size="small">
              <Link href={href}>
                <Button.Icon as={Icon} />
                {label}
              </Link>
            </Button.Root>
          ))}
        </FramePanel>
      </Frame>

      <div className="flex flex-wrap items-center gap-3">
        <Button.Root
          type="button"
          variant="primary"
          mode="filled"
          size="small"
          onClick={() => void run()}
          disabled={running}
          aria-busy={running}
        >
          <Button.Icon as={running ? RiLoader4Line : RiRefreshLine} className={running ? "animate-spin" : undefined} />
          {running ? "Test en cours…" : "Tester tout"}
        </Button.Root>
        {report && !running && <p className="text-paragraph-xs text-text-sub-600">Last run: {formatRanAt(report.ranAt)}</p>}
      </div>

      {error && (
        <Callout tone="error" title="The tests did not finish">
          {error}
        </Callout>
      )}

      {report && (
        <div className="flex flex-col gap-4" aria-live="polite">
          <Callout
            tone={failed > 0 ? "error" : "success"}
            title={failed > 0 ? `${failed} check${failed === 1 ? "" : "s"} failed` : "No failed checks"}
          >
            {count("ok")} passed, {count("skip")} skipped.
          </Callout>

          <div className="grid gap-4 lg:grid-cols-2">
            {report.groups.map((group) => {
              const meta = STATUS_META[group.status];
              return (
                <Frame key={group.id}>
                  <FrameHeader
                    title={group.label}
                    actions={
                      <Badge.Root variant="lighter" size="medium" color={meta.badge}>
                        {meta.label}
                      </Badge.Root>
                    }
                  />
                  <FramePanel>
                    <ul className="divide-y divide-stroke-soft-200">
                      {group.checks.map((item) => {
                        const itemMeta = STATUS_META[item.status];
                        const Icon = itemMeta.icon;
                        return (
                          <li key={item.id} className="flex items-start gap-2.5 py-3 first:pt-0 last:pb-0">
                            <span
                              className={cn(
                                "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                                itemMeta.iconBox,
                              )}
                            >
                              <Icon className="size-3.5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="break-words text-label-sm text-text-strong-950">{item.label}</p>
                              <p className="mt-0.5 break-words text-paragraph-xs text-text-sub-600">{item.detail}</p>
                              {item.action && (
                                <Link
                                  href={item.action.href}
                                  className="mt-1 inline-flex items-center gap-1 rounded text-paragraph-xs font-medium text-primary-base outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary-base"
                                >
                                  {item.action.label}
                                  <RiArrowRightLine className="size-3.5" aria-hidden="true" />
                                </Link>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </FramePanel>
                </Frame>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
