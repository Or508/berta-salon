/** Hash routes shared by the header, mosaic, board, and footer. */
export const policyIds = ["privacy", "terms", "accessibility"] as const;
export type PolicyId = (typeof policyIds)[number];

export function isPolicyId(value: string): value is PolicyId {
  return (policyIds as readonly string[]).includes(value);
}

export function policyHref(id: PolicyId): string {
  return `#/${id}`;
}

export function serviceHref(categoryId: string): string {
  return `#/services/${categoryId}`;
}

export const visitHref = "#/visit";

export function visitItemHref(itemId: string): string {
  return `#/visit/${itemId}`;
}

export function isPageHref(href: string): boolean {
  return href.startsWith("#/");
}
