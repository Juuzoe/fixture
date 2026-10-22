// Fixture's fee, worked out the same way for every booking and published in full on /pricing.
// Pure: no database, no framework. The inputs are the job, the pro's own rate and profile, and how busy the
// district is for that service. Nothing about the household itself goes in: two households asking the same pro
// for the same job in the same district always see the same fee.
import type { Frequency } from "./slots.ts";

export const FEE_RULES = {
  /** The starting point: this share of the pro's hourly rate. */
  basePercent: 26,
  /** Recurring work costs less to arrange per visit than a one-off. */
  frequency: { weekly: 0.9, fortnightly: 1, monthly: 1.05, once: 1.15 } satisfies Record<Frequency, number>,
  /** Long visits carry the same matching cost spread over more hours. */
  longVisit: { fromHours: 4, multiplier: 0.95 },
  /** A pro with no regular households yet gets a lower fee, so their first bookings come more easily. */
  newPro: 0.9,
  /** Requests over pros in the district, for the service, over this many days. */
  marketWindowDays: 14,
  market: { min: 0.9, max: 1.2 },
  floorPerHourPence: 250,
  capPerHourPence: 600,
  minPerVisitPence: 600,
  roundToPence: 5,
} as const;

export type MarketSignal = { demand: number; supply: number };

export type FeeInput = {
  ratePence: number;
  hours: number;
  frequency: Frequency;
  market: MarketSignal;
  /** Households with an accepted introduction to this pro. Zero means a new pro. */
  proRegulars: number;
};

export type FeeFactor = { key: "base" | "frequency" | "length" | "pro" | "market"; label: string; multiplier: number; detail: string };

export type FeeQuote = {
  ratePence: number;
  hours: number;
  feePerHourPence: number;
  pricePerHourPence: number;
  /** What the pro gets for the visit. */
  proSharePence: number;
  /** Fixture's fee for the visit, after the per-visit minimum. */
  feePence: number;
  totalPence: number;
  factors: FeeFactor[];
  /** Which published limit, if any, set the final number. */
  limitedBy: "floor" | "cap" | "minimum" | null;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Busy districts cost a little more, quiet ones a little less. Smoothed so a district with no data reads as balanced. */
export function marketMultiplier({ demand, supply }: MarketSignal): number {
  const ratio = (demand + 1) / (supply + 1);
  const { min, max } = FEE_RULES.market;
  if (ratio <= 0.5) return min;
  if (ratio <= 1) return round2(min + (1 - min) * ((ratio - 0.5) / 0.5));
  return round2(Math.min(max, 1 + 0.1 * (ratio - 1)));
}

function marketDetail(m: MarketSignal, multiplier: number): string {
  const days = FEE_RULES.marketWindowDays;
  const pros = `${m.supply} ${m.supply === 1 ? "pro" : "pros"}`;
  const asks = `${m.demand} ${m.demand === 1 ? "request" : "requests"}`;
  if (multiplier < 1) return `${pros} and ${asks} in the last ${days} days: plenty of pros, so a lower fee.`;
  if (multiplier > 1) return `${pros} and ${asks} in the last ${days} days: pros are busy, so a slightly higher fee.`;
  return `${pros} and ${asks} in the last ${days} days: balanced.`;
}

const FREQUENCY_WORDS: Record<Frequency, string> = {
  weekly: "Weekly work",
  fortnightly: "Fortnightly work",
  monthly: "Every four weeks",
  once: "A one-off visit",
};

export function quoteFee(input: FeeInput): FeeQuote {
  const r = FEE_RULES;
  const factors: FeeFactor[] = [{ key: "base", label: "Starting point", multiplier: r.basePercent / 100, detail: `${r.basePercent}% of the pro's own rate.` }];
  const freq = r.frequency[input.frequency];
  factors.push({
    key: "frequency",
    label: "How often",
    multiplier: freq,
    detail: freq < 1 ? `${FREQUENCY_WORDS[input.frequency]} costs less to arrange per visit.` : freq > 1 ? `${FREQUENCY_WORDS[input.frequency]} costs more to arrange and support.` : `${FREQUENCY_WORDS[input.frequency]}: no change.`,
  });
  if (input.hours >= r.longVisit.fromHours) {
    factors.push({ key: "length", label: "Visit length", multiplier: r.longVisit.multiplier, detail: `${r.longVisit.fromHours} hours or more: the same matching work over more hours.` });
  }
  if (input.proRegulars === 0) {
    factors.push({ key: "pro", label: "New pro", multiplier: r.newPro, detail: "No regular households yet, so their first bookings carry a lower fee." });
  }
  const market = marketMultiplier(input.market);
  factors.push({ key: "market", label: "Local demand", multiplier: market, detail: marketDetail(input.market, market) });

  const share = factors.reduce((acc, f) => acc * f.multiplier, 1);
  const raw = Math.round((input.ratePence * share) / r.roundToPence) * r.roundToPence;
  let limitedBy: FeeQuote["limitedBy"] = null;
  let feePerHourPence = raw;
  if (raw < r.floorPerHourPence) {
    feePerHourPence = r.floorPerHourPence;
    limitedBy = "floor";
  } else if (raw > r.capPerHourPence) {
    feePerHourPence = r.capPerHourPence;
    limitedBy = "cap";
  }
  const hourly = Math.round(feePerHourPence * input.hours);
  const feePence = Math.max(hourly, r.minPerVisitPence);
  if (feePence > hourly) limitedBy = "minimum";
  const proSharePence = Math.round(input.ratePence * input.hours);
  return {
    ratePence: input.ratePence,
    hours: input.hours,
    feePerHourPence,
    pricePerHourPence: input.ratePence + feePerHourPence,
    proSharePence,
    feePence,
    totalPence: proSharePence + feePence,
    factors,
    limitedBy,
  };
}

/** The rhythm with the lowest fee among those a service allows, for honest "From" prices. */
export function cheapestFrequency(allowed: readonly Frequency[]): Frequency {
  return [...allowed].sort((a, b) => FEE_RULES.frequency[a] - FEE_RULES.frequency[b])[0]!;
}

/** A quote rebuilt from what an introduction locked in, for showing past and open bookings. */
export function lockedQuote(ratePence: number, feePerHourPence: number, feeVisitPence: number, hours: number): FeeQuote {
  const proSharePence = Math.round(ratePence * hours);
  return {
    ratePence,
    hours,
    feePerHourPence,
    pricePerHourPence: ratePence + feePerHourPence,
    proSharePence,
    feePence: feeVisitPence,
    totalPence: proSharePence + feeVisitPence,
    factors: [],
    limitedBy: feeVisitPence > Math.round(feePerHourPence * hours) ? "minimum" : null,
  };
}
