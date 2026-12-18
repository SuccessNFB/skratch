"use client";

import { RiExternalLinkLine } from "@remixicon/react";
import { TextField } from "@/components/calls/fields";

/**
 * A campaign's or the CRM's booking link: an external booking page URL,
 * typed by hand. The value is always the link itself, so a saved campaign
 * does not depend on the booking provider answering later.
 */
export function BookingLinkField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const trimmed = value.trim();
  return (
    <div className="space-y-2">
      <TextField
        label={label}
        value={value}
        onChange={onChange}
        placeholder="https://..."
        inputMode="url"
      />
      {trimmed && /^https?:\/\//i.test(trimmed) && (
        <a href={trimmed} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-paragraph-xs text-text-sub-600 underline">
          Open the booking page <RiExternalLinkLine className="size-3.5" />
        </a>
      )}
    </div>
  );
}
