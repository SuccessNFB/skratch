"use client";

import { RiAlertLine, RiErrorWarningLine, RiInformationLine } from "@remixicon/react";

import * as Button from "@/components/alignui/button";
import * as Input from "@/components/alignui/input";
import * as Modal from "@/components/alignui/modal";
import type { DialogRequest } from "@/components/DialogProvider";

/**
 * Modal host for DialogProvider. Loaded on demand the first time a confirm,
 * alert or prompt opens, so the AlignUI modal and its inputs stay out of the
 * initial JS of every page.
 */
export default function DialogHost({
  request,
  value,
  onValueChange,
  onSettle,
}: {
  request: NonNullable<DialogRequest>;
  value: string;
  onValueChange: (value: string) => void;
  onSettle: (outcome: "confirm" | "dismiss") => void;
}) {
  const options = request.options;
  const isDestructive = request.kind === "confirm" && request.options.variant === "error";
  const isErrorAlert = request.kind === "alert" && request.options.variant === "error";
  const submitDisabled = request.kind === "prompt" && !request.options.allowEmpty && !value.trim();

  return (
    <Modal.Root
      open
      onOpenChange={(open) => {
        if (!open) onSettle("dismiss");
      }}
    >
      <Modal.Content size="max-w-[420px]">
        <Modal.Header
          icon={
            isDestructive || isErrorAlert
              ? isDestructive
                ? RiAlertLine
                : RiErrorWarningLine
              : request.kind === "alert"
                ? RiInformationLine
                : undefined
          }
        >
          <Modal.Title>{options.title}</Modal.Title>
          {options.description && <Modal.Description>{options.description}</Modal.Description>}
        </Modal.Header>

        {request.kind === "prompt" && (
          <div className="px-5 pt-4">
            {request.options.label && (
              <label
                htmlFor="dialog-prompt-input"
                className="mb-1.5 block text-subheading-2xs uppercase tracking-wide text-text-soft-400"
              >
                {request.options.label}
              </label>
            )}
            <Input.Root size="medium">
              <Input.Wrapper>
                <Input.Input
                  id="dialog-prompt-input"
                  autoFocus
                  value={value}
                  placeholder={request.options.placeholder}
                  onChange={(event) => onValueChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !submitDisabled) {
                      event.preventDefault();
                      onSettle("confirm");
                    }
                  }}
                />
              </Input.Wrapper>
            </Input.Root>
          </div>
        )}

        <Modal.Footer className="mt-5 border-t-0 pt-0">
          {request.kind !== "alert" && (
            <Button.Root
              variant="neutral"
              mode="stroke"
              size="small"
              onClick={() => onSettle("dismiss")}
            >
              {request.kind === "confirm"
                ? (request.options.cancelLabel ?? "Cancel")
                : "Cancel"}
            </Button.Root>
          )}
          <Button.Root
            variant={isDestructive ? "error" : "primary"}
            mode="filled"
            size="small"
            autoFocus={request.kind !== "prompt"}
            disabled={submitDisabled}
            onClick={() => onSettle("confirm")}
          >
            {request.kind === "confirm"
              ? (request.options.confirmLabel ?? "Confirm")
              : request.kind === "prompt"
                ? (request.options.confirmLabel ?? "Save")
                : (request.options.closeLabel ?? "OK")}
          </Button.Root>
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  );
}
