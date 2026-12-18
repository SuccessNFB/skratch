// CIMD plugin stub for the Cloudflare demo build (MCP client metadata is not
// used in the demo).

export function cimd(_options?: unknown) {
  return { id: "cimd" };
}

export async function fetchClientMetadataResource(_url: string, _options?: unknown): Promise<never> {
  throw new Error("CIMD is not available in the demo.");
}
