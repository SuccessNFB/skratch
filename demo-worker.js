/**
 * The old public link, kept alive: it redirects to the hosted demo.
 *
 * Deployed in the Cloudflare account as the Worker `skratch-demo`:
 *   https://skratch-demo.fagebisson-nollan.workers.dev
 *
 * The demo itself runs at https://icekey.shop and reads its data from Neon.
 * Nothing depends on the Mac any more; this Worker only stops an old link
 * from going dead.
 *
 * The app stays read-only: DEMO_MODE refuses every non-GET request itself.
 */
const TARGET = "https://icekey.shop";

export default {
  fetch(request) {
    const incoming = new URL(request.url);
    const target = new URL(TARGET);
    target.pathname = incoming.pathname;
    target.search = incoming.search;
    // Belt and braces: whatever the path, this only points at TARGET.
    if (target.origin !== new URL(TARGET).origin) return new Response("Not found", { status: 404 });
    return Response.redirect(target.toString(), 302);
  },
};
