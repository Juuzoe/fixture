const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: 2 });

/** 1850 -> "£18.50". Always two decimals; money is never shown as £18.5. Prices themselves come from pricing.ts. */
export function formatPence(pence: number): string {
  return gbp.format(pence / 100);
}

/** Pence as a decimal string for inputs: 1450 -> "14.50". */
export function penceToInput(pence: number): string {
  return (pence / 100).toFixed(2);
}
