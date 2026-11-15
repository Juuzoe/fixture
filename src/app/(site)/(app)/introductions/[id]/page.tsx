import type { Metadata } from "next";
import { serviceById } from "@/lib/services";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmitButton } from "@/components/button";
import { Notice } from "@/components/feedback";
import { PriceSplit } from "@/components/price";
import { lockedQuote } from "@/lib/pricing";
import { Status } from "@/components/status";
import { EndForm, RespondForm, getIntroduction, withdrawIntroduction } from "@/features/introductions";
import { formatDateTime, relativeTime } from "@/lib/dates";
import { formatPence } from "@/lib/money";
import { firstName } from "@/lib/names";
import { frequencyLabel, hoursLabel, slotLabel } from "@/lib/slots";
import { isLateCancellation, visitLabel } from "@/lib/visits";
import { describeVisit, listVisitsForIntroduction, NoShowFollowUp, VisitList } from "@/features/visits";
import { canReview, countPaidVisits, getReviewForIntroduction, ReviewPanel } from "@/features/reviews";
import { getHouseholdBilling, getProPayouts } from "@/features/payments/queries";
import { requireUser } from "@/server/auth/session";
import { reviewsArePublic } from "@/server/env";
import { cardFormConfig } from "@/server/payments";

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
  const otherPhone = isCleaner ? intro.household_phone : intro.cleaner_phone;
  const slot = slotLabel({ day: intro.day, window: intro.window });
  const now = new Date();
  const viewer = user.role === "admin" ? "admin" : isCleaner ? "pro" : "household";
  // Whether this side has a card or payouts: a visit's line must not promise a hold that cannot be placed.
  const moneyFacts =
    viewer === "household" ? { hasCard: Boolean(getHouseholdBilling(intro.household_id).card) } : viewer === "pro" ? { payoutsOn: getProPayouts(intro.cleaner_id).status === "enabled" } : {};
  const visits = listVisitsForIntroduction(intro.id);
  // Visits still to come in full, cancelled ones included so nobody turns up; the last few that are over, newest first.
  const upcoming = visits.filter((v) => new Date(v.ends_at) > now);
  const past = visits.filter((v) => !upcoming.includes(v)).reverse().slice(0, 6);
  const cancelled = typeof sp.cancelled === "string" ? visits.find((v) => v.id === sp.cancelled) : undefined;
  const confirmed = typeof sp.confirmed === "string" ? visits.find((v) => v.id === sp.confirmed) : undefined;
  // The visit a skip, a move or a no-show report just changed, as this side now sees it.
  const changed = (key: string) => {
    const visit = typeof sp[key] === "string" ? visits.find((v) => v.id === sp[key]) : undefined;
    return visit ? describeVisit(visit, viewer, now) : undefined;
  };
  const skipped = changed("skipped");
  const moveAsked = changed("moveAsked");
  const moveWithdrawn = changed("moveWithdrawn");
  const moved = changed("moved");
  const moveDeclined = changed("moveDeclined");
  const reported = changed("reported");
  // For a week after a household says nobody came, it sees who else is free in the slot.
  const missed = viewer === "household" ? visits.filter((v) => v.no_show_reported_at && now.getTime() - new Date(v.no_show_reported_at).getTime() < 7 * 86_400_000).at(-1) : undefined;
  // Ending cancels every visit to come under the usual rules, so a held one under 24 hours away costs the household half.
  const lateNext = viewer === "household" ? upcoming.find((v) => v.status === "confirmed" && isLateCancellation(v.starts_at, now)) : undefined;
  // The household is asked for a review once one of these visits is paid for; the same rule the action checks.
  const review = getReviewForIntroduction(intro.id);
  const mayReview = canReview({ viewerId: user.id, viewerRole: user.role, householdId: intro.household_id, paidVisits: countPaidVisits(intro.id) }).ok;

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

        {sp.sent ? <Notice tone="ok" title={`Sent to ${intro.cleaner_name}.`}>They answer within two days. We email you as soon as they do, and it shows here and on your home.</Notice> : null}
        {sp.accepted ? <Notice tone="ok" title="Accepted.">Numbers are now shown on both sides. Agree the first visit by text or a call.</Notice> : null}
        {sp.declined ? <Notice tone="info" title="Declined.">The household can ask someone else straight away.</Notice> : null}
        {sp.withdrawn ? <Notice tone="info" title="Withdrawn.">{firstName(intro.cleaner_name)} has been told it is no longer needed.</Notice> : null}
        {sp.ended ? <Notice tone="info" title="Ended.">The slot stops from the next visit.</Notice> : null}
        {sp.stale ? <Notice tone="info" title="Already done.">This request was already answered, so nothing changed. The status above is up to date.</Notice> : null}
        {sp.already ? <Notice tone="info" title="You had already asked.">This is the request that is still open.</Notice> : null}
        {cancelled ? (
          <Notice tone="info" title={`Visit cancelled: ${describeVisit(cancelled, viewer, now).when}.`}>
            {describeVisit(cancelled, viewer, now).line}
          </Notice>
        ) : null}
        {confirmed ? <Notice tone="ok" title={`Confirmed: ${describeVisit(confirmed, viewer, now).when}.`}>{describeVisit(confirmed, viewer, now).line}</Notice> : null}
        {skipped ? <Notice tone="info" title={`Skipped: ${skipped.when}.`}>{skipped.line}</Notice> : null}
        {moveAsked ? <Notice tone="ok" title={`Move asked: ${moveAsked.when}.`}>{moveAsked.moveLine ?? moveAsked.line}</Notice> : null}
        {moveWithdrawn ? <Notice tone="info" title="Request taken back.">The visit stays {moveWithdrawn.when}. {firstName(intro.cleaner_name)} has been told.</Notice> : null}
        {moved ? <Notice tone="ok" title={`Moved: now ${moved.when}.`}>{moved.moveLine ?? moved.line}</Notice> : null}
        {moveDeclined ? <Notice tone="info" title="Move declined.">The visit stays {moveDeclined.when}. {firstName(intro.household_name)} has been told.</Notice> : null}
        {reported ? <Notice tone="info" title={`Reported: nobody came, ${reported.when}.`}>{reported.line}</Notice> : null}
        {missed ? <NoShowFollowUp visit={missed} now={now} /> : null}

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
              <dt className="font-bold">From {firstName(intro.household_name)}</dt>
              <dd className="whitespace-pre-line wrap-anywhere">{intro.household_note}</dd>
            </>
          ) : null}
          {intro.cleaner_note ? (
            <>
              <dt className="font-bold">From {firstName(intro.cleaner_name)}</dt>
              <dd className="whitespace-pre-line wrap-anywhere">{intro.cleaner_note}</dd>
            </>
          ) : null}
          {intro.status === "accepted" && isCleaner && intro.household_notes ? (
            <>
              <dt className="font-bold">About the home</dt>
              <dd className="whitespace-pre-line wrap-anywhere">{intro.household_notes}</dd>
            </>
          ) : null}
        </dl>

        {intro.status === "accepted" ? (
          <section className="rounded border border-ok/30 bg-ok-tint p-4">
            <h2 className="text-lg">Get in touch</h2>
            <p className="text-text-2">
              {other}:{" "}
              {otherPhone ? (
                // A link, so a phone rings it on a tap.
                <a href={`tel:${otherPhone.replace(/[^\d+]/g, "")}`} className="font-mono font-bold">
                  {otherPhone}
                </a>
              ) : (
                <strong className="text-text">no number given, Fixture will pass a message</strong>
              )}
            </p>
            <p className="pt-2 text-xs text-muted">Agree the exact time inside the window between you. Each visit is held on the household&apos;s card up to six days before and charged after it.</p>
          </section>
        ) : null}

        {visits.length || intro.status === "accepted" ? (
          <section className="flex flex-col gap-3" aria-labelledby="visits-heading">
            <h2 id="visits-heading" className="text-xl">
              Visits
            </h2>
            {upcoming.length ? <VisitList visits={upcoming} viewer={viewer} now={now} cardConfig={cardFormConfig()} facts={moneyFacts} /> : <p className="text-text-2">No more visits are planned.</p>}
            {past.length ? (
              <>
                <h3 className="text-lg">Earlier</h3>
                <VisitList visits={past} viewer={viewer} now={now} cardConfig={cardFormConfig()} facts={moneyFacts} />
              </>
            ) : null}
            <p className="measure text-xs text-muted">
              A visit is confirmed once its price is held on the household&apos;s card, up to six days before. The hold is taken after the visit. A household cancelling under 24 hours before pays half, all of it to the pro; a pro cancelling costs the household nothing.
            </p>
            <p className="measure text-xs text-muted">
              With a day or more to go, a household can skip one visit at no cost, or ask to move it to another window that week, which the pro answers. If nobody comes, the household says so here, from the window opening until a day after it closes: the hold is released and nothing is charged.
            </p>
          </section>
        ) : null}

        <ReviewPanel
          viewer={viewer}
          viewerName={user.name}
          introductionId={intro.id}
          proId={intro.cleaner_id}
          proName={intro.cleaner_name}
          householdName={intro.household_name}
          review={review}
          mayReview={mayReview}
          shown={reviewsArePublic}
          // Beside the form it answers, not at the top of the page: the save comes back to #review, far below the fold.
          saved={
            sp.reviewed && viewer === "household" && review ? (
          <Notice tone="ok" title="Review saved.">
            {review.hidden
              ? "Fixture has hidden this review, so it stays off the profile until we have looked at it again."
              : reviewsArePublic
                ? `It is on ${firstName(intro.cleaner_name)}'s profile now, and counts in their score.`
                : "We have it. Reviews are not shown on profiles yet."}
          </Notice>
        ) : null
          }
        />
      </article>

      <aside className="flex h-fit flex-col gap-6 rounded border border-border bg-surface p-6">
        <PriceSplit quote={lockedQuote(intro.rate_pence, intro.fee_pence, intro.fee_visit_pence, intro.hours)} frequency={intro.frequency} who={isCleaner ? "you" : undefined} />
        {isCleaner && intro.status === "requested" ? <RespondForm id={intro.id} householdName={firstName(intro.household_name)} /> : null}
        {!isCleaner && intro.status === "requested" ? (
          <form action={withdrawIntroduction} className="flex flex-col gap-2">
            <input type="hidden" name="id" value={intro.id} />
            <SubmitButton variant="secondary">Withdraw this request</SubmitButton>
            <p className="text-xs text-muted">{firstName(intro.cleaner_name)} has not answered yet. Withdrawing tells them it is no longer needed.</p>
          </form>
        ) : null}
        {intro.status === "accepted" ? (
          <EndForm
            id={intro.id}
            otherName={firstName(other)}
            slot={slot}
            warning={lateNext ? `Your visit on ${visitLabel(lateNext.starts_at, lateNext.window)} is under 24 hours away, so half its price, ${formatPence(Math.round(lateNext.price_pence / 2))}, is charged and goes to ${firstName(intro.cleaner_name)}.` : undefined}
          />
        ) : null}
        {intro.status === "declined" && !isCleaner ? (
          <p className="text-text-2">
            <Link href={`/find?service=${intro.service}`}>Find another pro</Link> who is free then.
          </p>
        ) : null}
      </aside>
    </div>
  );
}
