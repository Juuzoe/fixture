import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/button";
import { IconReceipt2, IconShieldCheck, IconUserCheck } from "@/components/icons";
import { PriceSplit } from "@/components/price";
import { ServiceIcon } from "@/components/service-icon";
import { Stamp } from "@/components/stamp";
import { Tick } from "@/components/tick";
import { EXAMPLE_QUOTE, ExampleIntroduction } from "@/features/cleaners/example-introduction";
import { getFromPrices } from "@/features/cleaners/from-prices";
import { getPublishedPosts } from "@/features/blog/queries";
import { HeroSearch } from "@/features/households/hero-search";
import { ServicePanel } from "@/features/households/service-panel";
import { BRAND } from "@/lib/brand";
import { DISTRICT_GROUPS, LAUNCH_DISTRICTS } from "@/lib/districts";
import { JsonLd } from "@/lib/json-ld";
import { formatPence } from "@/lib/money";
import { quoteFee } from "@/lib/pricing";
import { SERVICES, serviceById } from "@/lib/services";
import { frequencyLabel, hoursLabel, type Frequency } from "@/lib/slots";

export const metadata: Metadata = {
  title: { absolute: `${BRAND.name}: cleaners and handymen, checked in person, in Birmingham` },
  description:
    "Regular cleaning, deep cleans, ironing, handyman jobs, flat-pack, gardening and windows in south-west Birmingham, Sutton Coldfield and Solihull. Every pro met in person. The price and their share shown up front.",
  alternates: { canonical: "/" },
};

const FACTS = [
  { Icon: IconUserCheck, title: "Met in person", body: "Photo ID, right to work, a Basic DBS certificate and public liability insurance, seen by us." },
  { Icon: IconReceipt2, title: "The price, up front", body: "Every price shows what the pro keeps and Fixture’s fee, worked out in public." },
  { Icon: IconShieldCheck, title: "No contract", body: "Stop any time. No notice period and no fee for ending, for you or for them." },
];

/** Typical jobs, each priced with the cheapest pro bookable today for that service: "From" is a real price. */
const JOBS: ReadonlyArray<{ service: Parameters<typeof serviceById>[0]; job: string; hours: number; frequency: Frequency }> = [
  { service: "cleaning", job: "Weekly clean, two-bed flat", hours: 2.5, frequency: "weekly" },
  { service: "deep-clean", job: "End-of-tenancy clean", hours: 5, frequency: "once" },
  { service: "handyman", job: "Shelves and curtain poles", hours: 2, frequency: "once" },
  { service: "assembly", job: "Wardrobe built and fixed", hours: 2, frequency: "once" },
  { service: "gardening", job: "Fortnightly garden tidy", hours: 3, frequency: "fortnightly" },
  { service: "ironing", job: "Weekly ironing basket", hours: 2, frequency: "weekly" },
  { service: "windows", job: "Windows, every four weeks", hours: 1.5, frequency: "monthly" },
  { service: "cleaning", job: "Fortnightly clean, family house", hours: 4, frequency: "fortnightly" },
];

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3">
      <span className="flex size-10 items-center justify-center rounded-full bg-night text-lg font-bold text-night-fg tnum">{n}</span>
      <h3 className="text-xl">{title}</h3>
      <p className="text-text-2">{children}</p>
    </li>
  );
}

