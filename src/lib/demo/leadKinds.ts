/**
 * Lead kinds stored in `demo_leads`.
 *
 * The table started with demo requests; the sales funnel now shares it with
 * `brief.kind = "call-request"` (the /appel call request form). The predicate
 * lives in a neutral module so the lead repository and the sales code agree
 * on the marker without one importing the other.
 */

export const CALL_REQUEST_BRIEF_KIND = "call-request";

const CALL_BRIEF_KINDS: readonly string[] = [CALL_REQUEST_BRIEF_KIND];

/** True for a sales lead (call request): it carries no demo brief. */
export function isSalesLeadBrief(brief: unknown): boolean {
  if (typeof brief !== "object" || brief === null) return false;
  const kind = (brief as { kind?: unknown }).kind;
  return typeof kind === "string" && CALL_BRIEF_KINDS.includes(kind);
}
