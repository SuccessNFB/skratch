// MCP plugin stub for the Cloudflare demo build. The demo does not expose the
// MCP endpoint, and the real plugin pulls the OAuth provider package.

export function mcp(_options?: unknown) {
  return { id: "mcp" };
}

export async function requireMcpAuth(_auth: unknown, _handler?: unknown, _opts?: unknown) {
  return async (_request: Request) =>
    new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        error: { code: -32001, message: "MCP is not available in the demo." },
        id: null,
      }),
      { status: 503, headers: { "content-type": "application/json" } },
    );
}

export function createMcpProtectedRequestHandler(_options?: unknown, _handler?: unknown) {
  return async (_request: Request) =>
    new Response(JSON.stringify({ error: "MCP is not available in the demo." }), {
      status: 503,
      headers: { "content-type": "application/json" },
    });
}
