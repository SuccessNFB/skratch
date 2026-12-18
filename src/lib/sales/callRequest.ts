/**
 * A request for the 30-minute call, sent from /appel.
 *
 * The public site has no calendar URL configured by default, so the main CTA
 * must never fall back to a bare mailto link. This module validates the contact
 * fields and the consent checkbox; the API route stores the request,
 * and the landing's call CTAs point to /appel until NEXT_PUBLIC_BOOKING_URL is
 * set.
 *
 * Pure functions only: the form (client) and the API route (server) share the
 * same rules and messages.
 */

export type CallRequest = {
  fullName: string;
  email: string;
  phone: string;
  company: string;
  message: string;
};

export type CallRequestField = keyof CallRequest | "consent";

export type CallRequestResult =
  | { ok: true; request: CallRequest }
  | { ok: false; field: CallRequestField; message: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Keeps the characters a phone number needs; a leading + survives. */
function phone(value: string): string {
  return value.replace(/[^\d+().\s-]/g, "").trim().slice(0, 30);
}

function consented(value: unknown): boolean {
  return value === true || value === "true" || value === "oui" || value === "on" || value === "1";
}

export function parseCallRequest(input: Record<string, unknown>): CallRequestResult {
  const fullName = text(input.fullName, 80);
  if (fullName.length < 2) return { ok: false, field: "fullName", message: "Indiquez votre nom." };

  const email = text(input.email, 120);
  if (!EMAIL.test(email)) {
    return { ok: false, field: "email", message: "Cette adresse e-mail n’a pas l’air valide." };
  }

  const normalizedPhone = phone(text(input.phone, 30));
  if (normalizedPhone.replace(/\D/g, "").length < 8) {
    return { ok: false, field: "phone", message: "Indiquez un numéro joignable." };
  }

  if (!consented(input.consent)) {
    return {
      ok: false,
      field: "consent",
      message: "Confirmez que nous pouvons vous recontacter pour fixer l’appel.",
    };
  }

  return {
    ok: true,
    request: {
      fullName,
      email: email.toLowerCase(),
      phone: normalizedPhone,
      company: text(input.company, 80),
      message: text(input.message, 600),
    },
  };
}
