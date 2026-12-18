/**
 * Cloudflare demo build only: the demo never calls an AI model.
 */
export default class OpenAI {
  constructor(..._args: unknown[]) {
    throw new Error("OpenAI is not available in the Cloudflare demo build.");
  }
}
