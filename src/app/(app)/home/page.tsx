import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { LinkButton } from "@/components/button";
import { EmptyState, Notice } from "@/components/feedback";
import { Status } from "@/components/status";
import { getCleanerProfile, isCleanerComplete } from "@/features/cleaners";
import { getHouseholdProfile, isHouseholdReady } from "@/features/households";
import { listForCleaner, listForHousehold, type Introduction } from "@/features/introductions";
import { relativeTime, formatDateTime } from "@/lib/dates";
import { formatPence } from "@/lib/money";
import { lockedQuote } from "@/lib/pricing";
import { serviceById } from "@/lib/services";
import { frequencyLabel, hoursLabel, slotLabel } from "@/lib/slots";
import { getProPayouts } from "@/features/payments/queries";
import { describeVisit, listUnconfirmedForHousehold, listUpcomingForCleaner, VisitList } from "@/features/visits";
import { ConfirmEmailNotice } from "@/features/auth";
import { requireUser } from "@/server/auth/session";
import { cardFormConfig } from "@/server/payments";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  const user = await requireUser("/home");
  if (user.role === "admin") redirect("/admin");
  const home = user.role === "cleaner" ? <CleanerHome userId={user.id} name={user.name} /> : <HouseholdHome userId={user.id} name={user.name} />;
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
        <p className="text-text-2">{profile?.postcode ? `${profile.postcode}, ${hoursLabel(profile.hours)} ${frequencyLabel(profile.frequency)}` : "No home details yet."}</p>
      </header>

      {!isHouseholdReady(profile) ? (
        <Notice tone="warn" title="Tell us when the clean could happen.">
          Pros are matched by district and slot, so we need both before we can show anyone. <Link href="/account?next=/find">Set your slots</Link>.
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
            <IntroCard key={i.id} intro={i} who={i.cleaner_name} />
          ))}
        </section>
      ) : null}

      {open.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Waiting for an answer</h2>
          {open.map((i) => (
            <IntroCard key={i.id} intro={i} who={i.cleaner_name} />
          ))}
        </section>
      ) : null}

      {!active.length && !open.length ? (
        <EmptyState
          title="You have not asked anyone yet."
          action={isHouseholdReady(profile) ? <LinkButton href="/find">Find a pro</LinkButton> : <LinkButton href="/account?next=/find">Set your slots first</LinkButton>}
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

function CleanerHome({ userId, name }: { userId: string; name: string }) {
  const profile = getCleanerProfile(userId);
  const intros = listForCleaner(userId);
  const waiting = intros.filter((i) => i.status === "requested");
  const active = intros.filter((i) => i.status === "accepted");
  const complete = isCleanerComplete(profile);
  const now = new Date();
  const upcoming = listUpcomingForCleaner(userId, now);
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

      {profile?.status === "pending" ? (
        <Notice tone="warn" title={complete ? "Your profile is being vetted." : "Finish your profile so we can vet it."}>
          {complete ? (
            <>We check ID, Basic DBS and insurance in person, then approve. Most are done within three days. Households cannot see you until then.</>
          ) : (
            <>
              A headline, a service and rate, your district, the districts you cover and the windows you are free are all needed. <Link href="/account">Finish it now</Link>.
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

      {upcoming.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Your next two weeks</h2>
          <VisitList visits={upcoming} viewer="pro" now={now} cardConfig={cardFormConfig()} />
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl">Requests waiting for you</h2>
        {waiting.length ? (
          waiting.map((i) => <IntroCard key={i.id} intro={i} who={i.household_name} />)
        ) : (
          <EmptyState title="No requests yet.">
            Households see you once your profile is approved and your districts and availability are set. Requests land here, and you answer each one with accept or decline.
          </EmptyState>
        )}
      </section>

      {active.length ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl">Your regulars</h2>
          {active.map((i) => (
            <IntroCard key={i.id} intro={i} who={i.household_name} />
          ))}
        </section>
      ) : null}
    </div>
  );
}

function IntroCard({ intro, who }: { intro: Introduction; who: string }) {
  return (
    <Link href={`/introductions/${intro.id}`} className="flex flex-col gap-3 rounded border border-border bg-surface p-4 text-text no-underline hover:border-border-strong hover:no-underline sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <Avatar name={who} />
        <div className="flex flex-col">
          <span className="font-bold">{who}</span>
          <span className="text-text-2">
            {serviceById(intro.service).name}, {slotLabel({ day: intro.day, window: intro.window })}. {hoursLabel(intro.hours)}, {frequencyLabel(intro.frequency)}, <span className="tnum">{formatPence(lockedQuote(intro.rate_pence, intro.fee_pence, intro.fee_visit_pence, intro.hours).totalPence)}</span> a visit.
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted" title={formatDateTime(intro.created_at)}>
          {relativeTime(intro.created_at)}
        </span>
        <Status kind={intro.status} />
      </div>
    </Link>
  );
}
