"use client";

import { useEffect } from "react";
import type { NavBadges } from "@/components/nav/navConfig";
import {
  NOTIFICATIONS_CHANGED_EVENT,
  notificationPermission,
  readNotificationsEnabled,
  setAppBadge,
  showDeviceNotification,
} from "@/lib/notifications/device";
import { summarizeChanges } from "@/lib/notifications/summary";

const POLL_MS = 60_000;

async function loadBadges(): Promise<NavBadges | null> {
  try {
    // "Due today" is the person's own day, as the sidebar counts it.
    const now = new Date();
    const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const response = await fetch(`/api/nav/badges?dayEnd=${encodeURIComponent(dayEnd.toISOString())}`, { cache: "no-store" });
    return response.ok ? ((await response.json()) as NavBadges) : null;
  } catch {
    return null;
  }
}

/**
 * Mounted once in the app frame. When device notifications are on, it polls
 * the same counts as the sidebar and shows a system notification for a rise
 * while this window is not the one being used: a draft ICEKEY wrote, a new
 * action, a follow-up. The first poll only seeds the baseline, so turning the
 * feature on never announces the backlog. Also keeps the app-icon badge.
 */
export function DeviceNotifications() {
  useEffect(() => {
    let previous: NavBadges | null = null;
    let lastBadge: number | null = null;
    let disposed = false;

    const showBadge = (value: number) => {
      if (value === lastBadge) return;
      lastBadge = value;
      setAppBadge(value);
    };

    const tick = async () => {
      if (disposed) return;
      if (!readNotificationsEnabled() || notificationPermission() !== "granted") {
        previous = null;
        showBadge(0);
        return;
      }
      const next = await loadBadges();
      if (!next || disposed) return;
      showBadge(next.actionRequired);
      if (!previous) {
        previous = next;
        return;
      }
      const message = summarizeChanges(previous, next);
      previous = next;
      // In the app, the sidebar counter is enough: notify only when this window is not the one in use.
      if (message && !document.hasFocus()) {
        void showDeviceNotification(message.title, message.body, { href: message.href });
      }
    };

    void tick();
    const timer = window.setInterval(() => void tick(), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
    };
    // Turning notifications on (or off) starts over: the backlog is not news.
    const onChanged = () => {
      previous = null;
      void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, onChanged);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, onChanged);
      if (lastBadge) setAppBadge(0);
    };
  }, []);

  return null;
}
