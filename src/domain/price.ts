export type Price =
  | { kind: "from"; amount: number }
  | { kind: "exact"; amount: number }
  | { kind: "range"; min: number; max: number }
  | { kind: "consultation" };

export function formatPrice(price: Price): string {
  switch (price.kind) {
    case "from":
      return `$${price.amount} & up`;
    case "exact":
      return `$${price.amount}`;
    case "range":
      return `$${price.min}–$${price.max}`;
    case "consultation":
      return "Upon consultation";
  }
}

export function isConsultation(price: Price): boolean {
  return price.kind === "consultation";
}
