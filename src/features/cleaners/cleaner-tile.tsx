import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Stamp } from "@/components/stamp";
import { LinkButton } from "@/components/button";
import { IconArrowRight } from "@/components/icons";
import { Tick } from "@/components/tick";
import { formatPence } from "@/lib/money";
import { cleanerSharePence, visitPricePence } from "@/lib/money";
import { frequencyLabel, hoursLabel, slotShort, type Frequency } from "@/lib/slots";
import type { Match } from "./matching";

/** The introduction card, on screen: who, what they charge for this exact slot, and why they are on the list. */
export function CleanerTile({ match, hours, frequency, href }: { match: Match; hours: number; frequency: Frequency; href: string }) {
  const c = match.cleaner;
  return (
    <article className="flex flex-col gap-4 rounded border border-border bg-surface p-4">
      <div className="flex items-start gap-3">
        <Avatar name={c.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg leading-tight">
              <Link href={href} className="text-text no-underline hover:underline">
                {c.name}
              </Link>
            </h2>
            <Stamp title="ID, Basic DBS and liability insurance seen in person" />
          </div>
          <p className="text-text-2">{c.headline}</p>
        </div>
      </div>
      <ul className="flex flex-col gap-1 text-text-2">
        {match.reasons.map((r) => (
          <li key={r} className="flex items-center gap-2">
            <Tick size={16} className="shrink-0 text-accent-ink" />
            {r}
          </li>
        ))}
      </ul>
      {match.exactSlots.length ? (
        <ul className="flex flex-wrap gap-2" aria-label="Free in your windows">
          {match.exactSlots.map((s) => (
            <li key={slotShort(s)} className="chip rounded border border-border-strong px-2 py-0.5 font-mono text-xs">
              {slotShort(s)}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="tnum rounded bg-accent-tint px-3 py-2 text-accent-ink">
        <p className="font-display text-xl font-bold">{formatPence(visitPricePence(c.rate_pence, hours))} a visit</p>
        <p className="text-xs">
          {hoursLabel(hours)} {frequencyLabel(frequency)}. {formatPence(cleanerSharePence(c.rate_pence, hours))} of it to {c.name.split(" ")[0]}, at {formatPence(c.rate_pence)} an hour.
        </p>
      </div>
      <div>
        <LinkButton href={href} variant="secondary" icon={<IconArrowRight size={18} />} iconPosition="end">
          See profile and ask
        </LinkButton>
      </div>
    </article>
  );
}
