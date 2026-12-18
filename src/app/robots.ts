import type { MetadataRoute } from "next";
import { isDemoMode } from "@/lib/demo/mode";
import { publicUrl } from "@/lib/publicUrl";

/**
 * DEMO_MODE is a runtime setting of the deployment, not of the build: read it
 * per request, never baked into a prerendered file.
 */
export const dynamic = "force-dynamic";

/** Nothing to read there without a session, and nothing to index. */
const PRIVATE_PATHS = ["/api/", "/settings", "/billing", "/oauth/", "/unsubscribe"];

/**
 * The public demo exists to be read — by people, by search engines and by AI
 * assistants (ChatGPT, Claude, Perplexity…), so all of them are welcome. A
 * self-hosted install keeps the workspace behind sign-in: nothing to index.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isDemoMode()) return { rules: [{ userAgent: "*", disallow: "/" }] };

  return {
    rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE_PATHS }],
    sitemap: publicUrl("/sitemap.xml"),
    host: publicUrl("/"),
  };
}
