/**
 * Cloudflare demo build only: the Unipile SDK is not used by the read-only
 * demo (no LinkedIn/WhatsApp sends or syncs). Keep the error class for
 * `instanceof` checks; any real client construction fails clearly.
 */
export class UnsuccessfulRequestError extends Error {
  constructor(message?: string) {
    super(message ?? "UnsuccessfulRequestError");
    this.name = "UnsuccessfulRequestError";
  }
}

function unavailable(): never {
  throw new Error("Unipile integrations are not available in the Cloudflare demo build.");
}

export class UnipileClient {
  constructor(..._args: unknown[]) {
    unavailable();
  }
}
