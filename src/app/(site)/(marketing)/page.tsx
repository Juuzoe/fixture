import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/button";
import { PriceSplit } from "@/components/price";
import { Stamp } from "@/components/stamp";
import { VettingChecks } from "@/components/vetting-checks";
import { EXAMPLE_QUOTE } from "@/features/cleaners/example-introduction";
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

export const metadata: Metadata = pageMeta({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/", absoluteTitle: true, preview: BRAND.tagline });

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
            <h1 className="text-hero">Help at home for households in Sutton Coldfield and Solihull</h1>
            <p className="measure text-lg text-on-night-2">If your pro cancels a visit, you pay nothing for it and we look for cover.</p>
          </div>
          <div className="max-w-4xl">
            <HeroSearch />
          </div>
        </div>
      </section>

      <section id="services" className="gutter py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <h2 className="text-3xl">Pros for the jobs around the house</h2>
          <ServicePanel from={from} />
        </div>
      </section>

      <section id="price" className="band-quiet gutter border-y border-border py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-2 lg:items-center">
          <div className="flex flex-col gap-4">
            <h2 className="text-3xl">What our fee pays for</h2>
            <p className="text-text-2">Checking every pro in person, and finding cover when a visit is cancelled.</p>
          </div>
          <div className="rounded bg-surface p-6">
            <PriceSplit quote={EXAMPLE_QUOTE} who="your cleaner" size="lg" animate />
            <p className="pt-3 text-xs text-text-2">Example: a weekly 2.5-hour clean at {formatPence(EXAMPLE_QUOTE.ratePence)} an hour.</p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="band-quiet gutter py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-10">
          <h2 className="text-3xl">How it works</h2>
          <ol className="on-view grid gap-10 md:grid-cols-3">
            <Step n={1} title="Say what and when">
              The job, your postcode and the times you could do.
            </Step>
            <Step n={2} title="Choose a pro">
              See who is free then, with the price and their share.
            </Step>
            <Step n={3} title="They accept, you meet">
              They answer within two days, and either of you can stop at any time.
            </Step>
          </ol>
        </div>
      </section>

      <section id="vetted" className="gutter py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-[1fr_1.4fr]">
          <div className="flex flex-col gap-4">
            <Stamp className="stamp-in self-start">Vetted</Stamp>
            <h2 className="text-3xl">What the stamp means</h2>
            <p className="text-text-2">Before a pro appears here, we have met them and seen four things.</p>
          </div>
          <VettingChecks className="on-view" />
        </div>
      </section>

      <section id="areas" className="gutter border-t border-border py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl">Areas we cover</h2>
            <p className="measure text-text-2">A district opens for a service once three vetted pros cover it.</p>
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
            <h2 className="text-3xl">Cleaners and tradespeople join free</h2>
            <p className="text-on-night-2">You keep your full rate, paid to your bank after each visit once bookings open.</p>
          </div>
          <LinkButton href="/sign-up?role=cleaner" variant="accent">
            Join as a pro
          </LinkButton>
        </div>
      </section>
    </main>
  );
}
