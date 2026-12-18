"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import createGlobe from "cobe";
import type { Globe } from "cobe";
import { Check, Clock3, Globe2, Search, X } from "lucide-react";
import type { LanguagePaletteCopy, LanguageRegion } from "@/lib/i18n/types";
import {
  LANGUAGE_OPTIONS,
  LANGUAGE_REGIONS,
  searchLanguageOptions,
  type LanguageOption,
} from "@/lib/i18n/languageOptions";
import { getLocaleMeta, type LocaleCode } from "@/lib/i18n/locales";
import { LanguageFlag } from "./language-flag";

/**
 * Language search palette: the country-palette layout adapted to the site's
 * 13 languages. Search in any script, filter by region, preview the language
 * on a small turning globe (with a flag fallback when WebGL is unavailable),
 * and pick with the mouse or the keyboard.
 *
 * It is rendered in a portal by LanguageSelectorDropdown. The panel stays LTR
 * so its grid and controls do not mirror on /fa; native names keep their own
 * direction.
 */

type LatLng = [number, number];
type GlobeLive = {
  phi: number;
  theta: number;
  targetPhi: number;
  targetTheta: number;
  location: LatLng | null;
  reduced: boolean;
  settled: boolean;
};

const GLIDE_PER_SECOND = 6.5;
const CLOCK_MS = 30_000;
const KBD =
  "rounded border border-[#e7e4dd] bg-[#f4f1ea] px-1.5 py-0.5 font-mono text-[10px] text-[#6b6862]";

function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

// Solving cobe's rotation for a centred point: phi = 3π/2 − λ and theta = φ.
function anglesFor([lat, lng]: LatLng) {
  return {
    phi: (3 * Math.PI) / 2 - (lng * Math.PI) / 180,
    theta: (lat * Math.PI) / 180,
  };
}

