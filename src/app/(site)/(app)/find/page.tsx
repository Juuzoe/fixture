import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, Forbidden, NoMatches, Notice } from "@/components/feedback";
import { IconChevronRight } from "@/components/icons";
import { ServiceTabs } from "@/components/service-tabs";
import { awayUntil, FindFilters, listApprovedCleaners, ProCard, rankCleaners, toMatchCleaner } from "@/features/cleaners";
import { londonDate } from "@/lib/visits";
import { getHouseholdProfile, isHouseholdReady } from "@/features/households";
import { HouseholdSlotsSchema } from "@/features/households/schema";
import { SearchStep } from "@/features/households/search-step";
import { SlotsStep } from "@/features/households/slots-step";
import { WaitlistForm } from "@/features/households/waitlist-form";
import { readMarket } from "@/features/cleaners/market";
import { countRegularsByCleaner } from "@/features/introductions";
import { quoteFee } from "@/lib/pricing";
import { districtLabel } from "@/lib/districts";
import { formatPence } from "@/lib/money";
import { shortName } from "@/lib/names";
import { districtOf, normalisePostcode, POSTCODE_INVALID } from "@/lib/postcode";
import { hoursOptions, parseServiceParam, prosTitle, type ServiceId } from "@/lib/services";
import { frequencyLabel, hoursLabel, parseSlotsParam, slotKey, slotLabel, slotShort, type Frequency } from "@/lib/slots";
import { countRecentCovers } from "@/features/visits";
import { countPaidVisitsByCleaner, proofFor, summariesByCleaner, type RatingSummary } from "@/features/reviews";
import { currentUser } from "@/server/auth/session";
import { reviewsArePublic } from "@/server/env";

// Each list is one search, and it names the pros free on it: not for search engines, whatever the site allows.
export const metadata: Metadata = { title: "Find a pro", robots: { index: false } };

