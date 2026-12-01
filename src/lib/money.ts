// Money is stored as integer minor units (pesewas for GHS).
export function formatMoney(minor: number, currency = "GHS"): string {
  if (minor === 0) return "Free";
  const major = minor / 100;
  const symbol = currency === "GHS" ? "GH₵" : currency + " ";
  return `${symbol}${major.toLocaleString("en-GH", {
    minimumFractionDigits: major % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

// Platform fee in basis points (500 = 5%), rounded to the nearest pesewa.
export function calcFee(subtotalMinor: number, feeBps: number): number {
  return Math.round((subtotalMinor * feeBps) / 10_000);
}
