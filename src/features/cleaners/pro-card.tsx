import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { photoUrl } from "@/lib/photos";
import { Stamp } from "@/components/stamp";
import { LinkButton } from "@/components/button";
import { Bone } from "@/components/skeleton";
import { Tick } from "@/components/tick";
import { formatPence } from "@/lib/money";
import type { FeeQuote } from "@/lib/pricing";
import type { Service } from "@/lib/services";
import { frequencyLabel, hoursLabel, slotShort, type Frequency } from "@/lib/slots";
import type { ProProof } from "@/features/reviews/rules";
import { ProofLine } from "@/features/reviews/score";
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
  proof,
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
  /**
   * What stands under the name: the pro's score from verified reviews when they have one and reviews are shown,
   * "New on Fixture" when they have not worked through it yet, otherwise nothing. Never an empty row of stars.
   */
  proof?: ProProof;
  /** The full name, or first name and initial for someone not signed in. */
  name?: string;
}) {
  const c = match.cleaner;
  const first = c.name.split(" ")[0];
  const others = c.services.filter((o) => o.id !== service.id).length;
  return (
    <div className="@container">
      <article className="flex flex-col gap-4 rounded border border-border bg-surface p-4 @md:p-5 @2xl:flex-row @2xl:items-start @2xl:gap-6">
        {/* A column of its own when the card is wide; beside the name on a phone, where a row of its own costs a screen. */}
        <span className="hidden @2xl:block">
          <Avatar name={c.name} src={photoUrl(c.id, c.photo_version)} size="lg" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <span className="@2xl:hidden">
                <Avatar name={c.name} src={photoUrl(c.id, c.photo_version)} />
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl">
                  <Link href={href} className="text-text no-underline hover:underline">
                    {name}
                  </Link>
                </h2>
                <Stamp title="ID, right to work, Basic DBS and liability insurance seen in person" />
              </div>
            </div>
            {proof ? <ProofLine proof={proof} /> : null}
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

/** The card while the list loads: the same frame and columns, with blocks where the name, reasons and price go. */
export function ProCardSkeleton() {
  return (
    <div className="@container">
      <div className="flex flex-col gap-4 rounded border border-border bg-surface p-4 @md:p-5 @2xl:flex-row @2xl:items-start @2xl:gap-6">
        <Bone shape="circle" className="hidden size-16 @2xl:block" />
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex items-center gap-3">
            <Bone shape="circle" className="size-12 @2xl:hidden" />
            <Bone className="h-6 w-40" />
          </div>
          <Bone className="h-4 w-3/4" />
          <Bone className="h-4 w-1/2" />
          <div className="flex gap-2">
            <Bone shape="pill" className="h-6 w-16" />
            <Bone shape="pill" className="h-6 w-16" />
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-border pt-4 @2xl:w-60 @2xl:shrink-0 @2xl:border-l @2xl:border-t-0 @2xl:pl-6 @2xl:pt-0">
          <Bone className="h-8 w-36" />
          <Bone className="h-4 w-full" />
          <Bone shape="pill" className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}
