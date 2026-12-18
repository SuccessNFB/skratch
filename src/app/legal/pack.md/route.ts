import { isDemoMode } from "@/lib/demo/mode";
import { LEGAL_ENTITY } from "@/lib/legal/company";
import { legalPackToMarkdown } from "@/lib/legal/markdown";

export const dynamic = "force-dynamic";

/**
 * The same pack the pages render, as one Markdown file. Useful for a lawyer,
 * a client's procurement team, or a PDF conversion.
 */
export async function GET() {
  if (!isDemoMode()) return new Response("Not found", { status: 404 });

  const filename = `icekey-pack-juridique-v${LEGAL_ENTITY.version}.md`;
  return new Response(legalPackToMarkdown(), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "public, max-age=0, s-maxage=3600",
    },
  });
}
