// OAuth provider stub for the Cloudflare demo build. MCP OAuth discovery and
// client registration are not used in the demo; keeping the real package out
// of the Worker saves startup CPU and bundle size.

const notFound = async () => new Response(null, { status: 404 });

export function oauthProviderOpenIdConfigMetadata(_auth?: unknown, _opts?: unknown) {
  return notFound;
}

export function oauthProviderAuthServerMetadata(_auth?: unknown, _opts?: unknown) {
  return notFound;
}

export function oauthProviderClient() {
  return { id: "oauth-provider-client", $InferServerPlugin: {} };
}

export function extendOAuthProvider<T>(provider: T): T {
  return provider;
}

export const oauthClientMetadataSchema = {};