export default async function FindPage({ searchParams }: PageProps<"/find">) {
  const user = await currentUser();
  if (user?.role === "cleaner") return <Forbidden requiredRole="household" />;
  if (user?.role === "admin") return <Forbidden requiredRole="household" backHref="/admin" />;

  const sp = await searchParams;
  const service = parseServiceParam(sp.service);
  const slotsFromUrl = parseSlotsParam(sp.slots);
  const profile = user ? getHouseholdProfile(user.id) : null;
  const home = isHouseholdReady(profile) ? profile : null;

  if (user && !home) {
    // Slot first: a new household names its windows here, then the same URL shows who is free in them.
    return (
      <div className="flex flex-col gap-6">
        <ServiceTabs active={service.id} hrefFor={(id) => `/find?service=${id}${sp.welcome ? "&welcome=1" : ""}`} />
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl">{profile?.district ? `${prosTitle(service)} for ${districtLabel(profile.district)}` : prosTitle(service)}</h1>
          <p className="text-text-2">One question before the list: when could the work happen?</p>
        </header>
        {sp.welcome ? (
          <Notice tone="info" title={`Welcome, ${user.name.split(" ")[0]}.`}>
            Your account is made. Tick your windows and you see the {service.pros} who are free then. You can change them any time, here or on Your details.
          </Notice>
        ) : null}
        <SlotsStep serviceId={service.id} pros={service.pros} district={profile?.district || undefined} saved={profile?.slots} />
      </div>
    );
  }

  // Signed out, the search is the URL: a postcode and the windows. Looking needs no account; booking does.
  const typed = typeof sp.postcode === "string" ? sp.postcode.slice(0, 10) : "";
  const searchPostcode = home ? null : normalisePostcode(typed);
  const searchDistrict = searchPostcode ? districtOf(searchPostcode) : null;
  const where = home ?? (searchPostcode && searchDistrict ? { postcode: searchPostcode, district: searchDistrict } : null);
  const windows = HouseholdSlotsSchema.shape.slots.safeParse(slotsFromUrl);
  if (!where || (!home && !windows.success)) {
    const carry: Record<string, string> = {};
    for (const k of ["hours", "frequency"] as const) {
      const v = sp[k];
      if (typeof v === "string") carry[k] = v;
    }
    // Errors only once the step itself was sent: arriving from the landing page with no windows is not a mistake.
    const errors = sp.asked
      ? {
          postcode: !typed.trim() ? "Type your postcode to see who covers it." : !searchDistrict ? POSTCODE_INVALID : undefined,
          slots: windows.success ? undefined : windows.error.issues[0]?.message,
        }
      : {};
    return (
      <div className="flex flex-col gap-6">
        <ServiceTabs active={service.id} hrefFor={(id) => `/find?service=${id}${searchPostcode ? `&postcode=${encodeURIComponent(searchPostcode)}` : ""}`} />
        <header className="flex flex-col gap-1">
          <h1 className="text-3xl">{searchDistrict ? `${prosTitle(service)} for ${districtLabel(searchDistrict)}` : `${prosTitle(service)} near you`}</h1>
          <p className="text-text-2">No account needed to look.</p>
        </header>
        <SearchStep
          serviceId={service.id}
          pros={service.pros}
          postcode={searchPostcode ?? typed}
          district={searchDistrict ?? undefined}
          slots={slotsFromUrl}
          carry={carry}
          errors={errors}
        />
      </div>
    );
  }

  const slots = slotsFromUrl.length ? slotsFromUrl : (home?.slots ?? []);
  // A signed-out search keeps its postcode on every link; a household's is on its profile.
  const keep = home ? "" : `&postcode=${encodeURIComponent(where.postcode)}`;
  // Windows ticked in the filters go on to the profile, so the ask form offers the ones this list was for.
  const slotsParam = slotsFromUrl.length ? `&slots=${slotsFromUrl.map(slotKey).join(",")}` : "";
  const askedHours = Number(sp.hours);
  // A household's usual hours are for a regular clean; every other service starts at its own typical length.
  const hours = hoursOptions(service).includes(askedHours) ? askedHours : home && service.id === "cleaning" ? home.hours : service.hours.default;
  const askedFrequency = String(sp.frequency ?? "") as Frequency;
  const frequency: Frequency = service.frequencies.includes(askedFrequency)
    ? askedFrequency
    : home && service.frequencies.includes(home.frequency)
      ? home.frequency
      : service.defaultFrequency;
  const maxRatePence = Number(sp.max) || undefined;
  const filtersActive = Boolean(sp.slots || sp.hours || sp.frequency || sp.max);

  const approvedProfiles = listApprovedCleaners();
  const covers = countRecentCovers();
  // A pro on a break (account, Take a break) is left off until it ends; regulars already booked are not affected.
  const today = londonDate(new Date());
  const approved = approvedProfiles.filter((p) => !awayUntil(p, today)).map((p) => toMatchCleaner(p, covers));
  // How busy this district is for this service sets one of the fee's factors; the same for every pro on the list.
  const market = readMarket(approvedProfiles).signal(service.id, where.district);
  const query = { service: service.id, district: where.district, slots, hours, frequency, maxRatePence };
  const matches = rankCleaners(query, approved);
  const coverAnyTime = rankCleaners({ ...query, slots: [], maxRatePence: undefined }, approved).length;
  const regulars = countRegularsByCleaner();
  // Scores only once reviews are switched on (REVIEWS_PUBLIC); a pro with none says what is true instead.
  const scores = reviewsArePublic ? summariesByCleaner() : new Map<string, RatingSummary>();
  const paidVisits = countPaidVisitsByCleaner();
  const tabHref = (id: ServiceId) => `/find?service=${id}${keep}${slotsParam}`;
  const clearHref = `/find?service=${service.id}${keep}`;
  const summary = `${slots.map(slotShort).join(", ")}. ${hoursLabel(hours)}, ${frequencyLabel(frequency)}.${maxRatePence ? ` Pros charging up to ${formatPence(maxRatePence)} an hour.` : ""}`;
  // A function, called once for the sidebar and once for the phone's disclosure. One element placed twice is rendered
  // once and shown twice, so both copies had the same ids: on a phone the selects' labels pointed at the hidden copy
  // and the visible selects had no name.
  const filters = () => (
    <FindFilters service={service} slots={slots} hours={hours} frequency={frequency} maxRatePence={maxRatePence} district={where.district} postcode={home ? undefined : where.postcode} />
  );

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Breadcrumb" className="text-xs text-text-2">
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <Link href={user ? "/home" : "/"} className="inline-block py-1">
              Home
            </Link>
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
          {prosTitle(service)} {coverAnyTime > 0 ? "free " : ""}for {districtLabel(where.district)}
        </h1>
        <p className="text-text-2">
          Ranked by who lives closest and is free when you are. Every price is for {hoursLabel(hours)}, {frequencyLabel(frequency)}.
          {user ? null : " No account needed to look; you make one when you book."}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[22rem_1fr] lg:items-start">
        {/* No taller than the window under the header, and scrolls inside: on a short or zoomed screen its last
            fields were below the fold of a rail that does not move, so the keyboard reached them unseen. */}
        <aside aria-label="Your slot and filters" className="hidden rounded border border-border p-5 lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-7rem-var(--cookie-bar,0px))] lg:overflow-y-auto">
          {filters()}
        </aside>
        {/* Open when other windows would find someone. With nobody in the district at all, the filters cannot help, and
            open they pushed the answer and its waiting list two screens down a phone. */}
        <details open={(matches.length === 0 && coverAnyTime > 0) || undefined} className="group rounded border border-border lg:hidden">
          <summary className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3 font-bold">
            <span>{summary}</span>
            <span className="text-link group-open:hidden">Change</span>
            <span className="hidden text-link group-open:inline">Close</span>
          </summary>
          <div className="border-t border-border p-4">{filters()}</div>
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
                  proof={proofFor({
                    reviewsShown: reviewsArePublic,
                    summary: scores.get(m.cleaner.id) ?? null,
                    paidVisits: paidVisits.get(m.cleaner.id) ?? 0,
                    regulars: regulars.get(m.cleaner.id) ?? 0,
                  })}
                  name={user ? undefined : shortName(m.cleaner.name)}
                  href={`/pros/${m.cleaner.id}?service=${service.id}&hours=${hours}&frequency=${frequency}${slotsParam}${keep}`}
                />
              ))}
              <p className="rounded bg-surface-2 p-4 text-xs text-text-2">
                Every pro here was met in person by the person running Fixture, who saw their photo ID, right to work, a Basic DBS certificate and public liability insurance. Something not right after the first visit? Say so and we find you someone else.
              </p>
            </>
          ) : coverAnyTime > 0 ? (
            <NoMatches
              what={service.pros}
              filters={[...slots.map((s) => slotLabel(s)), ...(maxRatePence ? [`Pros charging up to ${formatPence(maxRatePence)} an hour`] : [])]}
              total={coverAnyTime}
              clearHref={clearHref}
            >
              <p className="text-text-2">
                {coverAnyTime} {coverAnyTime === 1 ? `${service.pro} covers` : `${service.pros} cover`} {where.district} in other windows. Tick more windows
                {user ? (
                  <>
                    , or <Link href="/account">change your usual slots</Link>
                  </>
                ) : null}
                .
              </p>
            </NoMatches>
          ) : (
            <EmptyState title={`No ${service.pro} covers ${where.district} yet.`}>
              <p>We add pros district by district. Leave your email and we tell you the day one joins who is free in your window.</p>
              <div className="pt-4">
                <WaitlistForm postcode={where.postcode} email={user?.email} />
              </div>
              {filtersActive ? (
                <p className="pt-2 text-xs">
                  <Link href={clearHref}>Clear filters</Link>
                </p>
              ) : null}
            </EmptyState>
          )}
        </div>
      </div>
    </div>
  );
}
