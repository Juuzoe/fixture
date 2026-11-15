import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/button";
import { IconReceipt2, IconShieldCheck, IconUserCheck } from "@/components/icons";
import { PriceSplit } from "@/components/price";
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
import { HOME_DESCRIPTION, HOME_TITLE, pageMeta } from "@/lib/seo";
import { graph, organization, serviceOffers, website } from "@/lib/structured-data";
import { formatPence } from "@/lib/money";
import { serviceById } from "@/lib/services";
import { VETTING_CHECKS } from "@/lib/vetting";

export const metadata: Metadata = pageMeta({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/", absoluteTitle: true, preview: BRAND.tagline });

const FACTS = [
  { Icon: IconUserCheck, title: "Met in person", body: "Photo ID, right to work, a Basic DBS certificate and public liability insurance, seen by us." },
  { Icon: IconReceipt2, title: "The price, up front", body: "Every price shows what the pro keeps and Fixture’s fee, worked out in public." },
  { Icon: IconShieldCheck, title: "No contract", body: "Stop any time. No notice period and no fee for ending, for you or for them." },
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
  // Who Fixture is and the prices someone could book today, the same "From" figures shown on the page (src/lib/structured-data.ts).
  const structured = graph(organization(serviceOffers(from)), website());
  return (
    <main id="main">
      <JsonLd data={structured} />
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
          <h2 className="text-3xl">Pros for the jobs around the house</h2>
          <ServicePanel from={from} />
        </div>
      </section>

      <section id="price" className="band-quiet gutter border-y border-border py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-start">
          <div className="flex flex-col gap-6">
            <h2 className="text-3xl">The split is published</h2>
            <p className="text-text-2">
              Pros set their own rate and {BRAND.name} adds its fee on top, by the same formula for everyone. You both see both numbers. <Link href="/pricing">The formula is public.</Link>
            </p>
            <div className="rounded bg-surface p-6">
              <PriceSplit quote={EXAMPLE_QUOTE} who="your cleaner" size="lg" animate />
              <p className="pt-3 text-xs text-text-2">Example: a weekly 2.5-hour clean at {formatPence(EXAMPLE_QUOTE.ratePence)} an hour.</p>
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
          <p className="text-xs text-muted">Prices from each service’s own Birmingham page or booking tool on that date. Agency pay from job adverts, October 2026.</p>
        </div>
      </section>

      <section id="how-it-works" className="band-quiet gutter py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-10">
          <h2 className="text-3xl">How it works</h2>
          <ol className="on-view grid gap-10 md:grid-cols-3">
            <Step n={1} title="Say what and when">
              The job, your postcode and every time you could do. Weekly, fortnightly or once.
            </Step>
            <Step n={2} title="Choose a pro">
              See who covers your district and is free then, with the price and their share. Pick one by name and ask.
            </Step>
            <Step n={3} title="They accept, you meet">
              They answer within two days, then you swap numbers. Not right after the first visit? We find you someone else.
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
              Birmingham has stamped what it checked since the Assay Office opened in 1773. Ours is smaller: before a pro appears here, we have met them and seen four things.
            </p>
          </div>
          <ul className="on-view grid gap-4 sm:grid-cols-2">
            {VETTING_CHECKS.map((t) => (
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
            <h2 className="text-3xl">Areas we cover</h2>
            <p className="measure text-text-2">Twenty districts to start. A district opens for a service once three vetted pros cover it.</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {DISTRICT_GROUPS.map((g) => (
              <div key={g} className="flex flex-col gap-3">
                <h3 className="text-lg">{g}</h3>
                <ul className="flex flex-wrap gap-2">
                  {LAUNCH_DISTRICTS.filter((d) => d.group === g).map((d) => (
                    // Every place name in words on the page: in a title attribute only a mouse could read them.
                    <li key={d.code} className="rounded-full bg-surface-3 px-3 py-1 text-xs">
                      <span className="font-mono font-bold">{d.code}</span> {d.name}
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
            <p className="text-on-night-2">Set your own rate, keep all of it, and take only the jobs you want. No lead fees, no subscription.</p>
          </div>
          <LinkButton href="/for-pros" variant="accent">
            Join as a pro
          </LinkButton>
        </div>
      </section>
    </main>
  );
}
