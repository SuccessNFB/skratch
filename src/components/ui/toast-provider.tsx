"use client";

import * as React from "react";
import { AlertToast, type AlertToastProps } from "./alert-toast";

type ToastVariant = NonNullable<AlertToastProps["variant"]>;
type ToastStyle = NonNullable<AlertToastProps["styleVariant"]>;

export type ToastInput = {
  title: string;
  description: string;
  variant?: ToastVariant;
  styleVariant?: ToastStyle;
  /** Milliseconds before the toast closes; 0 keeps it until the close button. */
  duration?: number;
};

type ToastItem = ToastInput & {
  id: string;
  variant: ToastVariant;
  styleVariant: ToastStyle;
  duration: number;
};

type ToastContextValue = {
  toast: (input: ToastInput) => string;
  dismiss: (id: string) => void;
};

const ToastContext = React.createContext<ToastContextValue | null>(null);

const MAX_TOASTS = 4;

function makeToastId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Mounts the toast host once for the whole product. Any client component can
 * call useToast().toast({...}) for the result of an action.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const timers = React.useRef(new Map<string, ReturnType<typeof setTimeout>>());
  // Identical feedback (a retrying request, two clicks) shows once, not in a stack.
  const recentKeys = React.useRef(new Map<string, number>());

  const dismiss = React.useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback(
    (input: ToastInput) => {
      const id = makeToastId();
      const item: ToastItem = {
        ...input,
        id,
        variant: input.variant ?? "info",
        styleVariant: input.styleVariant ?? "default",
        // An error stays until the reader closes it; a success confirms and goes.
        duration: input.duration ?? (input.variant === "error" ? 0 : 6000),
      };

      const key = `${item.variant}\u0000${item.title}\u0000${item.description}`;
      const now = Date.now();
      const lastShown = recentKeys.current.get(key);
      if (lastShown !== undefined && now - lastShown < 5000) return "";
      recentKeys.current.set(key, now);
      if (recentKeys.current.size > 50) {
        for (const [oldKey, shownAt] of recentKeys.current) {
          if (shownAt < now - 5000) recentKeys.current.delete(oldKey);
        }
      }

      setToasts((current) => {
        const next = [...current, item];
        if (next.length > MAX_TOASTS) {
          const dropped = next.splice(0, next.length - MAX_TOASTS);
          for (const old of dropped) {
            const timer = timers.current.get(old.id);
            if (timer) clearTimeout(timer);
            timers.current.delete(old.id);
          }
        }
        return next;
      });
      if (item.duration > 0) {
        timers.current.set(
          id,
          setTimeout(() => dismiss(id), item.duration),
        );
      }
      return id;
    },
    [dismiss],
  );

  React.useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const timer of activeTimers.values()) clearTimeout(timer);
      activeTimers.clear();
    };
  }, []);

  const value = React.useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 top-20 z-[200] flex max-h-[calc(100dvh-6rem)] flex-col items-end gap-2 overflow-y-auto sm:inset-x-auto sm:right-6 sm:w-[24rem]"
        data-toast-viewport
      >
        {toasts.map((item) => (
          <AlertToast
            key={item.id}
            variant={item.variant}
            styleVariant={item.styleVariant}
            title={item.title}
            description={item.description}
            onClose={() => dismiss(item.id)}
            className="pointer-events-auto"
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = React.useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}
