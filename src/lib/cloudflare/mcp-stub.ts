/**
 * Cloudflare demo build only: the MCP server SDK is not needed to browse the
 * demo. The /api/mcp endpoint answers 503 instead of loading the SDK.
 */
export class McpServer {
  constructor(..._args: unknown[]) {
    throw new Error("MCP is not available in the Cloudflare demo build.");
  }
}

export function createMcpHandler(..._args: unknown[]) {
  return {
    async fetch(): Promise<Response> {
      return new Response(
        JSON.stringify({ error: "MCP is not available in the Cloudflare demo build." }),
        { status: 503, headers: { "content-type": "application/json" } },
      );
    },
  };
}
