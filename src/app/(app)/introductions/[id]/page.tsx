import type { Metadata } from "next";
import { serviceById } from "@/lib/services";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/button";
import { Notice } from "@/components/feedback";
import { PriceSplit } from "@/components/price";
import { lockedQuote } from "@/lib/pricing";
import { Status } from "@/components/status";
import { EndForm, RespondForm, getIntroduction, withdrawIntroduction } from "@/features/introductions";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { frequencyLabel, hoursLabel, slotLabel } from "@/lib/slots";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Introduction" };

export default async function IntroductionPage({ params, searchParams }: PageProps<"/introductions/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/introductions/${id}`);
  const intro = getIntroduction(id);
  if (!intro) notFound();
  const mine = user.role === "admin" || intro.household_id === user.id || intro.cleaner_id === user.id;
  if (!mine) notFound();
  const sp = await searchParams;
  const isCleaner = user.role === "cleaner";
  const other = isCleaner ? intro.household_name : intro.cleaner_name;
  const slot = slotLabel({ day: intro.day, window: intro.window });

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <article className="flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <p className="text-xs tracking-label text-text-2">Introduction</p>
          <h1 className="text-3xl">
            {intro.household_name} and {intro.cleaner_name}
          </h1>
          <div className="flex flex-wrap items-center gap-3">
            <Status kind={intro.status} />
            <span className="text-text-2" title={formatDateTime(intro.created_at)}>
              Sent {relativeTime(intro.created_at)}
              {intro.created_by === "admin" ? " by Fixture" : ""}
              {intro.decided_at ? `, answered ${relativeTime(intro.decided_at)}` : ""}
            </span>
          </div>
        </header>

        {sp.sent ? <Notice tone="ok" title={`Sent to ${intro.cleaner_name}.`}>They answer within two days. You will see it here and on your home.</Notice> : null}
        {sp.accepted ? <Notice tone="ok" title="Accepted.">Numbers are now shown on both sides. Agree the first visit by text or a call.</Notice> : null}
        {sp.declined ? <Notice tone="info" title="Declined.">The household can ask someone else straight away.</Notice> : null}
        {sp.withdrawn ? <Notice tone="info" title="Withdrawn.">The pro has been told it is no longer needed.</Notice> : null}
        {sp.ended ? <Notice tone="info" title="Ended.">The slot stops from the next visit.</Notice> : null}
        {sp.stale ? <Notice tone="info" title="Already done.">This request was already answered, so nothing changed. The status below is up to date.</Notice> : null}
        {sp.already ?<Notice tone="info" title="You had already asked.">This is the request that is still open.</Notice> : null}

        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
          <dt className="font-bold">Service</dt>
          <dd>{serviceById(intro.service).name}</dd>
          <dt className="font-bold">Slot</dt>
          <dd>{slot}</dd>
          <dt className="font-bold">Visit</dt>
          <dd>
            {hoursLabel(intro.hours)}, {frequencyLabel(intro.frequency)}
          </dd>
          <dt className="font-bold">Where</dt>
          <dd>
            {intro.household_district}
            {intro.status === "accepted" || user.role === "admin" || !isCleaner ? `, ${intro.household_postcode}` : ""}
            {intro.status === "accepted" && intro.household_address_line && (isCleaner || user.role === "admin") ? `, ${intro.household_address_line}` : ""}
          </dd>
          {intro.household_note ? (
            <>
              <dt className="font-bold">From {intro.household_name.split(" ")[0]}</dt>
              <dd className="whitespace-pre-line">{intro.household_note}</dd>
            </>
          ) : null}
          {intro.cleaner_note ? (
            <>
              <dt className="font-bold">From {intro.cleaner_name.split(" ")[0]}</dt>
              <dd className="whitespace-pre-line">{intro.cleaner_note}</dd>
            </>
          ) : null}
          {intro.status === "accepted" && isCleaner && intro.household_notes ? (
            <>
              <dt className="font-bold">About the home</dt>
              <dd className="whitespace-pre-line">{intro.household_notes}</dd>
            </>
          ) : null}
        </dl>

        {intro.status === "accepted" ? (
          <section className="rounded border border-ok/30 bg-ok-tint p-4">
            <h2 className="text-lg">Get in touch</h2>
            <p className="text-text-2">
              {other}: <strong className="font-mono text-text">{(isCleaner ? intro.household_phone : intro.cleaner_phone) || "no number given, Fixture will pass a message"}</strong>
            </p>
            <p className="pt-2 text-xs text-muted">Agree the first visit between you. Payment is by the card link Fixture sends after each clean.</p>
          </section>
        ) : null}
      </article>

      <aside className="flex h-fit flex-col gap-6 rounded border border-border bg-surface p-6">
        <PriceSplit quote={lockedQuote(intro.rate_pence, intro.fee_pence, intro.fee_visit_pence, intro.hours)} frequency={intro.frequency} />
        {isCleaner && intro.status === "requested" ? <RespondForm id={intro.id} householdName={intro.household_name.split(" ")[0]} /> : null}
        {!isCleaner && intro.status === "requested" ? (
          <form action={withdrawIntroduction} className="flex flex-col gap-2">
            <input type="hidden" name="id" value={intro.id} />
            <Button type="submit" variant="secondary">
              Withdraw this request
            </Button>
            <p className="text-xs text-muted">{intro.cleaner_name.split(" ")[0]} has not answered yet. Withdrawing tells them it is no longer needed.</p>
          </form>
        ) : null}
        {intro.status === "accepted" ? <EndForm id={intro.id} otherName={other.split(" ")[0]} slot={slot} /> : null}
        {intro.status === "declined" && !isCleaner ? (
          <p className="text-text-2">
            <Link href={`/find?service=${intro.service}`}>Find another pro</Link> who is free then.
          </p>
        ) : null}
      </aside>
    </div>
  );
}
