import { FEE_PENCE_PER_HOUR } from "./brand.ts";

const gbp = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: 2 });

/** 1850 -> "£18.50". Always two decimals; money is never shown as £18.5. */
export function formatPence(pence: number): string {
  return gbp.format(pence / 100);
}

/** What the household pays per hour for a cleaner at this rate. */
export function pricePerHourPence(ratePence: number): number {
  return ratePence + FEE_PENCE_PER_HOUR;
}

/** Cost of one visit, rounded to the penny. */
export function visitPricePence(ratePence: number, hours: number): number {
  return Math.round(pricePerHourPence(ratePence) * hours);
}

export function cleanerSharePence(ratePence: number, hours: number): number {
  return Math.round(ratePence * hours);
}

export function feePence(hours: number): number {
  return Math.round(FEE_PENCE_PER_HOUR * hours);
}

/** Pence as a decimal string for inputs: 1450 -> "14.50". */
export function penceToInput(pence: number): string {
  return (pence / 100).toFixed(2);
}
