import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/demo/mode";
import { depositPaymentLink } from "@/lib/sales/offer";

/**
 * The call-request page is gone too: no scheduler and no Cal.com. Old links
 * get a real HTTP redirect straight to the Stripe Payment Link, like the
 * landing CTA.
 */
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const target = isDemoMode() ? depositPaymentLink() || "/#pricing" : "/analytics";
  return NextResponse.redirect(new URL(target, request.url), 307);
}
