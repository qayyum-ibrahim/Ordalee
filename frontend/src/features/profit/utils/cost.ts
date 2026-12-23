// Empty or not a number means the cost is not known. 0 is a real cost.
export function parseCost(text: string | undefined): number | undefined {
  if (!text?.trim()) return undefined;
  const costMinor = Math.round(Number(text) * 100);
  return costMinor >= 0 ? costMinor : undefined;
}
