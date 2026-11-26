import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/feedback";
import { Status } from "@/components/status";
import { DataPanel } from "@/features/account/data-panel";
import { ConfirmEmailNotice } from "@/features/auth";
import { CleanerForm, getCleanerProfile, getTaxDetails, TaxForm } from "@/features/cleaners";
import { BreakForm } from "@/features/cleaners/break-form";
import { InviteCard } from "@/features/cleaners/invite-card";
import { PhotoForm } from "@/features/cleaners/photo-form";
import { BRAND } from "@/lib/brand";
import { photoUrl } from "@/lib/photos";
import { londonDate } from "@/lib/visits";
import { getHouseholdProfile, HouseholdForm } from "@/features/households";
import { CardPanel, PayoutsPanel } from "@/features/payments/panels";
import { getHouseholdBilling, getProPayouts } from "@/features/payments/queries";
import { safeNext } from "@/features/auth/schema";
import { requireUser } from "@/server/auth/session";
import { cardFormConfig, paymentsMode } from "@/server/payments";

export const metadata: Metadata = { title: "Your details" };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const user = await requireUser("/account");
  const sp = await searchParams;
  const welcome = Boolean(sp.welcome);
  const next = (typeof sp.next === "string" && safeNext(sp.next, "")) || undefined;

  if (user.role === "admin") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl">Admin account</h1>
        <p className="text-text-2">
          Signed in as {user.email}. The admin has no profile; everything you need is in the <Link href="/admin">admin</Link>.
        </p>
      </div>
    );
  }

  if (user.role === "cleaner") {
    const profile = getCleanerProfile(user.id);
    if (!profile) return null;
    const payouts = getProPayouts(user.id);
    const today = londonDate(new Date());
    return (
      <div className="flex flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl">Your profile</h1>
          <div className="flex flex-wrap items-center gap-3 text-text-2">
            <Status kind={profile.status === "pending" ? "vetting" : profile.status} />
            {profile.status_reason ? <span>{profile.status_reason}</span> : null}
            {profile.status === "approved" ? <Link href={`/pros/${user.id}`}>See your profile as households do</Link> : null}
          </div>
        </header>
        {/* The welcome step is about the profile; the reminder waits for the next visit. */}
        {!user.emailVerified && !welcome ? <ConfirmEmailNotice email={user.email} /> : null}
        {welcome ? (
          <Notice tone="info" title={`Welcome, ${user.name.split(" ")[0]}.`}>
            Fill this in once. We vet it in person, then households in your districts can ask you for a regular slot. You set your rate; Fixture adds its fee on top and never takes from your side.
          </Notice>
        ) : null}
        {sp.payouts === "wait" ? (
          <Notice tone="warn" title="Try again in an hour.">The link to Stripe was asked for many times in the last hour, so it is paused for now.</Notice>
        ) : sp.payouts ? (
          payouts.status === "enabled" ? (
            <Notice tone="ok" title="Payouts are on.">Your waiting visits can now be confirmed. Stripe pays your share after each one.</Notice>
          ) : (
            <Notice tone="warn" title="Payouts are not on yet.">Stripe still needs something from you. Continue below when you are ready.</Notice>
          )
        ) : null}
        <PhotoForm name={user.name} src={photoUrl(user.id, profile.photo_version)} />
        {profile.status === "approved" ? <BreakForm awayUntil={profile.away_until && profile.away_until >= today ? profile.away_until : null} today={today} /> : null}
        {profile.status === "approved" || payouts.status !== "none" ? <PayoutsPanel payouts={payouts} hasDashboard={paymentsMode() === "stripe"} /> : null}
        <CleanerForm profile={profile} />
        <TaxForm saved={getTaxDetails(user.id)} />
        <InviteCard link={`${BRAND.url}/for-pros?ref=${user.id}`} />
        <DataPanel />
      </div>
    );
  }

  const profile = getHouseholdProfile(user.id);
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl">Your details</h1>
        <p className="text-text-2">What your pro sees once they accept.</p>
      </header>
      {!user.emailVerified && !welcome ? <ConfirmEmailNotice email={user.email} /> : null}
      {welcome ? (
        <Notice tone="info" title={`Welcome, ${user.name.split(" ")[0]}.`}>
          Tick the windows the work could happen in and save. Then Find a pro shows only people who cover {profile?.district || "your district"} and are free then.
        </Notice>
      ) : null}
      {sp.card === "same" ? (
        <Notice tone="ok" title="Card saved.">
          That is the card you already had. A visit it could not hold is tried again once a day; to try one now, save a different card.
        </Notice>
      ) : sp.card ? (
        <Notice tone="ok" title="Card saved.">Every visit from now is held on it. Any visit your old card could not hold has been tried again.</Notice>
      ) : null}
      <HouseholdForm profile={profile} next={next ?? (welcome ? "/find" : undefined)} />
      {welcome ? null : <CardPanel card={getHouseholdBilling(user.id).card} config={cardFormConfig()} />}
      {welcome ? null : <DataPanel />}
    </div>
  );
}
