"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { RiAlertLine, RiCheckboxCircleLine, RiCloseLine, RiErrorWarningLine, RiInformationLine } from "@remixicon/react";
import { cn } from "@/utils/cn";

/**
 * Alert toast: the product-wide transient feedback surface.
 *
 * Use it for the result of an action (saved, sent, moved, failed), never for
 * form validation: those errors stay next to the field that caused them.
 */
const alertToastVariants = cva(
  "relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-xl p-3.5 text-left shadow-regular-md",
  {
    variants: {
      variant: {
        success: "",
        warning: "",
        info: "",
        error: "",
      },
      styleVariant: {
        default: "ring-1 ring-inset",
        filled: "",
      },
    },
    compoundVariants: [
      {
        variant: "success",
        styleVariant: "default",
        className: "bg-success-lighter text-success-dark ring-success-light",
      },
      {
        variant: "warning",
        styleVariant: "default",
        className: "bg-warning-lighter text-warning-dark ring-warning-light",
      },
      {
        variant: "info",
        styleVariant: "default",
        className: "bg-information-lighter text-information-dark ring-information-light",
      },
      {
        variant: "error",
        styleVariant: "default",
        className: "bg-error-lighter text-error-dark ring-error-light",
      },
      {
        variant: "success",
        styleVariant: "filled",
        className: "bg-success-dark text-static-white dark:bg-success-base dark:text-static-black",
      },
      {
        variant: "warning",
        styleVariant: "filled",
        className: "bg-warning-dark text-static-white dark:bg-warning-base dark:text-static-black",
      },
      {
        variant: "info",
        styleVariant: "filled",
        className: "bg-information-dark text-static-white dark:bg-information-base dark:text-static-black",
      },
      {
        variant: "error",
        styleVariant: "filled",
        className: "bg-error-dark text-static-white dark:bg-error-base dark:text-static-white",
      },
    ],
    defaultVariants: {
      variant: "info",
      styleVariant: "default",
    },
  },
);

const iconMap = {
  success: RiCheckboxCircleLine,
  warning: RiAlertLine,
  info: RiInformationLine,
  error: RiErrorWarningLine,
} as const;

const defaultIconColors = {
  success: "text-success-base",
  warning: "text-warning-base",
  info: "text-information-base",
  error: "text-error-base",
} as const;

export interface AlertToastProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "ref">,
    VariantProps<typeof alertToastVariants> {
  /** The title of the alert. */
  title: string;
  /** A more detailed description for the alert. */
  description: string;
  /** Called when the alert is dismissed. */
  onClose: () => void;
  /** Optional class name for the close button. */
  closeClassName?: string;
}

const AlertToast = React.forwardRef<HTMLDivElement, AlertToastProps>(
  (
    {
      className,
      closeClassName,
      variant: variantProp,
      styleVariant: styleVariantProp,
      title,
      description,
      onClose,
      ...props
    },
    ref,
  ) => {
    const variant = variantProp ?? "info";
    const styleVariant = styleVariantProp ?? "default";
    const Icon = iconMap[variant];

    return (
      <div
        ref={ref}
        role={variant === "error" ? "alert" : "status"}
        aria-atomic="true"
        className={cn(
          alertToastVariants({ variant, styleVariant }),
          "animate-in fade-in slide-in-from-top-2 duration-200 motion-reduce:animate-none",
          className,
        )}
        {...props}
      >
        <Icon
          className={cn(
            "mt-0.5 size-5 shrink-0",
            styleVariant === "default" ? defaultIconColors[variant] : "text-current",
          )}
          aria-hidden="true"
        />

        <div className="min-w-0 flex-1 break-words">
          <p className="text-label-sm font-semibold">{title}</p>
          <p className="mt-0.5 text-paragraph-sm opacity-90">{description}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className={cn(
            "shrink-0 rounded-full p-1 text-current opacity-80 transition hover:bg-black/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
            closeClassName,
          )}
        >
          <RiCloseLine className="size-4" aria-hidden="true" />
        </button>
      </div>
    );
  },
);

AlertToast.displayName = "AlertToast";

export { AlertToast, alertToastVariants };
