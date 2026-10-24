import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/button";
import { EmptyState, Forbidden, NoMatches } from "@/components/feedback";
import { IconChevronRight } from "@/components/icons";
import { ServiceTabs } from "@/components/service-tabs";
import { FindFilters, listApprovedCleaners, ProCard, rankCleaners, toMatchCleaner } from "@/features/cleaners";
import { getHouseholdProfile, isHouseholdReady } from "@/features/households";
import { WaitlistForm } from "@/features/households/waitlist-form";
import { readMarket } from "@/features/cleaners/market";
import { countRegularsByCleaner } from "@/features/introductions";
import { quoteFee } from "@/lib/pricing";
import { districtLabel } from "@/lib/districts";
import { formatPence } from "@/lib/money";
import { hoursOptions, parseServiceParam, prosTitle, type ServiceId } from "@/lib/services";
import { frequencyLabel, hoursLabel, parseSlotsParam, slotLabel, slotShort, type Frequency } from "@/lib/slots";
import { countRecentCovers } from "@/features/visits";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Find a pro" };

export default async function FindPage({ searchParams }: PageProps<"/find">) {
  const user = await requireUser("/find");
  if (user.role === "cleaner") return <Forbidden requiredRole="household" />;
  if (user.role === "admin") return <Forbidden requiredRole="household" backHref="/admin" />;

  const sp = await searchParams;
  const service = parseServiceParam(sp.service);
  const profile = getHouseholdProfile(user.id);
  if (!isHouseholdReady(profile)) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl">Find a pro</h1>
        <EmptyState title="Tell us your slot first." action={<LinkButton href={`/account?next=${encodeURIComponent(`/find?service=${service.id}`)}`}>Set your postcode and slots</LinkButton>}>
          Pros only appear for a district and a window. Two minutes on Your home, then this page fills in.
        </EmptyState>
      </div>
    );
  }

  const slotsFromUrl = parseSlotsParam(sp.slots);
  const slots = slotsFromUrl.length ? slotsFromUrl : profile.slots;
  const askedHours = Number(sp.hours);
  // A household's usual hours are for a regular clean; every other service starts at its own typical length.
  const hours = hoursOptions(service).includes(askedHours) ? askedHours : service.id === "cleaning" ? profile.hours : service.hours.default;
  const askedFrequency = String(sp.frequency ?? "") as Frequency;
  const frequency: Frequency = service.frequencies.includes(askedFrequency)
    ? askedFrequency
    : service.frequencies.includes(profile.frequency)
      ? profile.frequency
      : service.defaultFrequency;
  const maxRatePence = Number(sp.max) || undefined;
  const filtersActive = Boolean(sp.slots || sp.hours || sp.frequency || sp.max);

  const approvedProfiles = listApprovedCleaners();
  const covers = countRecentCovers();
  const approved = approvedProfiles.map((p) => toMatchCleaner(p, covers));
  // How busy this district is for this service sets one of the fee's factors; the same for every pro on the list.
  const market = readMarket(approvedProfiles).signal(service.id, profile.district);
  const query = { service: service.id, district: profile.district, slots, hours, frequency, maxRatePence };
  const matches = rankCleaners(query, approved);
  const coverAnyTime = rankCleaners({ ...query, slots: [], maxRatePence: undefined }, approved).length;
  const regulars = countRegularsByCleaner();
  const tabHref = (id: ServiceId) => `/find?service=${id}`;
  const summary = `${slots.map(slotShort).join(", ")}. ${hoursLabel(hours)}, ${frequencyLabel(frequency)}.${maxRatePence ? ` Pros charging up to ${formatPence(maxRatePence)} an hour.` : ""}`;
  const filters = <FindFilters service={service} slots={slots} hours={hours} frequency={frequency} maxRatePence={maxRatePence} district={profile.district} />;

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="text-xs text-text-2">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <Link href="/home">Home</Link>
          </li>
          <li aria-hidden>
            <IconChevronRight size={14} />
          </li>
          <li>Find a pro</li>
          <li aria-hidden>
            <IconChevronRight size={14} />
          </li>
          <li aria-current="page" className="text-text">
            {service.short}
          </li>
        </ol>
      </nav>

      <ServiceTabs active={service.id} hrefFor={tabHref} />

      <header className="flex flex-col gap-1">
        <h1 className="text-3xl">
          {prosTitle(service)} free for {districtLabel(profile.district)}
        </h1>
        <p className="text-text-2">
          Ranked by who lives closest and is free when you are. Every price is for {hoursLabel(hours)}, {frequencyLabel(frequency)}.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[22rem_1fr] lg:items-start">
        <aside aria-label="Your slot and filters" className="hidden rounded border border-border p-5 lg:sticky lg:top-24 lg:block">
          {filters}
        </aside>
        <details open={matches.length === 0 || undefined} className="group rounded border border-border lg:hidden">
          <summary className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 font-bold">
            <span>{summary}</span>
            <span className="text-link group-open:hidden">Change</span>
            <span className="hidden text-link group-open:inline">Close</span>
          </summary>
          <div className="border-t border-border p-4">{filters}</div>
        </details>

        <div className="flex flex-col gap-4">
          {matches.length ? (
            <>
              <p className="text-text-2" aria-live="polite">
                <span className="tnum font-bold text-text">{matches.length}</span> {matches.length === 1 ? `${service.pro} is` : `${service.pros} are`} free for one of your windows.
              </p>
              {matches.map((m) => (
                <ProCard
                  key={m.cleaner.id}
                  match={m}
                  service={service}
                  quote={quoteFee({ ratePence: m.ratePence, hours, frequency, market, proRegulars: regulars.get(m.cleaner.id) ?? 0 })}
                  frequency={frequency}
                  regulars={regulars.get(m.cleaner.id)}
                  href={`/pros/${m.cleaner.id}?service=${service.id}&hours=${hours}&frequency=${frequency}`}
                />
              ))}
              <p className="rounded bg-surface-2 p-4 text-xs text-text-2">
                Every pro here was met in person by the person running Fixture, who saw their photo ID, right to work, a Basic DBS certificate and public liability insurance. Something not right after the first visit? Say so and we rematch you.
              </p>
            </>
          ) : coverAnyTime > 0 ? (
            <NoMatches
              what={service.pros}
              filters={[...slots.map((s) => slotLabel(s)), ...(maxRatePence ? [`Pros charging up to ${formatPence(maxRatePence)} an hour`] : [])]}
              total={coverAnyTime}
              clearHref={`/find?service=${service.id}`}
            >
              <p className="text-text-2">
                {coverAnyTime} {coverAnyTime === 1 ? `${service.pro} covers` : `${service.pros} cover`} {profile.district} in other windows. Tick more windows, or <Link href="/account">change your usual slots</Link>.
              </p>
            </NoMatches>
          ) : (
            <EmptyState title={`No ${service.pro} covers ${profile.district} yet.`}>
              <p>We add pros district by district. Leave your email and we tell you the day one joins who is free in your window.</p>
              <div className="pt-4">
                <WaitlistForm postcode={profile.postcode} email={user.email} />
              </div>
              {filtersActive ? (
                <p className="pt-2 text-xs">
                  <Link href={`/find?service=${service.id}`}>Clear filters</Link>
                </p>
              ) : null}
            </EmptyState>
          )}
        </div>
      </div>
    </div>
  );
}
