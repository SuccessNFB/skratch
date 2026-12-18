import { AsyncLocalStorage } from "node:async_hooks";

/** Per-request storage for the Workers database client (see db.ts). */
export type DbStore = {
  db?: unknown;
  /** Set by db.ts when the request first touches the database. */
  close?: () => Promise<void>;
};

const globalStore = globalThis as typeof globalThis & { __icekeyDbAls?: AsyncLocalStorage<DbStore> };
const dbAls = (globalStore.__icekeyDbAls ??= new AsyncLocalStorage<DbStore>());

/** Runs fn in an existing request store, so the caller decides when to close it. */
export function runWithDbStore<T>(store: DbStore, fn: () => T): T {
  return dbAls.run(store, fn);
}

/** Closes a request's Postgres client once; a close error is logged, not thrown. */
export async function closeDbStore(store: DbStore): Promise<void> {
  const close = store.close;
  store.close = undefined;
  if (!close) return;
  try {
    await close();
  } catch (error) {
    console.error("[db] failed to close the request's Postgres client:", error);
  }
}

/**
 * Runs a handler with its own database client on Cloudflare Workers and closes
 * it when the handler settles. The Worker entry uses runWithDbStore directly
 * so a streamed response or after() work keeps the client open until it ends.
 */
export async function runWithDb<T>(fn: () => T | Promise<T>): Promise<T> {
  const store: DbStore = {};
  try {
    return await runWithDbStore(store, fn);
  } finally {
    await closeDbStore(store);
  }
}

export function getDbStore(): DbStore | undefined {
  return dbAls.getStore();
}

export function isCloudflareWorkers(): boolean {
  return (
    process.env.ICKEY_RUNTIME === "cloudflare" ||
    (typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers")
  );
}
