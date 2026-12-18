"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LanguagePaletteCopy } from "@/lib/i18n/types";
import { getLocaleMeta, localeFromPathname, localizedPath, type LocaleCode } from "@/lib/i18n/locales";
import styles from "./language-selector-dropdown.module.css";

// cobe and the palette are only needed after a click, never on first paint.
const LanguageSearchPalette = dynamic(
  () => import("./language-search-palette").then((mod) => mod.LanguageSearchPalette),
  { ssr: false },
);

/**
 * The public language trigger.
 *
 * The pill shows the current language and opens LanguageSearchPalette in a
 * portal. Picking another language is a full document load so <html lang dir>
 * follows the new page; picking the current one simply closes and refocuses
 * the trigger. On the hero instance only, ⌘K / Ctrl+K opens the palette.
 */
export function LanguageSelectorDropdown({
  currentLocale,
  label = "Language",
  closeLabel = "Close",
  paletteCopy,
  shortcut = false,
  className,
}: {
  currentLocale?: LocaleCode;
  /** Accessible label for the trigger and the dialog. */
  label?: string;
  /** Accessible label of the dialog's close button. */
  closeLabel?: string;
  paletteCopy: LanguagePaletteCopy;
  /** Open the palette with ⌘K / Ctrl+K. Use on one instance per page. */
  shortcut?: boolean;
  className?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const activeLocale = currentLocale ?? localeFromPathname(pathname ?? "/") ?? "fr";
  const selected = getLocaleMeta(activeLocale);

  const closePalette = useCallback(() => {
    setOpen(false);
    // preventScroll keeps the visitor's place on the page when the dialog closes.
    requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
  }, []);

  const selectLanguage = useCallback(
    (code: LocaleCode) => {
      if (code === activeLocale) {
        closePalette();
        return;
      }
      setOpen(false);
      window.location.assign(localizedPath(code));
    },
    [activeLocale, closePalette],
  );

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        if (open) closePalette();
        else setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut, open, closePalette]);

  return (
    <div className={cn(styles.root, className)} dir="ltr">
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${label} : ${selected.label}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (open) closePalette();
          else setOpen(true);
        }}
        className={styles.trigger}
      >
        <span aria-hidden="true" className={styles.flag}>
          {selected.flag}
        </span>
        <span className={cn(styles.label, "ls-label")} lang={selected.htmlLang} dir={selected.dir}>
          {selected.label}
        </span>
        <span className={cn(styles.code, "ls-code")} aria-hidden="true">
          {selected.code.toUpperCase()}
        </span>
        <ChevronDown
          className={cn(styles.chevron, open && styles.chevronOpen)}
          size={14}
          strokeWidth={2.2}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <LanguageSearchPalette
          value={activeLocale}
          onSelect={selectLanguage}
          onClose={closePalette}
          label={label}
          closeLabel={closeLabel}
          copy={paletteCopy}
        />
      ) : null}
    </div>
  );
}
