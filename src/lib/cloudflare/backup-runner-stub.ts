/** Cloudflare demo build only: backups are disabled in the demo. */
function unavailable(): never {
  throw new Error("Backups are not available in the Cloudflare demo build.");
}

export async function runBackup(..._args: unknown[]): Promise<never> {
  unavailable();
}

export async function verifyLatestBackup(..._args: unknown[]): Promise<never> {
  unavailable();
}
