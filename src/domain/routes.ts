/** Hash routes shared by the header, mosaic, board, and footer. */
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
