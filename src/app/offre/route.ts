import { NextRequest, NextResponse } from "next/server";
import { isDemoMode } from "@/lib/demo/mode";

/**
 * The old offer page is gone. Its address stays useful: old links, the demo
 * timer and search results land on the landing page's price section instead of
 * a 404. The demo query is kept so the "démo terminée" notice still shows.
 */
export function GET(request: NextRequest) {
  if (!isDemoMode()) {
    return new NextResponse("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  const target = new URL("/", request.url);
  target.hash = "pricing";

  const demo = request.nextUrl.searchParams.get("demo");
  if (demo) target.searchParams.set("demo", demo);

  return NextResponse.redirect(target, 308);
}
