import { NextResponse } from "next/server";
import { isDemoMode } from "@/lib/demo/mode";
import { depositPaymentLink } from "@/lib/sales/offer";

/**
 * The former order page is gone: the direct-order CTA opens the Stripe
 * Payment Link straight from the landing page. Old links keep working and get
 * a real HTTP redirect to Stripe; a private install returns to the app.
 */
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const target = isDemoMode() ? depositPaymentLink() || "/#pricing" : "/analytics";
  return NextResponse.redirect(new URL(target, request.url), 307);
}
