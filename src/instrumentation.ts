// Next.js calls register() exactly once when the server process boots.
// The background loops live in src/lib/runtime/background.ts; the Cloudflare
// build aliases @icekey/background to a no-op because Workers have no
// long-lived process (the demo clock runs from the Worker's scheduled handler).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return; // skip edge runtime invocations
  const { registerBackground } = await import("@icekey/background");
  await registerBackground();
}
