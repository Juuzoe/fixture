import "server-only";
import { all } from "@/server/db/connection";
import { FEE_RULES, type MarketSignal } from "@/lib/pricing";
import type { ServiceId } from "@/lib/services";
import { listApprovedCleaners, type CleanerProfile } from "./queries";

export type Market = {
  /** Requests and approved pros for one service in one district. */
  signal(service: ServiceId, district: string): MarketSignal;
  /** Every service and district with any demand or supply, for the dashboard and the pricing page. */
  cells: Array<{ service: ServiceId; district: string } & MarketSignal>;
};

const key = (service: string, district: string) => `${service}:${district}`;

/**
 * How busy each district is for each service: introductions asked for in the last FEE_RULES.marketWindowDays days,
 * against approved pros who offer the service and cover the district. One query and one pass over the pros.
 */
export function readMarket(pros: CleanerProfile[] = listApprovedCleaners()): Market {
  const supply = new Map<string, number>();
  for (const p of pros) {
    const districts = new Set([p.home_district, ...p.districts].filter(Boolean));
    for (const o of p.services) for (const d of districts) supply.set(key(o.id, d), (supply.get(key(o.id, d)) ?? 0) + 1);
  }
  const cutoff = new Date(Date.now() - FEE_RULES.marketWindowDays * 86_400_000).toISOString();
  const rows = all<{ service: ServiceId; district: string; n: number }>(
    `SELECT i.service, hp.district, COUNT(*) AS n FROM introductions i
     JOIN household_profiles hp ON hp.user_id = i.household_id
     WHERE i.created_at >= ? GROUP BY i.service, hp.district`,
    cutoff,
  );
  const demand = new Map(rows.map((r) => [key(r.service, r.district), Number(r.n)]));
  const keys = new Set([...supply.keys(), ...demand.keys()]);
  const cells = [...keys].map((k) => {
    const [service, district] = k.split(":") as [ServiceId, string];
    return { service, district, demand: demand.get(k) ?? 0, supply: supply.get(k) ?? 0 };
  });
  return {
    signal: (service, district) => ({ demand: demand.get(key(service, district)) ?? 0, supply: supply.get(key(service, district)) ?? 0 }),
    cells,
  };
}