export default async function LandingPage() {
  const [from, posts] = await Promise.all([getFromPrices(), getPublishedPosts()]);
  const guides = posts.slice(0, 3);
  const cleaningFrom = from.cleaning;
  // Only prices someone could book today, the same "From" figures shown on the page. No address or phone: there is none to publish.
  const offers = SERVICES.flatMap((s) => {
    const f = from[s.id];
    return f
      ? [
          {
            "@type": "Offer",
            itemOffered: { "@type": "Service", name: s.name },
            priceSpecification: { "@type": "UnitPriceSpecification", price: (f.pricePerHourPence / 100).toFixed(2), priceCurrency: "GBP", unitText: "HOUR", minPrice: (f.pricePerHourPence / 100).toFixed(2) },
          },
        ]
      : [];
  });
  const localBusiness = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${BRAND.url}/#business`,
    name: BRAND.name,
    description: BRAND.tagline,
    url: BRAND.url,
    email: BRAND.supportEmail,
    areaServed: [
      { "@type": "City", name: "Birmingham" },
      { "@type": "City", name: "Sutton Coldfield" },
      { "@type": "City", name: "Solihull" },
      ...LAUNCH_DISTRICTS.map((d) => ({ "@type": "AdministrativeArea", name: `${d.name.split(",")[0]} (${d.code})` })),
    ],
    ...(cleaningFrom ? { priceRange: `From ${formatPence(cleaningFrom.pricePerHourPence)} an hour` } : {}),
    ...(offers.length ? { makesOffer: offers } : {}),
  };
  return (
    <main id="main">
      <JsonLd data={localBusiness} />
      {/* Hero: one statement and one search bar on an ink band. */}
      <section className="band band-hero gutter py-16 text-on-night md:py-24">
        {/* The hallmark in the live backdrop's material. Decoration: the page says the same in words further down. */}
        <span aria-hidden className="hero-mark" />
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <div className="flex max-w-3xl flex-col gap-4">
            <h1 className="text-hero">Help at home, from people we have met.</h1>
            <p className="measure text-lg text-on-night-2">
              A regular cleaner or a one-off job in south-west Birmingham, Sutton Coldfield and Solihull. See who is free when you are, and what they keep, before you ask anyone.
            </p>
          </div>
          <div className="max-w-4xl">
            <HeroSearch />
          </div>
          <p className="text-xs text-on-night-2">Nobody gets your number until you choose them and they accept.</p>
        </div>
      </section>

      <section className="gutter border-b border-border py-10">
        <ul className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
          {FACTS.map(({ Icon, title, body }) => (
            <li key={title} className="flex items-start gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-tint text-accent-ink">
                <Icon size={22} aria-hidden />
              </span>
              <span className="flex flex-col gap-1">
                <strong>{title}</strong>
                <span className="text-text-2">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section id="services" className="gutter py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl">Pros for the jobs around the house</h2>
            <p className="measure text-text-2">Seven services to start, each with its own vetted pros and its own published price band.</p>
          </div>
          <ServicePanel from={from} />
        </div>
      </section>

      <section className="band-quiet gutter py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-10">
          <h2 className="text-3xl">Why households use {BRAND.name}</h2>
          <ul className="grid gap-8 md:grid-cols-3">
            <li className="flex flex-col gap-2">
              <h3 className="text-xl">You choose the person</h3>
              <p className="text-text-2">Say when the work could happen and see the pros who cover your district and are free then. Pick one by name. No call centre assigns you whoever is spare.</p>
            </li>
            <li className="flex flex-col gap-2">
              <h3 className="text-xl">A person checked them</h3>
              <p className="text-text-2">Before a pro appears here, the person running {BRAND.name} has met them and seen their documents. The stamp on a profile means exactly that.</p>
            </li>
            <li className="flex flex-col gap-2">
              <h3 className="text-xl">Not right? We rematch you</h3>
              <p className="text-text-2">Say so after the first visit and we find you someone else. Recurring work stays with the same person for as long as it suits you both.</p>
            </li>
          </ul>
        </div>
      </section>

      <section id="prices" className="gutter py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl">Typical jobs and what they cost</h2>
            <p className="measure text-text-2">The lowest price bookable today for each job, Fixture’s fee included. Each pro sets their own rate, and the fee is worked out the same way for everyone.</p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {JOBS.map((j) => {
              const s = serviceById(j.service);
              const f = from[s.id];
              const q = f ? quoteFee({ ratePence: f.ratePence, hours: j.hours, frequency: j.frequency, market: f.market, proRegulars: f.proRegulars }) : null;
              return (
                <li key={j.job}>
                  <Link
                    href={`/find?service=${s.id}&hours=${j.hours}&frequency=${j.frequency}`}
                    className="flex h-full flex-col gap-4 rounded border border-border p-5 text-text no-underline transition-colors dur-fast hover:border-text hover:no-underline"
                  >
                    <ServiceIcon id={s.id} size={28} className="text-text-2" />
                    <span className="flex flex-1 flex-col gap-1">
                      <span className="font-bold">{j.job}</span>
                      <span className="text-xs text-text-2">
                        {s.name}, {hoursLabel(j.hours)}, {frequencyLabel(j.frequency)}
                      </span>
                    </span>
                    {q ? (
                      <span className="tnum">
                        From <strong className="text-lg">{formatPence(q.totalPence)}</strong> a visit
                      </span>
                    ) : (
                      <span className="text-text-2">Pros joining now</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section id="price" className="band-quiet gutter border-y border-border py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
          <div className="flex flex-col gap-6">
            <h2 className="text-3xl">The split is published</h2>
            <p className="text-text-2">
              Pros set their own rate. {BRAND.name} adds its fee on top, worked out the same way for everyone from the job, the pro and how busy the district is, never from who you are. You always see both numbers, and so do they. <Link href="/pricing">The whole formula is public.</Link>
            </p>
            <div className="rounded bg-surface p-6">
              <PriceSplit quote={EXAMPLE_QUOTE} who="your cleaner" size="lg" animate />
              <p className="pt-3 text-xs text-text-2">
                A two-bed with one bathroom is usually 2.5 hours. Weekly, at a typical {formatPence(EXAMPLE_QUOTE.ratePence)} rate in a balanced district, that is {formatPence(EXAMPLE_QUOTE.totalPence)} a visit, of which{" "}
                {formatPence(EXAMPLE_QUOTE.proSharePence)} goes to the person who did the work.
              </p>
            </div>
          </div>
          <ExampleIntroduction />
        </div>
      </section>

      <section className="gutter py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-6">
          <h2 className="text-2xl">Regular cleaning in Birmingham, compared</h2>
          <div className="overflow-x-auto rounded border border-border">
            <table className="w-full min-w-xl border-collapse text-left">
              <caption className="px-4 py-3 text-left text-text-2">An hour of regular cleaning at an Edgbaston postcode, as checked on 13 November 2026.</caption>
              <thead className="bg-surface-2">
                <tr className="text-xs tracking-label text-text-2">
                  <th scope="col" className="px-4 py-3 font-bold">Who</th>
                  <th scope="col" className="px-4 py-3 font-bold">You pay</th>
                  <th scope="col" className="px-4 py-3 font-bold">The cleaner gets</th>
                  <th scope="col" className="px-4 py-3 font-bold">Leaving</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tnum">
                <tr className="bg-accent-tint">
                  <th scope="row" className="px-4 py-3 font-bold">{BRAND.name}</th>
                  <td className="px-4 py-3">{cleaningFrom ? `From ${formatPence(cleaningFrom.pricePerHourPence)}, typically about ${formatPence(EXAMPLE_QUOTE.pricePerHourPence)}` : `About ${formatPence(EXAMPLE_QUOTE.pricePerHourPence)}`}</td>
                  <td className="px-4 py-3">Their own rate, usually {formatPence(serviceById("cleaning").rate.min)} to {formatPence(serviceById("cleaning").rate.max)}, paid out after each visit</td>
                  <td className="px-4 py-3">Any time, no notice</td>
                </tr>
                <tr>
                  <th scope="row" className="px-4 py-3 font-bold">Introduction agencies</th>
                  <td className="px-4 py-3">From £16.95 to £19.95, depending on the agency</td>
                  <td className="px-4 py-3">£12.50 to £16, cash on the day</td>
                  <td className="px-4 py-3">Two months&rsquo; notice, or three months paid up front</td>
                </tr>
                <tr>
                  <th scope="row" className="px-4 py-3 font-bold">The London cleaning app</th>
                  <td className="px-4 py-3">£39.00</td>
                  <td className="px-4 py-3">Not published</td>
                  <td className="px-4 py-3">Any time</td>
                </tr>
                <tr>
                  <th scope="row" className="px-4 py-3 font-bold">The task app</th>
                  <td className="px-4 py-3">£26.91, the average of the seven cleaners it listed</td>
                  <td className="px-4 py-3">Not published</td>
                  <td className="px-4 py-3">Booked one task at a time</td>
                </tr>
                <tr>
                  <th scope="row" className="px-4 py-3 font-bold">The newer cleaning app</th>
                  <td className="px-4 py-3">From £17.90</td>
                  <td className="px-4 py-3">£13 to £16 before tax, less a commission it does not publish</td>
                  <td className="px-4 py-3">Not stated</td>
                </tr>
                <tr>
                  <th scope="row" className="px-4 py-3 font-bold">Lead sites</th>
                  <td className="px-4 py-3">Whatever is quoted</td>
                  <td className="px-4 py-3">Pays £7 to £14 plus VAT for each enquiry, shared with about five others</td>
                  <td className="px-4 py-3">No arrangement to leave</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">Each price is from the service’s own Birmingham page, quote tool or booking list on that date. What agencies pay their cleaners is from job adverts read in October 2026. Prices change; the date is the point.</p>
        </div>
      </section>

      <section id="how-it-works" className="band-quiet gutter py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-10">
          <h2 className="text-3xl">How it works</h2>
          <ol className="on-view grid gap-10 md:grid-cols-3">
            <Step n={1} title="Say what and when">
              The job, your postcode, how long, and every window you could do: mornings, afternoons or evenings, any day. Weekly, fortnightly or just once.
            </Step>
            <Step n={2} title="Choose a pro">
              See the pros who cover your district and are free then, with the price for your exact booking and their share of it. Read a profile and ask one.
            </Step>
            <Step n={3} title="They accept, you meet">
              They answer within two days. Once they accept, you both get each other’s number, and the first visit is your slot’s next window at least a day away. Regular slots are yours until either of you ends them.
            </Step>
          </ol>
        </div>
      </section>

      <section id="vetted" className="gutter py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1fr_1.4fr]">
          <div className="flex flex-col gap-4">
            <Stamp className="stamp-in self-start">Vetted</Stamp>
            <h2 className="text-3xl">What the stamp means</h2>
            <p className="text-text-2">
              Birmingham has stamped what it has checked since the Assay Office opened in 1773. Ours is smaller. Before a pro appears here, the person running {BRAND.name} has met them and seen four things.
            </p>
          </div>
          <ul className="on-view grid gap-4 sm:grid-cols-2">
            {[
              "Photo ID and right to work in the UK, in person.",
              "A Basic DBS certificate, the criminal record check anyone can apply for on gov.uk.",
              "Public liability insurance, so a broken vase or a scratched floor is covered.",
              "At least six months doing the work in other people’s homes.",
            ].map((t) => (
              <li key={t} className="flex items-start gap-3 rounded border border-border p-4">
                <Tick size={20} className="mt-0.5 shrink-0 text-accent-ink" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="areas" className="gutter border-t border-border py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl">Where we are</h2>
            <p className="measure text-text-2">Twenty districts to start, chosen because that is where our first pros live. A district opens for a service when at least three vetted pros cover it.</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {DISTRICT_GROUPS.map((g) => (
              <div key={g} className="flex flex-col gap-3">
                <h3 className="text-lg">{g}</h3>
                <ul className="flex flex-wrap gap-2">
                  {LAUNCH_DISTRICTS.filter((d) => d.group === g).map((d) => (
                    <li key={d.code} className="rounded-full bg-surface-3 px-3 py-1 text-xs" title={d.name}>
                      <span className="font-mono font-bold">{d.code}</span> {d.name.split(",")[0]}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="text-text-2">
            Not on the list? <a href="#postcode">Check your postcode</a> and leave your email. We tell you the day it opens.
          </p>
        </div>
      </section>

      {guides.length ? (
        <section aria-labelledby="guides" className="gutter border-t border-border py-16 md:py-24">
          <div className="mx-auto flex max-w-6xl flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="guides" className="text-3xl">
                Guides
              </h2>
              <Link href="/blog">All guides</Link>
            </div>
            <ul className="grid gap-4 md:grid-cols-3">
              {guides.map((p) => (
                <li key={p.id}>
                  <Link href={`/blog/${p.slug}`} className="flex h-full flex-col gap-2 rounded border border-border p-5 text-text no-underline transition-colors dur-fast hover:border-text hover:no-underline">
                    <span className="text-lg font-bold leading-tight">{p.title}</span>
                    <span className="text-text-2">{p.excerpt}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="gutter pb-16 md:pb-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 band rounded p-8 text-on-night md:flex-row md:items-center md:justify-between md:p-12">
          <div className="flex max-w-2xl flex-col gap-2">
            <h2 className="text-3xl">Do this work for a living?</h2>
            <p className="text-on-night-2">
              Cleaners, handymen, gardeners and the rest: set your own rate, keep every penny of it, and answer only the requests you want. No lead fees, no subscription, and your regulars stay yours.
            </p>
            <p className="text-xs text-on-night-2">{SERVICES.map((s) => s.short).join(" · ")}</p>
          </div>
          <LinkButton href="/for-pros" variant="accent">
            Join as a pro
          </LinkButton>
        </div>
      </section>
    </main>
  );
}
