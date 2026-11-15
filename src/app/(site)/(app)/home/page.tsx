import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LinkButton } from "@/components/button";
import { EmptyState, Notice } from "@/components/feedback";
import { getCleanerProfile, isCleanerComplete } from "@/features/cleaners";
import { getHouseholdProfile, isHouseholdReady } from "@/features/households";
import { IntroductionCard, listForCleaner, listForHousehold } from "@/features/introductions";
import { formatPence } from "@/lib/money";
import { slotShort } from "@/lib/slots";
import { getProPayouts } from "@/features/payments/queries";
import { AnswerMoveButtons, describeVisit, listMovesWaitingForCleaner, listReportedForCleaner, listUnconfirmedForHousehold, listUpcomingForCleaner, VisitList } from "@/features/visits";
import { ConfirmEmailNotice } from "@/features/auth";
import { requireUser } from "@/server/auth/session";
import { cardFormConfig } from "@/server/payments";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage({ searchParams }: PageProps<"/home">) {
  const user = await requireUser("/home");
  if (user.role === "admin") redirect("/admin");
  const { profile } = await searchParams;
  const saved = profile === "sent" || profile === "saved" || profile === "review" ? profile : undefined;
  const home = user.role === "cleaner" ? <CleanerHome userId={user.id} name={user.name} saved={saved} /> : <HouseholdHome userId={user.id} name={user.name} />;
  if (user.emailVerified) return home;
  return (
    <div className="flex flex-col gap-8">
      <ConfirmEmailNotice email={user.email} />
      {home}
    </div>
  );
}

function HouseholdHome({ userId, name }: { userId: string; name: string }) {
  const profile = getHouseholdProfile(userId);
  const intros = listForHousehold(userId);
  const open = intros.filter((i) => i.status === "requested");
  const active = intros.filter((i) => i.status === "accepted");
  const now = new Date();
  const unconfirmed = listUnconfirmedForHousehold(userId, now);
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">{`${name.split(" ")[0]}’s home`}</h1>
        <p className="text-text-2">
          {profile?.postcode ? `${profile.postcode}.${profile.slots.length ? ` Your windows: ${profile.slots.map(slotShort).join(", ")}.` : ""}` : "No home details yet."}
        </p>
      </header>

      {!isHouseholdReady(profile) ? (
        <Notice tone="warn" title="Tell us when someone could come.">
          Pros are matched by district and window, so we need both before we can show anyone. <Link href="/find">Pick your windows</Link>.
        </Notice>
      ) : null}

      {unconfirmed.length ? (
        <Notice tone="warn" title={unconfirmed.length === 1 ? "A visit coming up is not confirmed." : `${unconfirmed.length} visits coming up are not confirmed.`}>
          <ul className="flex flex-col gap-1">
            {unconfirmed.map((v) => (
              <li key={v.id}>
                <Link href={`/introductions/${v.introduction_id}`}>{describeVisit(v, "household", now).when}</Link>: {describeVisit(v, "household", now).line}
              </li>
            ))}
          </ul>
        </Notice>
      ) : null}

      {active.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Your pros</h2>
          {active.map((i) => (
            <IntroductionCard key={i.id} intro={i} who={i.cleaner_name} />
          ))}
        </section>
      ) : null}

      {open.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Waiting for an answer</h2>
          {open.map((i) => (
            <IntroductionCard key={i.id} intro={i} who={i.cleaner_name} />
          ))}
        </section>
      ) : null}

      {!active.length && !open.length ? (
        <EmptyState
          title="You have not asked anyone yet."
          action={<LinkButton href="/find">{isHouseholdReady(profile) ? "Find a pro" : "Pick your windows"}</LinkButton>}
          secondary={intros.length ? <Link href="/introductions">See past introductions</Link> : undefined}
        >
          Pick a slot and see who is free. Introductions appear here once you ask, and the pro’s number appears once they accept.
        </EmptyState>
      ) : (
        <div>
          <LinkButton href="/find" variant="secondary">
            Find another pro
          </LinkButton>
        </div>
      )}
    </div>
  );
}

/**
 * saved: the profile form sends a pro here, "sent" the first time it is complete and "saved" after that; "review" when
 * the save changed their documents after a decision, which puts the profile back in the queue.
 */
