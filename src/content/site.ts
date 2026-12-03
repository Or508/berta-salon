export const brand = {
  name: "Berta",
  mark: "Berta",
  kicker: "Salon",
  title: "Berta — Salon",
  description:
    "Cuts, color, treatments, wax, and makeup. The prices on this page are the salon board.",
} as const;

export const nav = [
  { href: "#studio", label: "Studio" },
  { href: "#services", label: "Services" },
  { href: "#menu", label: "Menu" },
  { href: "#/visit", label: "Book" },
] as const;

export const hero = {
  eyebrow: "Salon price services",
  title: "Berta",
  lead: "The work, and the price, before you sit down.",
} as const;

export const studio = [
  {
    id: "cut",
    modifier: "cut",
    kicker: "Hair cuts",
    title: "Fitted in the chair.",
    text: "Women, men, and children ten and under. Shampoo and a blow-dry, the cut with both, an up-do, or a bang trim. A bride is priced only after the hair and the day are clear.",
  },
  {
    id: "color",
    modifier: "color",
    kicker: "Colors",
    title: "Color with a number on it.",
    text: "Full color and style, a touch-up, partial or full highlights, a toner, a perm. A relaxer stays open. Corrective color sits between $160 and $210, and it is still set in the room.",
  },
] as const;

export const chapters = [
  {
    index: "01",
    title: "The board is the promise.",
    text: "Every listed price is the one written on the salon board. Where a new figure was written over an old one, the new figure is the price. Where the line was left blank, the visit starts with a consultation.",
  },
  {
    index: "02",
    title: "Highlights and correction are not the same job.",
    text: "Partial highlights begin at $100, and full highlights at $150. A color toner is $60. Corrective color is a range, $160 to $210, because the hair has to be read before anyone names a finish.",
  },
  {
    index: "03",
    title: "Care, wax, and makeup wait for a look.",
    text: "Keratin, collagen treatment, and deep conditioning are open. So are brows, lip or chin, a full face, and makeup for an ordinary day or a wedding. The quote comes after a consultation, not before.",
  },
] as const;

/**
 * Phone, WhatsApp, address, and hours were not on the board.
 * Leave them unset rather than invent a salon that is not hers.
 */
export const contact = {
  phone: "+1 (718) 607-2349",
  /** Digits only, country code included, for tel: and wa.me. */
  whatsapp: "17186072349",
  email: null,
  address: null,
  hours: null,
} as const;

export function whatsappHref(text?: string): string {
  const base = `https://wa.me/${contact.whatsapp}`;
  if (!text) return base;
  return `${base}?text=${encodeURIComponent(text)}`;
}
