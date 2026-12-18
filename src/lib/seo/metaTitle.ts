export const BRAND_NAME = "ICEKEY";

/** Next.js title template for pages that do not own their full title. */
export const TITLE_TEMPLATE = `%s | ${BRAND_NAME}`;

/** Append the brand once, at the end, for a complete meta title. */
export function withBrand(title: string): string {
  return `${title} | ${BRAND_NAME}`;
}
