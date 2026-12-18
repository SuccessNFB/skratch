"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  RiArrowRightLine,
  RiCheckLine,
  RiMailLine,
  RiMoonLine,
  RiPauseLine,
  RiPlayFill,
  RiRestartLine,
  RiWhatsappLine,
} from "@remixicon/react";
import { WhatsappMessageList } from "@/components/whatsapp/WhatsappThread";
import { authClient } from "@/lib/auth/client";
import { useDemoIdentity } from "@/components/demo/DemoProvider";
import type { NightStory, ShowcaseEvent } from "@/lib/showcase/night";
import type { WhatsappMessage } from "@/lib/whatsapp/contract";
import { cn } from "@/utils/cn";

const TICK_MS = 190;
type Channel = "email" | "whatsapp";

const clock = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

function stepLabel(event: ShowcaseEvent, firstName: string): string {
  if (event.direction === "inbound") {
    return event.channel === "whatsapp" ? `${firstName} sends a number on WhatsApp` : `${firstName} writes by email`;
  }
  return event.channel === "whatsapp" ? "ICEKEY books the call" : "ICEKEY answers in one minute";
}

function ChannelChip({ channel, tone = "soft" }: { channel: Channel; tone?: "soft" | "solid" }) {
  const Icon = channel === "whatsapp" ? RiWhatsappLine : RiMailLine;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-label-xs ring-1 ring-inset",
        tone === "solid"
          ? "bg-primary-base text-static-white ring-primary-base"
          : "bg-bg-weak-50 text-text-sub-600 ring-stroke-soft-200",
      )}
    >
      <Icon className="size-3" />
      {channel === "whatsapp" ? "WhatsApp" : "Email"}
    </span>
  );
}

