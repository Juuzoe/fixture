import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { LinkButton } from "@/components/button";
import { Forbidden, Notice } from "@/components/feedback";
import { PriceSplit } from "@/components/price";
import { Stamp } from "@/components/stamp";
import { Status } from "@/components/status";
import { Tick } from "@/components/tick";
import { awayUntil, getPublicCleaner } from "@/features/cleaners";
import { formatDate } from "@/lib/dates";
import { photoUrl } from "@/lib/photos";
import { addDays, londonDate } from "@/lib/visits";
import { getHouseholdProfile, isHouseholdReady } from "@/features/households";
import { readMarket } from "@/features/cleaners/market";
import { AskForm, countRegularsByCleaner, findOpenBetween } from "@/features/introductions";
import { districtLabel } from "@/lib/districts";
import { shortName } from "@/lib/names";
import { districtOf, normalisePostcode, sortDistricts } from "@/lib/postcode";
import { formatPence } from "@/lib/money";
import { cheapestFrequency, quoteFee } from "@/lib/pricing";
import { IconChevronRight } from "@/components/icons";
import { hoursOptions, parseServiceParam, prosTitle, rateFor, serviceById } from "@/lib/services";
import { DAYS, frequencyLabel, hoursLabel, parseSlotsParam, slotKey, slotLabel, WINDOWS, type Frequency } from "@/lib/slots";
import { StickyBar } from "@/components/sticky-bar";
import { cardLabel, getHouseholdBilling } from "@/features/payments/queries";
import { countPaidVisitsByCleaner, listVisibleForCleaner, ProofLine, proofFor, ReviewList, Score, summaryForCleaner } from "@/features/reviews";
import { currentUser } from "@/server/auth/session";
import { reviewsArePublic } from "@/server/env";
import { cardFormConfig } from "@/server/payments";

// Named by first name and initial, and kept out of search engines: a profile is for the household deciding.
export async function generateMetadata({ params }: PageProps<"/pros/[id]">): Promise<Metadata> {
  const cleaner = getPublicCleaner((await params).id);
  return { title: cleaner ? shortName(cleaner.name) : "Pro not found", robots: { index: false } };
}

