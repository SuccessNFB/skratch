import type { ComponentType } from "react";
import BR from "country-flag-icons/react/3x2/BR";
import CN from "country-flag-icons/react/3x2/CN";
import DE from "country-flag-icons/react/3x2/DE";
import ES from "country-flag-icons/react/3x2/ES";
import FR from "country-flag-icons/react/3x2/FR";
import ID from "country-flag-icons/react/3x2/ID";
import IR from "country-flag-icons/react/3x2/IR";
import JP from "country-flag-icons/react/3x2/JP";
import KR from "country-flag-icons/react/3x2/KR";
import RU from "country-flag-icons/react/3x2/RU";
import TR from "country-flag-icons/react/3x2/TR";
import TW from "country-flag-icons/react/3x2/TW";
import US from "country-flag-icons/react/3x2/US";

type FlagComponent = ComponentType<{ className?: string }>;

// Only the 13 flags the language selector needs, so the landing page does not
// ship the whole country-flag-icons catalogue.
const FLAG_COMPONENTS: Record<string, FlagComponent> = {
  BR,
  CN,
  DE,
  ES,
  FR,
  ID,
  IR,
  JP,
  KR,
  RU,
  TR,
  TW,
  US,
};

/** SVG flag for a language's representative country, with a code fallback. */
export function LanguageFlag({ code, className }: { code: string; className?: string }) {
  const key = code.toUpperCase();
  const Flag = FLAG_COMPONENTS[key];
  if (!Flag) {
    return (
      <span
        aria-hidden
        className={[
          "inline-flex items-center justify-center rounded-[2px] bg-[#f4f1ea] text-[8px] font-semibold text-[#6b6862]",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {key}
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={["inline-flex shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10", className]
        .filter(Boolean)
        .join(" ")}
    >
      <Flag className="h-full w-full" />
    </span>
  );
}
