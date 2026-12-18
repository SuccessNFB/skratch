"use client";

import { useSyncExternalStore } from "react";
import { RiCheckLine, RiNotification3Line, RiSendPlaneLine } from "@remixicon/react";

import * as Dropdown from "@/components/alignui/dropdown";
import { useToast } from "@/components/ui/toast-provider";
import { cn } from "@/utils/cn";
import {
  NOTIFICATIONS_CHANGED_EVENT,
  askNotificationPermission,
  notificationPermission,
  notificationsSupported,
  readNotificationsEnabled,
  setNotificationsEnabled,
  showDeviceNotification,
  type DevicePermission,
} from "@/lib/notifications/device";

/** Permission and preference live in the browser: read them as an external store. */
function subscribe(listener: () => void): () => void {
  window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, listener);
  window.addEventListener("focus", listener);
  document.addEventListener("visibilitychange", listener);
  return () => {
    window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, listener);
    window.removeEventListener("focus", listener);
    document.removeEventListener("visibilitychange", listener);
  };
}

const snapshot = () => `${notificationPermission()}|${readNotificationsEnabled() ? "on" : "off"}`;
const serverSnapshot = () => "unsupported|off";
const refresh = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));

/**
 * The sidebar's Notifications row: on/off, the permission state, and a test.
 * The notification itself comes from DeviceNotifications, mounted in the app
 * frame; this only sets the preference and asks the browser once, on a click.
 */
export function DeviceNotificationsMenu({ collapsed, compact }: { collapsed: boolean; compact?: boolean }) {
  const { toast } = useToast();
  const state = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const [permissionValue, stored] = state.split("|");
  const permission = permissionValue as DevicePermission;
  // Stored "on" is not enough: a permission reset in the browser must show as off.
  const on = permission === "granted" && stored === "on";

  const toggle = async () => {
    if (on) {
      setNotificationsEnabled(false);
      toast({ variant: "info", title: "Device notifications off", description: "Updates stay in the app." });
      return;
    }
    const result = await askNotificationPermission();
    // Writing (even "off") repaints the new permission state.
    setNotificationsEnabled(result === "granted");
    if (result === "granted") {
      toast({ variant: "success", title: "Device notifications on", description: "New actions and replies can now reach this computer." });
    } else {
      toast({
        variant: "warning",
        title: "Notifications are not enabled",
        description: result === "denied" ? "Allow notifications for this site in your browser settings." : "Your browser did not grant permission.",
        duration: 0,
      });
    }
  };

  const test = async () => {
    const sent = await showDeviceNotification("ICEKEY", "Device notifications work here.", { tag: "agentsdr-test" });
    if (sent) {
      toast({ variant: "success", title: "Test notification sent", description: "Check your system notifications." });
    } else {
      toast({ variant: "warning", title: "Test notification not sent", description: "Allow notifications for this site and try again.", duration: 0 });
    }
  };

  const status = !notificationsSupported()
    ? "This browser cannot show device notifications."
    : permission === "denied"
      ? "Blocked. Allow notifications for this site in the browser."
      : on
        ? "On. Works while the app is open, even in the background."
        : "Off. The browser asks once when you turn them on.";

  return (
    <Dropdown.Root onOpenChange={(open) => open && refresh()}>
      <Dropdown.Trigger asChild>
        <button
          type="button"
          aria-label="Notifications"
          className={cn(
            "flex w-full items-center gap-2.5 rounded-lg text-label-sm outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary-base",
            "text-text-sub-600 hover:bg-bg-weak-50 hover:text-text-strong-950",
            collapsed ? "h-9 justify-center" : compact ? "h-8 px-2 text-paragraph-sm" : "h-9 px-2",
          )}
        >
          <span className="relative flex shrink-0">
            <RiNotification3Line className={cn("shrink-0 text-text-soft-400", compact ? "size-4" : "size-[18px]")} />
            {on && <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-success-base" aria-hidden="true" />}
          </span>
          {!collapsed && <span className="min-w-0 flex-1 truncate text-left">Notifications</span>}
        </button>
      </Dropdown.Trigger>
      <Dropdown.Content side={collapsed ? "right" : "top"} align={collapsed ? "end" : "start"} className="w-72">
        <div className="px-2 pb-1.5 pt-1">
          <p className="text-label-sm text-text-strong-950">Device notifications</p>
          <p className="mt-0.5 text-paragraph-xs text-text-soft-400">
            New actions and replies ICEKEY prepared. On this computer, or an Android phone in Chrome, while the app is
            open. Not shown while this window is the one you use.
          </p>
        </div>
        <Dropdown.Item onSelect={() => void toggle()}>
          <Dropdown.ItemIcon as={on ? RiCheckLine : RiNotification3Line} />
          <span className="flex-1">{on ? "Turn off" : "Turn on"}</span>
        </Dropdown.Item>
        <Dropdown.Item disabled={!on} onSelect={() => void test()}>
          <Dropdown.ItemIcon as={RiSendPlaneLine} />
          Send a test
        </Dropdown.Item>
        <Dropdown.Separator />
        <p className="px-2 pb-1 pt-1 text-paragraph-xs text-text-soft-400">{status}</p>
      </Dropdown.Content>
    </Dropdown.Root>
  );
}
