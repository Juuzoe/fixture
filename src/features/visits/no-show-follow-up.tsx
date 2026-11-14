import Link from "next/link";
import { readMarket } from "@/features/cleaners/market";
import { rankCleaners } from "@/features/cleaners/matching";
import { ProCard } from "@/features/cleaners/pro-card";
import { awayUntil, listApprovedCleaners, toMatchCleaner } from "@/features/cleaners/queries";
import { countRegularsByCleaner } from "@/features/introductions/queries";
import { quoteFee } from "@/lib/pricing";
import { serviceById } from "@/lib/services";
import { slotKey, slotLabel } from "@/lib/slots";
import { londonDate } from "@/lib/visits";
import { countRecentCovers, type Visit } from "./queries";

/** How many pros a household is shown after a no-show: the next few, not the whole list. */
const SHOWN = 3;

/**
 * After a household says nobody came: the next vetted pros free in that arrangement's slot, ranked exactly as Find a
 * pro ranks them, each with the price for the same visit and the way to ask them. The pro who did not come, and the
 * arrangement's own pro, are left out; so is anyone on a break.
 */
export function NoShowFollowUp({ visit, now }: { visit: Visit; now: Date }) {
  const service = serviceById(visit.service);
  const slot = { day: visit.intro_day, window: visit.intro_window };
  const frequency = visit.intro_frequency;
  const profiles = listApprovedCleaners();
  const covers = countRecentCovers(now);
  const today = londonDate(now);
  const candidates = profiles.filter((p) => p.user_id !== visit.cleaner_id && p.user_id !== visit.intro_cleaner_id && !awayUntil(p, today)).map((p) => toMatchCleaner(p, covers));
  const matches = rankCleaners({ service: visit.service, district: visit.household_district, slots: [slot], hours: visit.hours, frequency }, candidates).slice(0, SHOWN);
  const market = readMarket(profiles).signal(visit.service, visit.household_district);
  const regulars = countRegularsByCleaner();
  const search = `service=${service.id}&hours=${visit.hours}&frequency=${frequency}&slots=${slotKey(slot)}`;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="free-then-heading">
      <h2 id="free-then-heading" className="text-xl">
        Who else is free {slotLabel(slot)}
      </h2>
      {matches.length ? (
        <>
          <p className="measure text-text-2">
            The next vetted {service.pros} free in your slot, nearest first. Asking one starts a new introduction; your arrangement here stays as it is until you end it.
          </p>
          {matches.map((m) => (
            <ProCard
              key={m.cleaner.id}
              match={m}
              service={service}
              quote={quoteFee({ ratePence: m.ratePence, hours: visit.hours, frequency, market, proRegulars: regulars.get(m.cleaner.id) ?? 0 })}
              frequency={frequency}
              regulars={regulars.get(m.cleaner.id)}
              href={`/pros/${m.cleaner.id}?${search}`}
            />
          ))}
          <p className="text-xs text-muted">
            <Link href={`/find?${search}`}>See everyone free then</Link>
          </p>
        </>
      ) : (
        <p className="measure text-text-2">
          No other vetted {service.pro} is free in {visit.household_district} on {slotLabel(slot)} yet. Fixture has your report and looks for someone by hand. <Link href={`/find?service=${service.id}`}>Try other windows</Link>.
        </p>
      )}
    </section>
  );
}
