// Quantities can be a part of one, like 0.6 or 0.006, but never 0 or less.
const DECIMALS = 6;

// Also removes the tiny errors computers make with decimals, so 0.7 + 0.1
// is 0.8 and not 0.7999999999999999.
function tidy(quantity: number): number {
  return Number(quantity.toFixed(DECIMALS));
}

// null when it is empty, not a number, 0 or less.
export function parseQuantity(text: string): number | null {
  const quantity = tidy(Number(text));
  return quantity > 0 ? quantity : null;
}

export function changeQuantity(text: string, by: number): string {
  return String(tidy((parseQuantity(text) ?? 0) + by));
}
