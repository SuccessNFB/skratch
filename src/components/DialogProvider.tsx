"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { RiLoader4Line } from "@remixicon/react";

const DialogHost = dynamic(() => import("@/components/DialogHost"), { ssr: false });

/**
 * Promise-based replacements for window.alert / confirm / prompt.
 *
 * Deliberately imperative. Nearly every call site is mid-flow inside an async
 * handler — `if (!window.confirm(...)) return;` — and converting each of those
 * into open/onConfirm state would turn a one-line guard into a state machine
 * per handler. An awaited promise keeps the control flow exactly as it reads,
 * while the thing on screen is ours rather than Chrome's.
 */
export type ConfirmOptions = {
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "error" for anything destructive — red button, warning icon. */
  variant?: "primary" | "error";
};

export type AlertOptions = {
  title: string;
  description?: React.ReactNode;
  closeLabel?: string;
  variant?: "info" | "error";
};

export type PromptOptions = {
  title: string;
  description?: React.ReactNode;
  label?: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  /** Allows submitting an empty string — used for clearing a description. */
  allowEmpty?: boolean;
};

export type DialogRequest =
  | { kind: "confirm"; options: ConfirmOptions; resolve: (v: boolean) => void }
  | { kind: "alert"; options: AlertOptions; resolve: (v: void) => void }
  | { kind: "prompt"; options: PromptOptions; resolve: (v: string | null) => void };

type DialogApi = {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  alert: (options: AlertOptions) => Promise<void>;
  prompt: (options: PromptOptions) => Promise<string | null>;
};

const DialogContext = React.createContext<DialogApi | null>(null);

export function useDialogs(): DialogApi {
  const api = React.useContext(DialogContext);
  if (!api) throw new Error("useDialogs must be used inside <DialogProvider>");
  return api;
}

export default function DialogProvider({ children }: { children: React.ReactNode }) {
  const [request, setRequest] = React.useState<DialogRequest | null>(null);
  const [value, setValue] = React.useState("");

  const api = React.useMemo<DialogApi>(
    () => ({
      confirm: (options) =>
        new Promise<boolean>((resolve) => setRequest({ kind: "confirm", options, resolve })),
      alert: (options) =>
        new Promise<void>((resolve) => setRequest({ kind: "alert", options, resolve })),
      prompt: (options) =>
        new Promise<string | null>((resolve) => {
          setValue(options.defaultValue ?? "");
          setRequest({ kind: "prompt", options, resolve });
        }),
    }),
    [],
  );

  /**
   * Settles the open request and clears it.
   *
   * Every exit path routes through here — the buttons, Escape, the overlay,
   * the corner X. A dismissal that failed to resolve would leave the caller's
   * await hanging forever, which is the one way this can be worse than the
   * native dialogs it replaces.
   */
  const settle = React.useCallback(
    (outcome: "confirm" | "dismiss") => {
      setRequest((current) => {
        if (!current) return null;
        if (current.kind === "confirm") current.resolve(outcome === "confirm");
        else if (current.kind === "alert") current.resolve();
        else current.resolve(outcome === "confirm" ? value : null);
        return null;
      });
    },
    [value],
  );

  return (
    <DialogContext.Provider value={api}>
      {children}
      {request && (
        <DialogHost
          request={request}
          value={value}
          onValueChange={setValue}
          onSettle={(outcome) => settle(outcome)}
        />
      )}
    </DialogContext.Provider>
  );
}

/** Re-exported so busy states in consumer dialogs share one spinner. */
export { RiLoader4Line as DialogSpinner };
