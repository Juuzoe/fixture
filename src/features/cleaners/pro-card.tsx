import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Stamp } from "@/components/stamp";
import { LinkButton } from "@/components/button";
import { Tick } from "@/components/tick";
import { formatPence } from "@/lib/money";
import type { FeeQuote } from "@/lib/pricing";
import type { Service } from "@/lib/services";
import { frequencyLabel, hoursLabel, slotShort, type Frequency } from "@/lib/slots";
import type { Match } from "./matching";

/**
 * One pro in a ranked list: who they are and why they are on it on the left, the price for this exact booking
 * on the right. Laid out after the marketplace pro card (avatar, name and badge, proof points, one action), and
 * sized by the space it is given, so the same card works in a full-width list and in a narrow column.
 */
export function ProCard({
  match,
  service,
  quote,
  frequency,
  href,
  regulars,
  name = match.cleaner.name,
}: {
  match: Match;
  service: Service;
  /** This pro's price for this exact booking, from pricing.ts. */
  quote: FeeQuote;
  frequency: Frequency;
  href: string;
  /** Households with an accepted introduction to this pro, any service. */
  regulars?: number;
  /** The full name, or first name and initial for someone not signed in. */
  name?: string;
}) {
  const c = match.cleaner;
  const first = c.name.split(" ")[0];
  const others = c.services.filter((o) => o.id !== service.id).length;
  return (
    <div className="@container">
      <article className="flex flex-col gap-5 rounded border border-border bg-surface p-5 @2xl:flex-row @2xl:items-start @2xl:gap-6">
        <Avatar name={c.name} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl">
                <Link href={href} className="text-text no-underline hover:underline">
                  {name}
                </Link>
              </h2>
              <Stamp title="ID, right to work, Basic DBS and liability insurance seen in person" />
            </div>
            {c.headline ? <p className="text-text-2">&ldquo;{c.headline}&rdquo;</p> : null}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-text-2">
            {match.reasons.map((r) => (
              <li key={r} className="flex items-center gap-2">
                <Tick size={16} className="shrink-0 text-accent-ink" />
                {r}
              </li>
            ))}
            {regulars ? (
              <li className="flex items-center gap-2">
                <Tick size={16} className="shrink-0 text-accent-ink" />
                {regulars} regular {regulars === 1 ? "household" : "households"}
              </li>
            ) : null}
          </ul>
          {match.exactSlots.length ? (
            <ul className="flex flex-wrap gap-2" aria-label="Free in your windows">
              {match.exactSlots.map((s) => (
                <li key={slotShort(s)} className="chip rounded-full bg-surface-3 px-3 py-1 font-mono text-xs">
                  {slotShort(s)}
                </li>
              ))}
            </ul>
          ) : null}
          {others ? <p className="text-xs text-muted">Also does {others === 1 ? "one other service" : `${others} other services`} on Fixture.</p> : null}
        </div>
        <div className="flex flex-col gap-3 border-t border-border pt-4 @2xl:w-60 @2xl:shrink-0 @2xl:border-l @2xl:border-t-0 @2xl:pl-6 @2xl:pt-0">
          <div className="tnum">
            <p className="text-2xl font-bold leading-tight">{formatPence(quote.totalPence)} a visit</p>
            <p className="text-xs text-text-2">
              {hoursLabel(quote.hours)}, {frequencyLabel(frequency)}. {formatPence(quote.proSharePence)} of it to {first}, at {formatPence(quote.ratePence)} an hour; {formatPence(quote.feePence)} to Fixture.
            </p>
          </div>
          <LinkButton href={href} className="w-full">
            See profile and ask
          </LinkButton>
        </div>
      </article>
    </div>
  );
}
