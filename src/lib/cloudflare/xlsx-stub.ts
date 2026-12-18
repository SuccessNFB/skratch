/**
 * Cloudflare demo build only: the read-only demo never imports spreadsheets.
 * Grid export is CSV; import/template routes are blocked by demo mode.
 * `set_cptable` stays a no-op because xlsxCodepages.ts calls it at module load.
 */
function unavailable(): never {
  throw new Error("Spreadsheet import/export is not available in the Cloudflare demo build.");
}

export function set_cptable(..._args: unknown[]): void {}

export function read(..._args: unknown[]): never {
  unavailable();
}

export function readFile(..._args: unknown[]): never {
  unavailable();
}

export function write(..._args: unknown[]): never {
  unavailable();
}

export function writeFile(..._args: unknown[]): never {
  unavailable();
}

const throwingCallable = new Proxy(function xlsxStub() {}, {
  get() {
    return throwingCallable;
  },
  apply() {
    unavailable();
  },
  construct() {
    unavailable();
  },
});

export const utils = throwingCallable;
export const SSF = throwingCallable;
export const CFB = throwingCallable;
export const version = "0.20.3";

export class WorkBook {
  constructor(..._args: unknown[]) {
    unavailable();
  }
}
