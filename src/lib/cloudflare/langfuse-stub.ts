/**
 * Cloudflare demo build only: the public demo never traces to Langfuse.
 * These inert stand-ins keep imports cheap and fail loudly if a code path
 * tries to use observability.
 */
function unavailable(): never {
  throw new Error("Langfuse observability is not available in the Cloudflare demo build.");
}

export class LangfuseClient {
  constructor(..._args: unknown[]) {
    unavailable();
  }
}

export class LangfuseSpanProcessor {
  constructor(..._args: unknown[]) {
    unavailable();
  }
}

export function propagateAttributes(..._args: unknown[]): never {
  unavailable();
}

export function setLangfuseTracerProvider(..._args: unknown[]): never {
  unavailable();
}

export function startObservation(..._args: unknown[]): never {
  unavailable();
}
