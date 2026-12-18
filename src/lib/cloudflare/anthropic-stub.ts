/**
 * Cloudflare demo build only: the demo never calls an AI model.
 */
export default class Anthropic {
  constructor(..._args: unknown[]) {
    throw new Error("Anthropic is not available in the Cloudflare demo build.");
  }
}
