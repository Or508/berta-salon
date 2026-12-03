import type { Price } from "../domain/price";

export type MenuItem = {
  id: string;
  name: string;
  detail?: string;
  price: Price;
};

export type MenuCategory = {
  id: string;
  title: string;
  kicker: string;
  summary: string;
  items: MenuItem[];
};

const from = (amount: number): Price => ({ kind: "from", amount });
const exact = (amount: number): Price => ({ kind: "exact", amount });
const range = (min: number, max: number): Price => ({ kind: "range", min, max });
const consultation: Price = { kind: "consultation" };

/**
 * Current prices from Berta's salon board.
 * Handwritten figures replace a struck printed price.
 * A blank line on the board is consultation — never an estimate.
 */
export const menu: readonly MenuCategory[] = [
  {
    id: "cuts",
    title: "Hair cuts",
    kicker: "The chair",
    summary: "A cut, a blow-dry, an up-do, or a bang trim. Bridal styling is quoted in person.",
    items: [
      { id: "women", name: "Women", price: from(50) },
      { id: "men", name: "Men", price: from(30) },
      { id: "children", name: "Children", detail: "10 yrs & under", price: from(30) },
      { id: "shampoo-blowdry", name: "Shampoo & blow-dry", price: from(40) },
      { id: "shampoo-cut-blowdry", name: "Shampoo, cut & blow-dry", price: from(50) },
      { id: "updos", name: "Up-do's", price: from(40) },
      { id: "bang-trim", name: "Bang trim", price: from(10) },
      { id: "bride", name: "Bride", price: consultation },
    ],
  },
  {
    id: "color",
    title: "Colors",
    kicker: "Chemistry",
    summary: "Color, highlights, toner, and perm from the board. Relaxer and corrective work are read first.",
    items: [
      { id: "full-color", name: "Full color & style", price: from(80) },
      { id: "touch-up", name: "Color touch-up", price: from(60) },
      { id: "partial-highlights", name: "Partial highlights", price: from(150) },
      { id: "full-highlights", name: "Full highlights", price: from(150) },
      { id: "perm", name: "Perm", price: from(100) },
      { id: "toner", name: "Color toner", price: exact(60) },
      { id: "relaxer", name: "Relaxer", price: consultation },
      {
        id: "corrective",
        name: "Corrective color",
        detail: "Set in consultation",
        price: range(160, 210),
      },
    ],
  },
  {
    id: "treatments",
    title: "Treatments",
    kicker: "Care",
    summary:
      "Smoothing and conditioning. The board leaves these open until the hair is seen. “Botox” on the collagen line is the board’s name for that hair treatment, not a medical injection.",
    items: [
      { id: "keratin", name: "Keratin treatment", price: consultation },
      { id: "collagen", name: "Collagen treatment", detail: "Botox", price: consultation },
      { id: "deep-conditioning", name: "Deep conditioning", price: consultation },
    ],
  },
  {
    id: "wax",
    title: "Wax",
    kicker: "Finish",
    summary: "Brows, lip or chin, and a full face. Quoted when you book.",
    items: [
      { id: "eyebrows", name: "Eyebrows", price: consultation },
      { id: "lip-chin", name: "Lip or chin", price: consultation },
      { id: "full-face", name: "Full face", price: consultation },
    ],
  },
  {
    id: "makeup",
    title: "Make up",
    kicker: "The day",
    summary: "A clean daytime face, or makeup for a wedding. Both are set in consultation.",
    items: [
      { id: "makeup-basic", name: "Basic", price: consultation },
      { id: "makeup-wedding", name: "Wedding", price: consultation },
    ],
  },
];

export function findMenuItem(id: string): { category: MenuCategory; item: MenuItem } | null {
  for (const category of menu) {
    const item = category.items.find((entry) => entry.id === id);
    if (item) return { category, item };
  }
  return null;
}

export const menuNote =
  "Prices are the current salon board, in US dollars. A handwritten price replaces the printed one. A blank line is upon consultation — it is not an estimate.";