export default function ShowcaseClient({
  story,
  active,
  demoOrgId,
}: {
  story: NightStory;
  active: boolean;
  demoOrgId: string;
}) {
  const first = story.events[0]?.minuteOfDay ?? 3 * 60;
  const last = story.events[story.events.length - 1]?.minuteOfDay ?? first;
  const startMinute = Math.max(0, first - 8);
  const endMinute = last + 3;

  const [minute, setMinute] = useState(startMinute);
  const [running, setRunning] = useState(true);
  const [manual, setManual] = useState<Channel | null>(null);
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState(false);
  const router = useRouter();
  const identity = useDemoIdentity();
  const ownerName = identity?.fullName ?? "Alex Morgan";
  const emailScrollRef = useRef<HTMLDivElement>(null);

  const finished = minute >= endMinute;
  const playing = running && !finished;

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setMinute((m) => Math.min(endMinute, m + 1)), TICK_MS);
    return () => clearInterval(timer);
  }, [playing, endMinute]);

  const replay = useCallback(() => {
    setMinute(startMinute);
    setRunning(true);
    setManual(null);
  }, [startMinute]);

  const visible = story.events.filter((event) => event.minuteOfDay <= minute);
  const latestChannel: Channel = visible.length ? (visible[visible.length - 1].channel === "whatsapp" ? "whatsapp" : "email") : "email";
  const channel = manual ?? latestChannel;
  const person = firstNameOf(story.person.name);
  const emailEvents = visible.filter((event) => event.channel !== "whatsapp");
  const whatsappEvents = visible.filter((event) => event.channel === "whatsapp");
  const emailTime = emailEvents[emailEvents.length - 1]?.label;
  const whatsappTime = whatsappEvents[whatsappEvents.length - 1]?.label;

  // Like the real reader: the newest email stays in view as the thread grows.
  useEffect(() => {
    if (channel !== "email") return;
    const element = emailScrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [channel, emailEvents.length]);

  const whatsappMessages: WhatsappMessage[] = whatsappEvents.map((event) => ({
    id: event.id,
    chatId: "showcase",
    direction: event.direction,
    origin: "agentsdr",
    body: event.body,
    attachments: [],
    sentAt: event.at,
    deliveredAt: event.direction === "outbound" ? event.at : null,
    readAt: event.direction === "outbound" ? event.at : null,
  }));

  const answered = story.events.find((event) => event.channel === "email" && event.direction === "outbound");
  const emailInbound = story.events.find((event) => event.channel === "email" && event.direction === "inbound");
  const whatsappInbound = story.events.find((event) => event.channel === "whatsapp" && event.direction === "inbound");
  const progress = Math.round(((minute - startMinute) / Math.max(1, endMinute - startMinute)) * 100);

  // The record lives in the demo workspace: from another one, the switch
  // comes first, then the record opens under the new active organization.
  async function openRecord() {
    if (active) {
      router.push(`/crm/records/${story.recordId}`);
      return;
    }
    setSwitching(true);
    setSwitchError(false);
    const { error } = await authClient.organization.setActive({ organizationId: demoOrgId });
    if (error) {
      setSwitching(false);
      setSwitchError(true);
      return;
    }
    // A full load: no RSC payload cached under the previous organization.
    window.location.assign(`/crm/records/${story.recordId}`);
  }

  async function switchToDemo() {
    setSwitching(true);
    setSwitchError(false);
    const { error } = await authClient.organization.setActive({ organizationId: demoOrgId });
    if (error) {
      setSwitching(false);
      setSwitchError(true);
      return;
    }
    window.location.reload();
  }

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-label-xs uppercase tracking-[0.14em] text-text-soft-400">
            <RiMoonLine className="size-3.5" />
            Overnight · {story.organization.name}
          </div>
          <h1 className="mt-1.5 text-title-h4 text-text-strong-950">What you missed</h1>
          <p className="mt-1 max-w-2xl text-paragraph-sm text-text-sub-600">
            {story.dayLabel} while the team was asleep: a prospect wrote back at {emailInbound?.label ?? "night"}, ICEKEY answered
            {answered ? ` in one minute` : null}, then took a number on WhatsApp at {whatsappInbound?.label ?? "night"} and booked the call.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-bg-white-0 px-3 py-1.5 text-paragraph-xs text-text-sub-600 ring-1 ring-inset ring-stroke-soft-200">
            {story.dayLabel} · Europe/Paris
          </span>
          <button
            type="button"
            onClick={() => (playing ? setRunning(false) : replay())}
            className="inline-flex items-center gap-1.5 rounded-lg bg-bg-white-0 px-3 py-1.5 text-label-sm text-text-strong-950 ring-1 ring-inset ring-stroke-soft-200 transition hover:bg-bg-weak-50"
          >
            {playing ? <RiPauseLine className="size-3.5" /> : <RiRestartLine className="size-3.5" />}
            {playing ? "Pause" : "Replay the night"}
          </button>
          {!finished ? (
            <button
              type="button"
              onClick={() => {
                setMinute(endMinute);
                setRunning(false);
              }}
              className="rounded-lg px-3 py-1.5 text-label-sm text-text-sub-600 transition hover:bg-bg-weak-50"
            >
              Skip
            </button>
          ) : null}
        </div>
      </header>

      {!active ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-bg-white-0 px-4 py-3 ring-1 ring-inset ring-stroke-soft-200">
          <p className="text-paragraph-sm text-text-sub-600">
            This is the {story.organization.name} demo. Switch to it to open the CRM record from the conversation.
          </p>
          <button
            type="button"
            onClick={switchToDemo}
            disabled={switching}
            className="rounded-lg bg-primary-base px-3 py-1.5 text-label-sm text-static-white transition hover:bg-primary-base/90 disabled:opacity-60"
          >
            {switching ? "Switching…" : `Switch to ${story.organization.name}`}
          </button>
        </div>
      ) : null}
      {switchError ? <p className="mt-2 text-paragraph-xs text-error-base">The switch failed. Reload the page and try again.</p> : null}

      <section className="mt-4 rounded-xl bg-bg-white-0 p-4 ring-1 ring-inset ring-stroke-soft-200 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-label-sm text-text-strong-950">
            <span className="relative flex size-2">
              {playing ? <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary-base opacity-50" /> : null}
              <span className="relative inline-flex size-2 rounded-full bg-primary-base" />
            </span>
            {playing ? "Night in progress" : finished ? "Morning · qualified" : "Paused"}
            <span className="ml-1 font-mono text-paragraph-sm tabular-nums text-text-soft-400">{clock(minute)}</span>
          </div>
          <div className="flex items-center gap-4 text-paragraph-xs text-text-soft-400">
            <span>
              <strong className="text-text-strong-950">{visible.length}</strong> messages handled
            </span>
            <span>
              <strong className="text-text-strong-950">0</strong> human replies
            </span>
            <span>
              <strong className="text-text-strong-950">{finished ? "1" : "0"}</strong> meeting booked
            </span>
          </div>
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-bg-weak-50">
          <div className="h-full rounded-full bg-primary-base transition-[width] duration-200" style={{ width: `${progress}%` }} />
        </div>
        <ol className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {story.events.map((event) => {
            const seen = event.minuteOfDay <= minute;
            return (
              <li
                key={event.id}
                className={cn(
                  "rounded-lg px-3 py-2 ring-1 ring-inset transition-colors",
                  seen ? "bg-primary-alpha-10 text-text-strong-950 ring-primary-alpha-16" : "bg-bg-weak-50/60 text-text-soft-400 ring-stroke-soft-200",
                )}
              >
                <div className="flex items-center gap-1.5 text-label-xs tabular-nums">
                  <span className={cn("flex size-3.5 items-center justify-center rounded-full", seen ? "bg-primary-base text-static-white" : "bg-stroke-soft-200")}>
                    {seen ? <RiCheckLine className="size-2.5" /> : null}
                  </span>
                  {event.label} · {event.channel === "whatsapp" ? "WhatsApp" : "Email"}
                </div>
                <p className="mt-1 text-paragraph-xs leading-snug">{stepLabel(event, person)}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-4 overflow-hidden rounded-xl bg-bg-white-0 ring-1 ring-inset ring-stroke-soft-200">
        <div className="grid lg:grid-cols-[18rem_minmax(0,1fr)]">
          <aside className="border-b border-stroke-soft-200 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between border-b border-stroke-soft-200 px-3 py-2.5">
              <span className="text-label-sm text-text-strong-950">Inbox</span>
              <span className="text-paragraph-xs text-text-soft-400">1 conversation · 2 channels</span>
            </div>
            <button
              type="button"
              onClick={() => setManual("email")}
              className={cn(
                "w-full border-l-2 px-3 py-3 text-left transition",
                channel === "email" ? "border-primary-base bg-bg-weak-50" : "border-transparent hover:bg-bg-weak-50/60",
              )}
            >
              <div className="flex items-center gap-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-alpha-10 text-primary-base ring-1 ring-inset ring-primary-alpha-16">
                  <RiMailLine className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-label-sm text-text-strong-950">{story.person.name}</p>
                    <span className="shrink-0 text-paragraph-xs tabular-nums text-text-soft-400">{emailTime ?? ""}</span>
                  </div>
                  <p className="truncate text-paragraph-xs text-text-soft-400">
                    {emailEvents.length ? emailEvents[emailEvents.length - 1].subject ?? "Re: 6 SDRs" : "No email yet"}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1.5 pl-10">
                <ChannelChip channel="email" />
                {emailEvents.some((event) => event.direction === "outbound") ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-primary-alpha-10 px-1.5 py-0.5 text-label-xs text-primary-base ring-1 ring-inset ring-primary-alpha-16">
                    <RiCheckLine className="size-3" /> Answered
                  </span>
                ) : null}
              </div>
            </button>
            <button
              type="button"
              onClick={() => setManual("whatsapp")}
              className={cn(
                "w-full border-l-2 px-3 py-3 text-left transition",
                channel === "whatsapp" ? "border-primary-base bg-bg-weak-50" : "border-transparent hover:bg-bg-weak-50/60",
              )}
            >
              <div className="flex items-center gap-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-alpha-10 text-primary-base ring-1 ring-inset ring-primary-alpha-16">
                  <RiWhatsappLine className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-label-sm text-text-strong-950">{story.person.name}</p>
                    <span className="shrink-0 text-paragraph-xs tabular-nums text-text-soft-400">{whatsappTime ?? ""}</span>
                  </div>
                  <p className="truncate text-paragraph-xs text-text-soft-400">
                    {whatsappEvents.length ? whatsappEvents[whatsappEvents.length - 1].body : "No message yet"}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1.5 pl-10">
                <ChannelChip channel="whatsapp" />
                {visible.some((event) => event.channel === "whatsapp" && event.direction === "outbound") ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-primary-alpha-10 px-1.5 py-0.5 text-label-xs text-primary-base ring-1 ring-inset ring-primary-alpha-16">
                    <RiCheckLine className="size-3" /> Call booked
                  </span>
                ) : null}
              </div>
            </button>
          </aside>

          <div className="flex min-h-[30rem] flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stroke-soft-200 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-full bg-bg-weak-50 text-label-sm text-text-sub-600 ring-1 ring-inset ring-stroke-soft-200">
                  {story.person.name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <div>
                  <p className="text-label-sm text-text-strong-950">{story.person.name}</p>
                  <p className="text-paragraph-xs text-text-soft-400">{[story.person.title, story.person.company].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-primary-alpha-10 px-2 py-1 text-label-xs text-primary-base ring-1 ring-inset ring-primary-alpha-16">
                  <RiCheckLine className="size-3" />
                  {finished ? `Interested · ${story.stage ?? "Call requested"}` : "In conversation"}
                </span>
                <button
                  type="button"
                  onClick={openRecord}
                  disabled={switching}
                  className="inline-flex items-center gap-1 rounded-lg bg-bg-white-0 px-2.5 py-1.5 text-label-xs text-text-strong-950 ring-1 ring-inset ring-stroke-soft-200 transition hover:bg-bg-weak-50 disabled:opacity-60"
                >
                  Open record
                  <RiArrowRightLine className="size-3" />
                </button>
              </div>
            </div>

            <div className="flex gap-1 border-b border-stroke-soft-200 px-3 py-1.5">
              <button
                type="button"
                onClick={() => setManual("email")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-label-sm transition",
                  channel === "email" ? "bg-bg-weak-50 text-text-strong-950" : "text-text-soft-400 hover:text-text-sub-600",
                )}
              >
                <RiMailLine className="size-3.5" /> Email
                {emailEvents.length ? <span className="text-paragraph-xs text-text-soft-400">{emailEvents.length}</span> : null}
              </button>
              <button
                type="button"
                onClick={() => setManual("whatsapp")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-label-sm transition",
                  channel === "whatsapp" ? "bg-bg-weak-50 text-text-strong-950" : "text-text-soft-400 hover:text-text-sub-600",
                )}
              >
                <RiWhatsappLine className="size-3.5" /> WhatsApp
                {whatsappEvents.length ? <span className="text-paragraph-xs text-text-soft-400">{whatsappEvents.length}</span> : null}
              </button>
            </div>

            <div className="min-h-0 flex-1">
              {channel === "email" ? (
                <div ref={emailScrollRef} className="h-[26rem] space-y-3 overflow-y-auto p-4 lg:h-[28rem]">
                  {emailEvents.length === 0 ? (
                    <p className="py-10 text-center text-paragraph-sm text-text-soft-400">The night has not started yet.</p>
                  ) : (
                    emailEvents.map((event) => {
                      const outbound = event.direction === "outbound";
                      return (
                        <article
                          key={event.id}
                          className={cn(
                            "rounded-lg p-3.5 ring-1 ring-inset",
                            outbound ? "bg-primary-alpha-10 ring-primary-alpha-16" : "bg-bg-white-0 ring-stroke-soft-200",
                          )}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-label-sm text-text-strong-950">
                                {outbound ? "ICEKEY agent" : story.person.name}
                                {outbound ? <span className="ml-1.5 rounded bg-primary-base px-1 py-0.5 text-[10px] uppercase tracking-wide text-static-white">AI</span> : null}
                              </p>
                              <p className="text-paragraph-xs text-text-soft-400">
                                {outbound ? "to " + person : "to " + ownerName} · {event.label}
                              </p>
                            </div>
                            <span className="text-paragraph-xs tabular-nums text-text-soft-400">{event.label}</span>
                          </div>
                          {event.subject ? <p className="mt-2 text-label-sm text-text-strong-950">{event.subject}</p> : null}
                          <p className="mt-1.5 whitespace-pre-line text-paragraph-sm leading-relaxed text-text-sub-600">{event.body}</p>
                        </article>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="flex h-[26rem] flex-col lg:h-[28rem]">
                  {whatsappEvents.length === 0 ? (
                    <p className="py-10 text-center text-paragraph-sm text-text-soft-400">The WhatsApp thread starts at {whatsappInbound?.label ?? "night"}.</p>
                  ) : (
                    <WhatsappMessageList messages={whatsappMessages} threadKey="showcase-whatsapp" leadName={story.person.name} />
                  )}
                </div>
              )}
            </div>

            {finished ? (
              <div className="border-t border-stroke-soft-200 bg-primary-alpha-10 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-label-sm text-text-strong-950">
                      Qualified overnight · Interested · {story.stage ?? "Call requested"}
                      {story.callLabel ? ` · call at ${story.callLabel}` : null}
                    </p>
                    <p className="mt-0.5 text-paragraph-xs text-text-sub-600">
                      The prospect is already answered. {person} just needs a call{story.callLabel ? ` at ${story.callLabel}` : null}.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={openRecord}
                      disabled={switching}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary-base px-3 py-1.5 text-label-sm text-static-white transition hover:bg-primary-base/90 disabled:opacity-60"
                    >
                      Open the CRM record
                      <RiArrowRightLine className="size-3.5" />
                    </button>
                    <Link
                      href="/outreach/inbox"
                      className="rounded-lg bg-bg-white-0 px-3 py-1.5 text-label-sm text-text-strong-950 ring-1 ring-inset ring-stroke-soft-200 transition hover:bg-bg-weak-50"
                    >
                      Open the inbox
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 border-t border-stroke-soft-200 px-4 py-3 text-paragraph-xs text-text-soft-400">
                <span className="size-1 animate-pulse rounded-full bg-primary-base" />
                No one is at the desk. The thread keeps going.
              </div>
            )}
          </div>
        </div>
      </section>

      <p className="mt-3 flex items-center gap-1.5 text-paragraph-xs text-text-soft-400">
        <RiPlayFill className="size-3" />
        A replay of real rows in the {story.organization.name} workspace, from {story.events[0]?.label} to {clock(endMinute)}.
      </p>
    </div>
  );
}