export default async function ProPage({ params, searchParams }: PageProps<"/pros/[id]">) {
  const user = await currentUser();
  if (user?.role === "cleaner") return <Forbidden requiredRole="household" />;
  const { id } = await params;
  const cleaner = getPublicCleaner(id);
  if (!cleaner) notFound();

  const sp = await searchParams;
  const profile = user?.role === "household" ? getHouseholdProfile(user.id) : null;
  // Someone not signed in brings their search in the URL, as /find built the link.
  const searchPostcode = user ? null : normalisePostcode(typeof sp.postcode === "string" ? sp.postcode : "");
  const district = profile?.district || (searchPostcode ? districtOf(searchPostcode) : null) || undefined;
  // The service asked for, or the first one this pro offers if they do not offer it.
  const asked = parseServiceParam(sp.service);
  const service = rateFor(cleaner.services, asked.id) !== undefined ? asked : serviceById(cleaner.services[0]?.id ?? "cleaning");
  const ratePence = rateFor(cleaner.services, service.id) ?? cleaner.rate_pence;
  const askedHours = Number(sp.hours);
  const hours = hoursOptions(service).includes(askedHours) ? askedHours : service.id === "cleaning" && profile ? profile.hours : service.hours.default;
  const askedFrequency = String(sp.frequency ?? "") as Frequency;
  const frequency: Frequency = service.frequencies.includes(askedFrequency)
    ? askedFrequency
    : profile && service.frequencies.includes(profile.frequency)
      ? profile.frequency
      : service.defaultFrequency;
  const open = user?.role === "household" ? findOpenBetween(user.id, cleaner.user_id, service.id) : null;
  const savedCard = user?.role === "household" ? getHouseholdBilling(user.id).card : null;
  const name = user ? cleaner.name : shortName(cleaner.name);
  const first = cleaner.name.split(" ")[0];
  // The fee's inputs: how busy the household's district is for each service, and how established this pro is.
  // Admin views and links with no postcode have no district, so they read as balanced.
  const market = readMarket();
  const signalFor = (sid: typeof service.id) => (district ? market.signal(sid, district) : { demand: 0, supply: 0 });
  const proRegulars = countRegularsByCleaner().get(cleaner.user_id) ?? 0;
  const quote = quoteFee({ ratePence, hours, frequency, market: signalFor(service.id), proRegulars });
  // Reviews are shown to other people only once REVIEWS_PUBLIC is on. Until then, and for a pro with none, the page
  // says what is true instead: new on Fixture, or nothing.
  const score = reviewsArePublic ? summaryForCleaner(cleaner.user_id) : null;
  const reviews = reviewsArePublic ? listVisibleForCleaner(cleaner.user_id) : [];
  const proPaidVisits = countPaidVisitsByCleaner().get(cleaner.user_id) ?? 0;
  const proof = proofFor({ reviewsShown: reviewsArePublic, summary: score, paidVisits: proPaidVisits, regulars: proRegulars });
  const coversYou = district ? cleaner.districts.includes(district) || cleaner.home_district === district : false;
  // The windows the list was filtered by, when they differ from the household's usual ones.
  const slotsFromUrl = parseSlotsParam(sp.slots);
  const slotsParam = slotsFromUrl.length ? `&slots=${slotsFromUrl.map(slotKey).join(",")}` : "";
  const keep = searchPostcode ? `&postcode=${encodeURIComponent(searchPostcode)}` : "";
  const findHref = `/find?service=${service.id}&hours=${hours}&frequency=${frequency}${slotsParam}${keep}`;
  // Booking needs an account. Sign-up brings them back here, with these windows saved as the household's.
  const here = `/pros/${cleaner.user_id}?service=${service.id}&hours=${hours}&frequency=${frequency}${slotsParam}`;
  const signUpHref = `/sign-up?role=household&service=${service.id}${keep}${slotsParam}&next=${encodeURIComponent(here)}`;
  const freeForYou = slotsFromUrl.filter((s) => cleaner.availability.some((a) => slotKey(a) === slotKey(s)));
  // On a phone the booking panel is two to four screens down, under the profile: a bar at the bottom keeps the price
  // and the way to book in reach. Only when there is a booking to make from here.
  // A pro on a break takes no new requests until it ends: say when they are back instead of offering the form.
  const away = awayUntil(cleaner, londonDate(new Date()));
  const canAsk = user?.role === "household" && !open && !away && isHouseholdReady(profile) && coversYou;
  // A Google sign-up brings its windows but not its postcode, so that is what is missing.
  const needsPostcode = Boolean(profile?.slots.length && !profile.district);
  const barHref = away ? null : !user ? (district && !coversYou ? null : signUpHref) : canAsk ? "#book" : null;

  return (
    <div className="flex flex-col gap-6">
      {user?.role !== "admin" ? (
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
            <li>
              <Link href={findHref} className="inline-block py-1">
                {district && (isHouseholdReady(profile) || !user) ? `${prosTitle(service)} free for ${district}` : "Find a pro"}
              </Link>
            </li>
            <li aria-hidden>
              <IconChevronRight size={14} />
            </li>
            <li aria-current="page" className="text-text">
              {name}
            </li>
          </ol>
        </nav>
      ) : null}
      {sp.welcome && user?.role === "household" ? (
        <Notice tone="ok" title={`Welcome, ${user.name.split(" ")[0]}. Your account is made.`}>
          Pick the slot and book {first} below.
        </Notice>
      ) : null}
      <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
        <article className="flex flex-col gap-8">
          <header className="flex items-start gap-4">
            <Avatar name={cleaner.name} src={photoUrl(cleaner.user_id, cleaner.photo_version)} size="xl" />
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl">{name}</h1>
                <Stamp>Vetted in person</Stamp>
              </div>
              {proof.kind === "rated" ? (
                <a href="#reviews" className="w-fit text-text no-underline hover:underline">
                  <ProofLine proof={proof} />
                </a>
              ) : (
                <ProofLine proof={proof} />
              )}
              <p className="text-lg text-text-2">{cleaner.headline}</p>
              <p className="text-text-2">
                Lives in {districtLabel(cleaner.home_district)}. {cleaner.years_experience} {cleaner.years_experience === 1 ? "year" : "years"} doing this work.
              </p>
            </div>
          </header>

          {cleaner.bio ? <p className="measure whitespace-pre-line text-text">{cleaner.bio}</p> : null}

          <section className="flex flex-col gap-3">
            <h2 className="text-xl">Services and prices</h2>
            <ul className="flex flex-col divide-y divide-border rounded border border-border">
              {cleaner.services.map((o) => {
                const s = serviceById(o.id);
                const on = s.id === service.id;
                return (
                  <li key={o.id} className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${on ? "bg-accent-tint" : ""}`}>
                    <span className="flex flex-col">
                      <span className="font-bold">{s.name}</span>
                      <span className="tnum text-xs text-text-2">
                        {(() => {
                          const q = quoteFee({ ratePence: o.rate_pence, hours: s.hours.default, frequency: cheapestFrequency(s.frequencies), market: signalFor(s.id), proRegulars });
                          return `From ${formatPence(q.pricePerHourPence)} an hour all in, ${formatPence(o.rate_pence)} of it to ${first}. A typical ${s.hours.default}-hour visit from ${formatPence(q.totalPence)}.`;
                        })()}
                      </span>
                    </span>
                    {on ? (
                      <span className="text-xs font-bold">Asking for this</span>
                    ) : (
                      <Link href={`/pros/${cleaner.user_id}?service=${s.id}${slotsParam}${keep}`} className="inline-flex min-h-11 items-center text-xs">
                        Ask for this instead
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-xl">Vetted</h2>
            <ul className="flex flex-wrap gap-2">
              <li className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1">
                <Tick size={16} className="text-ok" /> ID and right to work checked in person
              </li>
              <li className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1">
                Basic DBS <Status kind={cleaner.dbs_status} />
              </li>
              <li className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1">
                Liability insurance <Status kind={cleaner.insurance_status} />
              </li>
            </ul>
          </section>

          {reviewsArePublic ? (
            <section id="reviews" className="flex flex-col gap-3">
              <h2 className="text-xl">Reviews</h2>
              {score && reviews.length ? (
                <>
                  <p className="measure text-text-2">
                    <Score summary={score} />. Each is from a household {first} has visited through Fixture, written after a visit was paid for.
                  </p>
                  <ReviewList reviews={reviews} />
                  {score.count > reviews.length ? (
                    <p className="tnum text-xs text-muted">
                      The newest {reviews.length} of {score.count}.
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="measure text-text-2">
                  No reviews yet. Only a household {first} has visited through Fixture can leave one, once a visit is paid for.
                  {proRegulars
                    ? ` ${first} has ${proRegulars} regular ${proRegulars === 1 ? "household" : "households"} on Fixture.`
                    : proPaidVisits === 0
                      ? ` ${first} is new on Fixture, and was vetted in person before being listed.`
                      : ""}
                </p>
              )}
            </section>
          ) : null}

          <section className="flex flex-col gap-2">
            <h2 className="text-xl">Districts</h2>
            <ul className="flex flex-wrap gap-2">
              {sortDistricts(cleaner.districts).map((d) => (
                <li key={d} className={`rounded-full px-3 py-1 font-mono ${district === d ? "bg-accent-tint text-accent-ink" : "bg-surface-3"}`}>
                  {districtLabel(d)}
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-xl">When {first} is free</h2>
            <dl className="grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
              {DAYS.map((d) => {
                const w = WINDOWS.filter((x) => cleaner.availability.some((a) => a.day === d.n && a.window === x.id));
                if (!w.length) return null;
                return (
                  <div key={d.n} className="contents">
                    <dt className="font-bold">{d.long}</dt>
                    <dd className="text-text-2">{w.map((x) => `${x.label.toLowerCase()}, ${x.clock}`).join("; ")}</dd>
                  </div>
                );
              })}
            </dl>
          </section>
        </article>

        <aside id="book" className="flex h-fit flex-col gap-6 rounded border border-border bg-surface p-6 lg:sticky lg:top-24">
          {!user || user.role === "admin" || open || away || !isHouseholdReady(profile) || !coversYou ? <PriceSplit quote={quote} frequency={frequency} who={first} /> : null}
          {away && user?.role !== "admin" && !open ? (
            <Notice tone="info" title={`${first} is on a break until ${formatDate(away)}.`}>
              You can ask {first} from {formatDate(addDays(away, 1))}. <Link href={findHref}>See {service.pros} free now</Link>.
            </Notice>
          ) : !user ? (
            district && !coversYou ? (
              <Notice tone="warn" title={`${first} does not cover ${district}.`}>
                <LinkButton href={findHref} variant="secondary" size="sm">
                  Back to {service.pros} who do
                </LinkButton>
              </Notice>
            ) : (
              <div className="flex flex-col gap-3">
                {freeForYou.length ? (
                  <p className="flex items-start gap-2">
                    <Tick size={18} className="mt-0.5 shrink-0 text-accent-ink" />
                    <span>Free {freeForYou.map(slotLabel).join("; ")}.</span>
                  </p>
                ) : null}
                <LinkButton href={signUpHref} className="w-full">
                  Create an account to book
                </LinkButton>
                <p className="text-xs text-text-2">
                  Takes a minute, and you come straight back here to pick the slot and add your card. Nothing is taken before the work is done.{" "}
                  <Link href={`/sign-in?next=${encodeURIComponent(here)}`}>I already have an account</Link>
                </p>
              </div>
            )
          ) : user.role === "admin" ? (
            <p className="text-text-2">
              Admin view. <Link href={`/admin/pros/${cleaner.user_id}`}>Open the vetting page</Link>.
            </p>
          ) : open ? (
            <Notice tone="info" title={open.status === "accepted" ? `${first} is already your ${service.pro}.` : `You have already asked ${first}.`}>
              <Link href={`/introductions/${open.id}`}>Open that introduction</Link>
            </Notice>
          ) : !isHouseholdReady(profile) ? (
            <Notice tone="warn" title={needsPostcode ? "Tell us your postcode first." : "Set your slots first."}>
              <Link href={`/account?next=${encodeURIComponent(`/pros/${cleaner.user_id}?service=${service.id}`)}`}>Two minutes on Your details</Link>, then you can ask {first}.
            </Notice>
          ) : !coversYou ? (
            <Notice tone="warn" title={`${first} does not cover ${profile.district}.`}>
              <LinkButton href={`/find?service=${service.id}`} variant="secondary" size="sm">
                Back to {service.pros} who do
              </LinkButton>
            </Notice>
          ) : (
            <AskForm
              key={service.id}
              cleanerId={cleaner.user_id}
              cleanerName={first}
              serviceId={service.id}
              ratePence={ratePence}
              market={signalFor(service.id)}
              proRegulars={proRegulars}
              householdSlots={slotsFromUrl.length ? slotsFromUrl : profile.slots}
              cleanerAvailability={cleaner.availability}
              defaultHours={hours}
              defaultFrequency={frequency}
              savedCard={savedCard ? cardLabel(savedCard) : null}
              cardConfig={cardFormConfig()}
            />
          )}
        </aside>
      </div>
      {barHref ? (
        <>
          {/* Room at the end of the page, so the bar never sits over its last lines. */}
          <div aria-hidden className="h-20 lg:hidden" />
          <StickyBar watch="book">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
              <p className="tnum min-w-0 leading-tight">
                <span className="whitespace-nowrap">
                  <strong className="text-lg">{formatPence(quote.totalPence)}</strong> <span className="max-[359px]:text-xs">a visit</span>
                </span>
                {/* Left out on the narrowest phones, where it wrapped to three lines; the form the bar leads to says it. */}
                <span className="block text-xs text-text-2 max-[359px]:hidden">
                  {hoursLabel(hours)}, {frequencyLabel(frequency)}
                </span>
              </p>
              {/* Short, so it fits beside the price on a 320px phone; the button it leads to says the rest. */}
              <LinkButton href={barHref} className="shrink-0 max-[359px]:px-4">
                {user ? `Book ${first}` : "Sign up to book"}
              </LinkButton>
            </div>
          </StickyBar>
        </>
      ) : null}
    </div>
  );
}
