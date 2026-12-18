import { NextRequest, NextResponse } from "next/server";
import { isDemoMode } from "@/lib/demo/mode";
import { depositPaymentLink } from "@/lib/sales/offer";
import {
  buildOrderReference,
  checkoutUrl,
  DIRECT_ORDER_FIELD,
  DIRECT_ORDER_QUERY_KEY,
  DIRECT_ORDER_VALUE,
  hasOrderAccess,
  isDirectOrderFlag,
  parseOrder,
} from "@/lib/sales/order";

/**
 * The order form's one endpoint: validate, then hand the buyer to Stripe.
 *
 * It writes nothing. The order survives in Stripe's Checkout Session
 * (`client_reference_id`: company, workspace address) and in this log line,
 * next to the e-mail, name and billing address Stripe collects itself. The
 * operator reads paid orders from the Stripe dashboard.
 *
 * Only the public demo sells; a private install answers 404. By default the
 * order page is private: every POST needs the SALES_ORDER_TOKEN sent after
 * the call (hidden field from /pricing?acces=…). The public direct order mode
 * (`/pricing?achat=direct`) posts `direct=oui` instead; missing token without
 * that flag: no order.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Back to the form with one short reason. A relative Location keeps the
 * visitor on the host they used, whatever origin the runtime thinks it has.
 */
function back(search: string, access?: string, direct = false): NextResponse {
  const params = new URLSearchParams(search.replace(/^\?/, ""));
  if (access) params.set("acces", access);
  if (direct) params.set(DIRECT_ORDER_QUERY_KEY, DIRECT_ORDER_VALUE);
  const query = params.toString();
  return new NextResponse(null, {
    status: 303,
    headers: { location: `/pricing${query ? `?${query}` : ""}#commander` },
  });
}

export async function POST(request: NextRequest) {
  if (!isDemoMode()) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return back("?erreur=formulaire");
  }

  const rawAccess = form.get("access");
  const access = typeof rawAccess === "string" ? rawAccess.trim() : "";
  const direct = isDirectOrderFlag(form.get(DIRECT_ORDER_FIELD));
  if (!direct && !hasOrderAccess(access)) return back("erreur=acces");
  const backWithMode = (search: string) => back(search, direct ? undefined : access, direct);

  // A hidden field only a bot fills. Answer as if the order went through.
  const honey = form.get("website");
  if (typeof honey === "string" && honey.trim()) return backWithMode("envoye=1");

  // The form's required checkbox. Checked again here: a script can post
  // without the browser, and the charge is not refundable.
  if (form.get("consent") !== "oui") return backWithMode("erreur=consent");

  const parsed = parseOrder(form);
  if (!parsed.ok) return backWithMode(`erreur=${parsed.field}`);

  const reference = buildOrderReference(parsed.order);
  console.info(
    "[sales] order",
    JSON.stringify({
      mode: direct ? "direct" : "appel",
      reference,
      company: parsed.order.company,
      email: parsed.order.email,
      domain: parsed.order.domain,
      name: parsed.order.name,
      phone: parsed.order.phone,
    }),
  );

  try {
    return NextResponse.redirect(checkoutUrl(depositPaymentLink(), { email: parsed.order.email, reference }), 303);
  } catch {
    console.error("[sales] checkout link rejected:", depositPaymentLink());
    return backWithMode("erreur=paiement");
  }
}