function shortestTurn(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

function clockFor(timeZone: string, at: Date, locale: string) {
  try {
    const time = new Intl.DateTimeFormat(locale, { timeZone, hour: "2-digit", minute: "2-digit" }).format(at);
    const parts = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortOffset" }).formatToParts(at);
    const offset = parts.find((part) => part.type === "timeZoneName")?.value ?? "";
    return { time, offset };
  } catch {
    return null;
  }
}

function LanguageGlobe({
  option,
  locale,
  now,
  copy,
}: {
  option: LanguageOption;
  locale: LocaleCode;
  now: number;
  copy: LanguagePaletteCopy;
}) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const canvasHostRef = React.useRef<HTMLDivElement>(null);
  const globeRef = React.useRef<Globe | null>(null);
  const kickRef = React.useRef<() => void>(() => {});
  const live = React.useRef<GlobeLive>({
    phi: 0,
    theta: 0.3,
    targetPhi: 0,
    targetTheta: 0.3,
    location: null,
    reduced: false,
    settled: true,
  });
  const [state, setState] = React.useState<"pending" | "ready" | "unavailable">("pending");
  const [size, setSize] = React.useState(0);
  const location = option.coordinates;
  const meta = getLocaleMeta(locale);
  const clock = now > 0 ? clockFor(option.timeZone, new Date(now), meta.numberLocale) : null;

  React.useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const measure = () => setSize(Math.floor(Math.min(host.clientWidth, host.clientHeight)));
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    const frame = requestAnimationFrame(measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  React.useEffect(() => {
    const host = canvasHostRef.current;
    if (!host || size === 0) return;

    const s = live.current;
    s.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (s.location) {
      const start = anglesFor(s.location);
      s.phi = start.phi;
      s.theta = start.theta;
      s.targetPhi = start.phi;
      s.targetTheta = start.theta;
    }

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "width:100%;height:100%;display:block";
    host.replaceChildren(canvas);
    let cancelled = false;

    let globe: Globe;
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        width: size,
        height: size,
        phi: s.phi,
        theta: s.theta,
        dark: 0,
        diffuse: 1.1,
        mapSamples: 14000,
        mapBrightness: 4,
        shading: 1,
        baseColor: [0.97, 0.94, 0.88],
        mapColor: [0.34, 0.3, 0.25],
        markerColor: [0.91, 0.42, 0.08],
        glowColor: [1, 0.98, 0.94],
        markers: s.location ? [{ location: s.location, size: 0.07 }] : [],
      });
    } catch {
      queueMicrotask(() => {
        if (!cancelled) setState("unavailable");
      });
      return;
    }
    const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) {
      globe.destroy();
      queueMicrotask(() => {
        if (!cancelled) setState("unavailable");
      });
      return;
    }

    globeRef.current = globe;
    let raf = 0;
    let last = 0;

    const frame = (time: number) => {
      raf = 0;
      const dt = last ? Math.min((time - last) / 1000, 0.1) : 1 / 60;
      last = time;
      const turn = shortestTurn(s.phi, s.targetPhi);
      const tilt = s.targetTheta - s.theta;
      if (s.reduced || (Math.abs(turn) < 0.002 && Math.abs(tilt) < 0.002)) {
        s.phi = s.targetPhi;
        s.theta = s.targetTheta;
        s.settled = true;
      } else {
        const step = 1 - Math.exp(-dt * GLIDE_PER_SECOND);
        s.phi += turn * step;
        s.theta += tilt * step;
        s.settled = false;
      }
      globe.update({ phi: s.phi, theta: s.theta });
      if (!s.settled && !document.hidden) raf = requestAnimationFrame(frame);
      else last = 0;
    };

    kickRef.current = () => {
      if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
    };
    kickRef.current();
    queueMicrotask(() => {
      if (!cancelled) setState("ready");
    });

    const onLost = (event: Event) => {
      event.preventDefault();
      setState("unavailable");
    };
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener("webglcontextlost", onLost);
      kickRef.current = () => {};
      globe.destroy();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      globeRef.current = null;
      host.replaceChildren();
    };
  }, [size]);

  React.useEffect(() => {
    const s = live.current;
    s.location = location;
    const target = anglesFor(location);
    s.targetPhi = s.phi + shortestTurn(s.phi, target.phi);
    s.targetTheta = target.theta;
    s.settled = false;
    globeRef.current?.update({ markers: [{ location, size: 0.07 }] });
    kickRef.current();
  }, [location]);

  return (
    <div
      data-slot="language-preview"
      data-preview-code={option.code}
      className="flex min-w-0 items-center gap-3 border-b border-[#e7e4dd] px-4 py-3 sm:col-start-2 sm:row-span-4 sm:row-start-1 sm:flex-col sm:items-stretch sm:gap-4 sm:border-b-0 sm:border-l sm:bg-[#faf7f1] sm:px-5 sm:py-6"
    >
      <div
        ref={hostRef}
        data-globe-state={state}
        className="relative size-[84px] shrink-0 sm:mx-auto sm:size-[176px]"
      >
        <div aria-hidden className="absolute inset-[8%] rounded-full bg-[#f1ece3] ring-1 ring-[#e7e4dd]" />
        <div
          ref={canvasHostRef}
          className={cx(
            "absolute inset-0 transition-opacity duration-300",
            state === "ready" ? "opacity-100" : "opacity-0",
          )}
        />
        {state === "unavailable" && (
          <div className="absolute inset-0 flex items-center justify-center">
            <LanguageFlag code={option.country} className="h-11 w-[66px] shadow-md sm:h-16 sm:w-24" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1.5 sm:flex-none sm:space-y-3">
        <div className="flex min-w-0 items-center gap-2">
          <LanguageFlag code={option.country} className="hidden h-4 w-6 sm:inline-flex" />
          <span
            className="truncate text-sm font-semibold sm:text-base"
            lang={getLocaleMeta(option.code).htmlLang}
            dir="auto"
          >
            {option.name}
          </span>
        </div>
        <p className="truncate text-xs text-[#6b6862] sm:text-sm" lang="en" dir="ltr">
          {option.englishName}
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#6b6862] sm:text-[11px]">
          <span className="rounded-md border border-[#e7e4dd] bg-white/70 px-1.5 py-0.5 font-mono">
            {option.code.toUpperCase()}
          </span>
          <span className="rounded-md border border-[#e7e4dd] bg-white/70 px-1.5 py-0.5">
            {copy.regions[option.region]}
          </span>
        </div>
        {clock && (
          <p className="flex items-center gap-1.5 text-[11px] tabular-nums text-[#6b6862] sm:text-xs">
            <Clock3 className="size-3.5 shrink-0" aria-hidden />
            <span>
              <span className="text-[#151515]">{clock.time}</span> · {clock.offset}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

export interface LanguageSearchPaletteProps {
  value: LocaleCode;
  onSelect: (code: LocaleCode) => void;
  onClose: () => void;
  /** Dialog title / accessible name, e.g. "Changer de langue". */
  label: string;
  closeLabel: string;
  copy: LanguagePaletteCopy;
  options?: readonly LanguageOption[];
}

export function LanguageSearchPalette({
  value,
  onSelect,
  onClose,
  label,
  closeLabel,
  copy,
  options = LANGUAGE_OPTIONS,
}: LanguageSearchPaletteProps) {
  const items = options;
  const meta = getLocaleMeta(value);
  const activeOption = items.find((option) => option.code === value) ?? items[0]!;
  const [query, setQuery] = React.useState("");
  const [region, setRegion] = React.useState<LanguageRegion | null>(null);
  const [highlighted, setHighlighted] = React.useState(() =>
    Math.max(0, items.findIndex((option) => option.code === value)),
  );
  const [scrollReset, setScrollReset] = React.useState(0);
  const [now, setNow] = React.useState(() => Date.now());
  const id = React.useId();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  const counts = React.useMemo(() => {
    const table: Partial<Record<LanguageRegion, number>> = {};
    for (const option of items) table[option.region] = (table[option.region] ?? 0) + 1;
    return table;
  }, [items]);

  const rows = React.useMemo(() => {
    const found = searchLanguageOptions(query, items);
    return region ? found.filter((option) => option.region === region) : found;
  }, [query, region, items]);

  const highlightedOption = rows[highlighted];
  const focusOption = highlightedOption ?? activeOption;

  React.useEffect(() => {
    // The global `overflow-x: clip` on <html> stops body overflow from locking
    // the viewport, so lock both elements and restore their inline values.
    const root = document.documentElement;
    const rootOverflow = root.style.overflow;
    const bodyOverflow = document.body.style.overflow;
    root.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    const timer = window.setInterval(() => setNow(Date.now()), CLOCK_MS);
    inputRef.current?.focus({ preventScroll: true });
    return () => {
      window.clearInterval(timer);
      root.style.overflow = rootOverflow;
      document.body.style.overflow = bodyOverflow;
    };
  }, []);

  React.useEffect(() => {
    // Scroll only the list. A window-level scrollIntoView() on an item in this
    // fixed dialog can also scroll the page behind it.
    const list = listRef.current;
    const item = list?.querySelector(`[data-index="${highlighted}"]`) as HTMLElement | null;
    if (!list || !item) return;
    const listRect = list.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    if (itemRect.top < listRect.top) list.scrollTop -= listRect.top - itemRect.top;
    else if (itemRect.bottom > listRect.bottom) list.scrollTop += itemRect.bottom - listRect.bottom;
  }, [highlighted, scrollReset]);

  React.useEffect(() => {
    // Listen on the document: a click on a non-focusable area of the dialog
    // (preview, section heading, footer) moves focus to <body>, and Escape or
    // Tab must still close the dialog and keep focus trapped inside it.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll("input, button")) as HTMLElement[];
      const enabled = focusable.filter((element) => !element.hasAttribute("disabled") && element.offsetParent !== null);
      if (enabled.length === 0) return;
      const active = document.activeElement as HTMLElement | null;
      const position = active ? enabled.indexOf(active) : -1;
      let next: number;
      if (position === -1) next = event.shiftKey ? enabled.length - 1 : 0;
      else if (event.shiftKey) next = position <= 0 ? enabled.length - 1 : position - 1;
      else next = position === enabled.length - 1 ? 0 : position + 1;
      event.preventDefault();
      enabled[next]?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  const resultCount = rows.length;
  const formattedCount = new Intl.NumberFormat(meta.numberLocale).format(resultCount);
  const summary = (resultCount === 1 ? copy.countOne : copy.countMany).replace("{n}", formattedCount);

  const changeQuery = (next: string) => {
    setQuery(next);
    setHighlighted(0);
    setScrollReset((count) => count + 1);
  };

  const changeRegion = (next: LanguageRegion | null) => {
    setRegion(next);
    setHighlighted(0);
    setScrollReset((count) => count + 1);
    inputRef.current?.focus({ preventScroll: true });
  };

  const choose = (option: LanguageOption) => {
    onSelect(option.code);
  };

  const onInputKeyDown: React.ComponentProps<"input">["onKeyDown"] = (event) => {
    // Let the IME keep Enter, Escape and arrows while composing (zh, ja, ko).
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setHighlighted((index) => Math.min(index + 1, Math.max(0, rows.length - 1)));
        break;
      case "ArrowUp":
        event.preventDefault();
        setHighlighted((index) => Math.max(index - 1, 0));
        break;
      case "Home":
        event.preventDefault();
        setHighlighted(0);
        break;
      case "End":
        event.preventDefault();
        setHighlighted(Math.max(0, rows.length - 1));
        break;
      case "Enter": {
        if (!rows[highlighted]) break;
        event.preventDefault();
        choose(rows[highlighted] as LanguageOption);
        break;
      }
    }
  };

  const optionId = (index: number) => `${id}-option-${index}`;
  const listId = `${id}-listbox`;
  const sectionLabel = region ? copy.regions[region] : copy.all;

  return createPortal(
    <div
      dir="ltr"
      className="fixed inset-0 z-[100] flex touch-none items-start justify-center overscroll-none px-3 pt-[max(0.75rem,5svh)] sm:px-4"
      data-slot="language-search-overlay"
    >
      <div
        className="absolute inset-0 animate-fade-in bg-[#1a140d]/45 backdrop-blur-sm"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        data-slot="language-search-panel"
        className="relative grid h-[min(640px,calc(100svh-1.5rem-max(0.75rem,5svh)))] w-full max-w-[720px] animate-fade-in grid-cols-1 grid-rows-[auto_auto_auto_minmax(0,1fr)_auto] overflow-hidden rounded-2xl border border-[#e7e4dd] bg-[#fffdfa] text-[#151515] shadow-[0_30px_80px_-20px_rgba(30,22,12,0.5)] sm:h-[min(540px,calc(100svh-2rem))] sm:grid-cols-[minmax(0,1fr)_240px] sm:grid-rows-[auto_auto_minmax(0,1fr)_auto]"
      >
        <div className="border-b border-[#e7e4dd] sm:col-start-1 sm:row-start-1">
          <div className="flex items-center px-4">
            <Search className="size-5 shrink-0 text-[#6b6862]" aria-hidden />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label={copy.searchPlaceholder}
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={rows[highlighted] ? optionId(highlighted) : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck={false}
              dir="auto"
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder={copy.searchPlaceholder}
              className="min-w-0 flex-1 bg-transparent px-3 py-4 text-base outline-none placeholder:text-[#6b6862] sm:text-sm"
            />
            {query ? (
              <button
                type="button"
                aria-label={copy.clear}
                onClick={() => {
                  changeQuery("");
                  inputRef.current?.focus({ preventScroll: true });
                }}
                className="rounded-lg p-1.5 text-[#6b6862] transition-colors hover:bg-[#f4f1ea] hover:text-[#151515] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : (
              <button
                type="button"
                aria-label={closeLabel}
                onClick={onClose}
                className="rounded-md border border-[#e7e4dd] bg-[#f4f1ea] px-2 py-1 font-mono text-[10px] text-[#6b6862] transition-colors hover:text-[#151515] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]"
              >
                esc
              </button>
            )}
          </div>
        </div>

        <LanguageGlobe option={focusOption} locale={value} now={now} copy={copy} />

        <div className="flex min-w-0 items-center gap-2 border-b border-[#e7e4dd] px-3 py-2 sm:col-start-1 sm:row-start-2">
          <div
            role="group"
            aria-label={copy.regionsLabel}
            className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]"
          >
            {[null, ...LANGUAGE_REGIONS].map((name) => {
              const active = region === name;
              const count = name ? counts[name] ?? 0 : items.length;
              if (name && count === 0) return null;
              return (
                <button
                  key={name ?? "all"}
                  type="button"
                  data-region={name ?? "All"}
                  aria-pressed={active}
                  onClick={() => changeRegion(name)}
                  className={cx(
                    "shrink-0 rounded-full border px-2.5 py-1 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]",
                    active
                      ? "border-[#151515] bg-[#151515] text-white"
                      : "border-[#e7e4dd] text-[#6b6862] hover:bg-[#f4f1ea] hover:text-[#151515]",
                  )}
                >
                  {name ? copy.regions[name] : copy.all}{" "}
                  <span className={cx("tabular-nums", active ? "opacity-80" : "opacity-60")}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={copy.languagesLabel}
          className="min-h-0 touch-pan-y overflow-y-auto overscroll-contain p-2 sm:col-start-1 sm:row-start-3"
        >
          {rows.length > 0 ? (
            <>
              {!query.trim() && (
                <div
                  role="presentation"
                  className="px-3 pb-1 pt-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[#6b6862]"
                >
                  {sectionLabel}
                </div>
              )}
              {rows.map((option, index) => {
                const isSelected = option.code === value;
                const isActive = highlighted === index;
                return (
                  <div
                    key={option.code}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isSelected}
                    data-index={index}
                    data-code={option.code}
                    data-active={isActive || undefined}
                    onPointerMove={() => {
                      if (!isActive) setHighlighted(index);
                    }}
                    onClick={() => choose(option)}
                    className={cx(
                      "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                      isActive ? "bg-[#fff1df] text-[#151515]" : "text-[#35332e]",
                      isSelected && !isActive && "bg-[#fff8ef]",
                    )}
                  >
                    <LanguageFlag code={option.country} className="h-3.5 w-[21px]" />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
                      <span
                        className="truncate text-left font-medium"
                        lang={getLocaleMeta(option.code).htmlLang}
                        dir="auto"
                      >
                        {option.name}
                      </span>
                      <span className="truncate text-[11px] text-[#6b6862] sm:text-xs" lang="en" dir="ltr">
                        {option.englishName}
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-[#6b6862]">{option.code}</span>
                    {isSelected && <Check className="size-4 shrink-0 text-[#e8791e]" aria-hidden />}
                  </div>
                );
              })}
            </>
          ) : (
            <div className="py-10 text-center sm:py-12">
              <Globe2 className="mx-auto mb-3 size-10 text-[#b8b0a3]" aria-hidden />
              <p className="text-sm text-[#6b6862]" dir="auto">
                {copy.noResults}
              </p>
              <p className="mt-1 text-xs text-[#8a847a]" dir="auto">
                {copy.noResultsHint}
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#e7e4dd] px-4 py-2 text-[11px] text-[#6b6862] sm:col-start-1 sm:row-start-4">
          <span aria-live="polite" className="flex items-center gap-1.5">
            <Globe2 className="size-3.5" aria-hidden />
            {summary}
          </span>
          <span aria-hidden="true" className="flex items-center gap-2">
            <span className="hidden sm:inline">
              <kbd className={KBD}>↑↓</kbd>
            </span>
            <kbd className={KBD}>↵</kbd>
            <span className="hidden sm:inline">
              <kbd className={KBD}>esc</kbd>
            </span>
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
