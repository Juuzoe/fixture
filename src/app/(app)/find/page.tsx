import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/button";
import { EmptyState, Forbidden, NoMatches } from "@/components/feedback";
import { CleanerTile, FindFilters, listApprovedCleaners, rankCleaners, toMatchCleaner } from "@/features/cleaners";
import { getHouseholdProfile, isHouseholdReady } from "@/features/households";
import { WaitlistForm } from "@/features/households/waitlist-form";
import { districtLabel } from "@/lib/districts";
import { formatPence, pricePerHourPence } from "@/lib/money";
import { parseSlotsParam, slotLabel, slotShort, type Frequency } from "@/lib/slots";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Find a cleaner" };

export default async function FindPage({ searchParams }: PageProps<"/find">) {
  const user = await requireUser("/find");
  if (user.role === "cleaner") return <Forbidden requiredRole="household" />;
  if (user.role === "admin") return <Forbidden requiredRole="household" backHref="/admin" />;

  const profile = getHouseholdProfile(user.id);
  if (!isHouseholdReady(profile)) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl">Find a cleaner</h1>
        <EmptyState title="Tell us your slot first." action={<LinkButton href="/account?next=/find">Set your postcode and slots</LinkButton>}>
          Cleaners only appear for a district and a window. Two minutes on Your home, then this page fills in.
        </EmptyState>
      </div>
    );
  }

  const sp = await searchParams;
  const slotsFromUrl = parseSlotsParam(sp.slots);
  const slots = slotsFromUrl.length ? slotsFromUrl : profile.slots;
  const hours = Number(sp.hours) || profile.hours;
  const frequency: Frequency = sp.frequency === "fortnightly" ? "fortnightly" : sp.frequency === "weekly" ? "weekly" : profile.frequency;
  const maxRatePence = Number(sp.max) || undefined;
  const filtersActive = Boolean(sp.slots || sp.hours || sp.frequency || sp.max);

  const approved = listApprovedCleaners().map(toMatchCleaner);
  const query = { district: profile.district, slots, hours, frequency, maxRatePence };
  const matches = rankCleaners(query, approved);
  const coverAnyTime = rankCleaners({ ...query, slots: [], maxRatePence: undefined }, approved).length;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">Cleaners free for {districtLabel(profile.district)}</h1>
        <p className="text-text-2">
          Ranked by who lives closest and is free when you are. Every price is for {hours} hours {frequency === "weekly" ? "every week" : "every two weeks"}.
        </p>
      </header>

      <details open={matches.length === 0 || undefined} className="group rounded border border-border bg-surface">
        <summary className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 font-bold">
          <span>
            {slots.map(slotShort).join(", ")}. {hours} hours, {frequency}.{maxRatePence ? ` Up to ${formatPence(pricePerHourPence(maxRatePence))} an hour.` : ""}
          </span>
          <span className="text-link group-open:hidden">Change</span>
          <span className="hidden text-link group-open:inline">Close</span>
        </summary>
        <div className="border-t border-border">
          <FindFilters slots={slots} hours={hours} frequency={frequency} maxRatePence={maxRatePence} district={profile.district} />
        </div>
      </details>

      {matches.length ? (
        <section className="flex flex-col gap-4">
          <p className="text-text-2" aria-live="polite">
            <span className="tnum font-bold text-text">{matches.length}</span> {matches.length === 1 ? "cleaner is" : "cleaners are"} free for one of your windows.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {matches.map((m) => (
              <CleanerTile key={m.cleaner.id} match={m} hours={hours} frequency={frequency} href={`/cleaners/${m.cleaner.id}?hours=${hours}&frequency=${frequency}`} />
            ))}
          </div>
        </section>
      ) : coverAnyTime > 0 ? (
        <NoMatches
          what="cleaners"
          filters={[...slots.map((s) => slotLabel(s)), ...(maxRatePence ? [`Up to ${formatPence(pricePerHourPence(maxRatePence))} an hour`] : [])]}
          total={coverAnyTime}
          clearHref="/find"
        >
          <p className="text-text-2">
            {coverAnyTime} {coverAnyTime === 1 ? "cleaner covers" : "cleaners cover"} {profile.district} in other windows. Tick more windows above, or <Link href="/account">change your usual slots</Link>.
          </p>
        </NoMatches>
      ) : (
        <EmptyState title={`No cleaner covers ${profile.district} yet.`}>
          <p>We add cleaners district by district. Leave your email and we tell you the day one joins who is free in your window.</p>
          <div className="pt-4">
            <WaitlistForm postcode={profile.postcode} email={user.email} />
          </div>
          {filtersActive ? (
            <p className="pt-2 text-xs">
              <Link href="/find">Clear filters</Link>
            </p>
          ) : null}
        </EmptyState>
      )}
    </div>
  );
}