function CleanerHome({ userId, name, saved }: { userId: string; name: string; saved?: "sent" | "saved" | "review" }) {
  const profile = getCleanerProfile(userId);
  const intros = listForCleaner(userId);
  const waiting = intros.filter((i) => i.status === "requested");
  const active = intros.filter((i) => i.status === "accepted");
  const complete = isCleanerComplete(profile);
  const now = new Date();
  const upcoming = listUpcomingForCleaner(userId, now);
  // Moves a household asked for and this pro has yet to answer, however far off; and visits reported as missed.
  const moves = listMovesWaitingForCleaner(userId).filter((v) => describeVisit(v, "pro", now).answerMove);
  const reported = listReportedForCleaner(userId, now);
  const payouts = getProPayouts(userId);
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">{`${name.split(" ")[0]}, your week`}</h1>
        <p className="text-text-2">
          {profile ? (
            <>
              {profile.services.length} {profile.services.length === 1 ? "service" : "services"} from {formatPence(profile.rate_pence)} an hour to you, {active.length} active {active.length === 1 ? "slot" : "slots"}.
            </>
          ) : null}
        </p>
      </header>

      {saved === "sent" && profile?.status === "pending" && complete ? (
        <Notice tone="ok" title="Profile sent. Next, we vet it.">
          We check your ID, Basic DBS and insurance in person and email you to arrange it. Most pros are approved within three days, and households in your districts can ask you from then on.
        </Notice>
      ) : saved === "review" && profile?.status === "pending" ? (
        <Notice tone="warn" title="Saved. Your documents changed, so we look again.">
          We check the new DBS or insurance details before households can find you or ask you again, and email you to arrange it. The households you already visit carry on as before.
        </Notice>
      ) : saved ? (
        <Notice tone="ok" title="Profile saved.">
          {profile?.status === "approved" ? "Households in your districts see the change now." : "Households see these details once you are approved."} <Link href="/account">Edit it again</Link>.
        </Notice>
      ) : null}
      {profile?.status === "pending" && !(saved === "sent" && complete) && saved !== "review" ? (
        <Notice tone="warn" title={complete ? "Your profile is being vetted." : "Finish your profile so we can vet it."}>
          {complete ? (
            <>We check ID, Basic DBS and insurance in person, then approve. Most are done within three days. Households cannot see you until then.</>
          ) : (
            <>
              We need a headline, a service and rate, your district, the districts you cover and the windows you are free. <Link href="/account">Finish it now</Link>.
            </>
          )}
        </Notice>
      ) : null}
      {profile?.status === "approved" ? (
        <Notice tone="ok" title="Approved. Households in your districts can see you.">
          Keep your free windows honest and answer requests within two days.
        </Notice>
      ) : null}
      {profile?.status === "paused" ? (
        <Notice tone="warn" title="Your profile is paused.">
          {profile.status_reason || "Households cannot see you until it is lifted."} Email us when you are ready to go again.
        </Notice>
      ) : null}
      {profile?.status === "rejected" ? (
        <Notice tone="danger" title="We could not approve your profile.">
          {profile.status_reason || "Email us and we will explain what was missing."} If your documents change, update them and we take another look.
        </Notice>
      ) : null}

      {profile?.status === "approved" && payouts.status !== "enabled" ? (
        <Notice tone="warn" title="Set up payouts so your visits can be confirmed.">
          Households&apos; cards are only held once Stripe can pay you. <Link href="/account#payouts">Set up payouts on Your profile</Link>.
        </Notice>
      ) : null}

      {moves.length ? (
        <Notice tone="warn" title={moves.length === 1 ? "A household asks to move a visit." : `${moves.length} households ask to move a visit.`}>
          <ul className="flex flex-col gap-1">
            {moves.map((v) => {
              const view = describeVisit(v, "pro", now);
              return (
                <li key={v.id} className="flex flex-col items-start gap-2">
                  <span>
                    <Link href={`/introductions/${v.introduction_id}`}>{view.when}</Link>: {view.moveLine}
                  </span>
                  {/* The answer is given here, where the pro is told there is one to give. */}
                  {view.answerMove ? <AnswerMoveButtons visitId={v.id} moveId={view.answerMove.moveId} to={view.answerMove.to} /> : null}
                </li>
              );
            })}
          </ul>
        </Notice>
      ) : null}

      {/* A request has two days to be answered, so one that is waiting comes before the fortnight's list, not under it. */}
      {waiting.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Requests waiting for you</h2>
          {waiting.map((i) => (
            <IntroductionCard key={i.id} intro={i} who={i.household_name} />
          ))}
        </section>
      ) : null}

      {upcoming.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Your next two weeks</h2>
          <VisitList visits={upcoming} viewer="pro" now={now} cardConfig={cardFormConfig()} facts={{ payoutsOn: payouts.status === "enabled" }} nameHousehold />
        </section>
      ) : null}

      {reported.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Reported as missed</h2>
          <p className="measure text-text-2">A household said nobody came. If you did go, or something stopped you, tell Fixture the same day.</p>
          <VisitList visits={reported} viewer="pro" now={now} cardConfig={cardFormConfig()} facts={{ payoutsOn: payouts.status === "enabled" }} nameHousehold />
        </section>
      ) : null}

      {waiting.length ? null : (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Requests waiting for you</h2>
          <EmptyState title="No requests yet.">
            Households see you once your profile is approved and your districts and availability are set. Requests land here, and you answer each one with accept or decline.
          </EmptyState>
        </section>
      )}

      {active.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Your regulars</h2>
          {active.map((i) => (
            <IntroductionCard key={i.id} intro={i} who={i.household_name} />
          ))}
        </section>
      ) : null}
    </div>
  );
}
