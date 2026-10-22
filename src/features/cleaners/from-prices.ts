import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { countRegularsByCleaner } from "@/features/introductions/queries";
import { cheapestFrequency, marketMultiplier, quoteFee, type MarketSignal } from "@/lib/pricing";
import { SERVICES, type ServiceId } from "@/lib/services";
import type { Frequency } from "@/lib/slots";
import { readMarket } from "./market";
import { listApprovedCleaners } from "./queries";

/** The cheapest booking a household could actually make right now, and the inputs that priced it. */
export type FromPrice = {
  pricePerHourPence: number;
  hours: number;
  totalPence: number;
  ratePence: number;
  frequency: Frequency;
  market: MarketSignal;
  proRegulars: number;
};

/**
 * "From" prices for every service, as the advertising rules want them: a price someone could book today, not a
 * theoretical minimum. For each approved pro offering the service, the fee is worked out for their quietest district
 * and the service's cheapest rhythm; the lowest all-in hourly price wins. A service with no approved pro has none.
 */
export async function getFromPrices(): Promise<Partial<Record<ServiceId, FromPrice>>> {
  "use cache";
  cacheLife("hours");
  cacheTag("market");
  const pros = listApprovedCleaners();
  const market = readMarket(pros);
  const regulars = countRegularsByCleaner();
  const out: Partial<Record<ServiceId, FromPrice>> = {};
  for (const s of SERVICES) {
    const frequency = cheapestFrequency(s.frequencies);
    for (const p of pros) {
      const offer = p.services.find((o) => o.id === s.id);
      if (!offer) continue;
      const signals = [...new Set([p.home_district, ...p.districts].filter(Boolean))].map((d) => market.signal(s.id, d));
      const quietest = signals.sort((a, b) => marketMultiplier(a) - marketMultiplier(b))[0] ?? { demand: 0, supply: 0 };
      const proRegulars = regulars.get(p.user_id) ?? 0;
      const q = quoteFee({ ratePence: offer.rate_pence, hours: s.hours.default, frequency, market: quietest, proRegulars });
      const best = out[s.id];
      if (!best || q.pricePerHourPence < best.pricePerHourPence) {
        out[s.id] = { pricePerHourPence: q.pricePerHourPence, hours: s.hours.default, totalPence: q.totalPence, ratePence: offer.rate_pence, frequency, market: quietest, proRegulars };
      }
    }
  }
  return out;
}

/** Approved pros and recent requests per service across the whole area, for the public pricing page. */
export async function getMarketSummary(): Promise<Record<ServiceId, { pros: number; requests: number }>> {
  "use cache";
  cacheLife("hours");
  cacheTag("market");
  const pros = listApprovedCleaners();
  const market = readMarket(pros);
  const out = Object.fromEntries(SERVICES.map((s) => [s.id, { pros: 0, requests: 0 }])) as Record<ServiceId, { pros: number; requests: number }>;
  for (const p of pros) for (const o of p.services) out[o.id].pros += 1;
  for (const c of market.cells) out[c.service].requests += c.demand;
  return out;
}
