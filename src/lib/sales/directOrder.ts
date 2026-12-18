/**
 * Public direct order: `/pricing?achat=direct#commander` renders the order
 * form without the private token, and posts `direct=oui` to /api/start.
 *
 * Kept free of other imports so client components can read the direct link
 * from siteLinks without pulling the order rules or workspace routing into
 * their bundle. order.ts re-exports these helpers for the sales modules.
 */
export const DIRECT_ORDER_QUERY_KEY = "achat";
export const DIRECT_ORDER_VALUE = "direct";
export const DIRECT_ORDER_FIELD = "direct";
export const DIRECT_ORDER_FLAG = "oui";
export const DIRECT_ORDER_PATH = `/pricing?${DIRECT_ORDER_QUERY_KEY}=${DIRECT_ORDER_VALUE}#commander`;

export function isDirectOrderQuery(value: unknown): boolean {
  return value === DIRECT_ORDER_VALUE;
}

export function isDirectOrderFlag(value: unknown): boolean {
  return value === DIRECT_ORDER_FLAG;
}
