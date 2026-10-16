import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/button";
import { PriceSplit } from "@/components/price";
import { Stamp } from "@/components/stamp";
import { Tick } from "@/components/tick";
import { ExampleIntroduction } from "@/features/cleaners/example-introduction";
import { PostcodeCheck } from "@/features/households/postcode-check";
import { BRAND, RATE_DEFAULT_PENCE } from "@/lib/brand";
import { DISTRICT_GROUPS, LAUNCH_DISTRICTS } from "@/lib/districts";

export const metadata: Metadata = {
  title: { absolute: `${BRAND.name}: a vetted cleaner, every week, in Birmingham` },
  description: "Weekly and fortnightly home cleaning in south-west Birmingham, Sutton Coldfield and Solihull. £18.50 an hour, your cleaner keeps £14.50, no contract.",
  alternates: { canonical: "/" },
};

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Tick size={20} className="mt-1 shrink-0 text-accent-ink" />
      <span>{children}</span>
    </li>
  );
}

export default function LandingPage() {
  return (
    <main id="main">
      {/* Hero. The price panel below it crosses the section edge on purpose: the one element off the grid. */}
      <section className="gutter border-b border-border bg-surface pb-24 pt-16 md:pt-24">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <div className="flex flex-col gap-6">
            <h1 className="text-hero">A vetted cleaner, every week.</h1>
            <p className="font-display text-2xl font-bold leading-tight text-text-2">Same person, same slot, same price every time.</p>
            <p className="measure text-lg text-text-2">
              Regular home cleaning in south-west Birmingham, Sutton Coldfield and Solihull. You pick the slot, see who is free then, and choose. They are self-employed, checked in person, and paid properly.
            </p>
            <PostcodeCheck />
          </div>
          <div className="lg:pt-3">
            <ExampleIntroduction />
          </div>
        </div>
      </section>

      <div className="gutter relative z-dropdown -mt-12">
        <div className="mx-auto max-w-6xl">
          <div id="price" className="rounded border border-border bg-surface p-6 shadow-raised md:p-8">
            <div className="grid gap-8 md:grid-cols-[1fr_1fr] md:items-center">
              <PriceSplit ratePence={RATE_DEFAULT_PENCE} size="lg" animate />
              <div className="flex flex-col gap-3 text-text-2">
                <p>
                  <strong className="text-text">The split is published.</strong> Cleaners set their own rate between £13.50 and £16.50 an hour. {BRAND.name} adds a fixed £4.00 on top, whatever they charge. You always see both numbers.
                </p>
                <p>A two-bed with one bathroom is usually 2.5 hours. At the typical rate that is £46.25 a visit, of which £36.25 goes to the person who did the work.</p>
              </div>
            </div>
            <table className="mt-8 w-full border-collapse text-left">
              <caption className="pb-3 text-left text-text-2">An hour of regular cleaning in Birmingham, as checked on 11 October 2026.</caption>
              <thead>
                <tr className="border-b-2 border-border-strong text-xs tracking-label text-text-2">
                  <th scope="col" className="py-2 pr-4 font-bold">Who</th>
                  <th scope="col" className="py-2 pr-4 font-bold">You pay</th>
                  <th scope="col" className="py-2 pr-4 font-bold">The cleaner gets</th>
                  <th scope="col" className="py-2 font-bold">Leaving</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tnum">
                <tr className="bg-accent-tint">
                  <th scope="row" className="py-3 pr-4 font-bold">{BRAND.name}</th>
                  <td className="py-3 pr-4">£18.50</td>
                  <td className="py-3 pr-4">£14.50, by bank transfer</td>
                  <td className="py-3">Any time, no notice</td>
                </tr>
                <tr>
                  <th scope="row" className="py-3 pr-4 font-bold">Introduction agencies</th>
                  <td className="py-3 pr-4">£16.95 to £18.95, plus the agency fee</td>
                  <td className="py-3 pr-4">£12.50 to £16, cash on the day</td>
                  <td className="py-3">Two months&rsquo; notice, or three months paid up front</td>
                </tr>
                <tr>
                  <th scope="row" className="py-3 pr-4 font-bold">The London cleaning app</th>
                  <td className="py-3 pr-4">£39.00, plus a £2.50 booking fee</td>
                  <td className="py-3 pr-4">Not published</td>
                  <td className="py-3">Any time</td>
                </tr>
                <tr>
                  <th scope="row" className="py-3 pr-4 font-bold">Lead sites</th>
                  <td className="py-3 pr-4">Whatever is quoted</td>
                  <td className="py-3 pr-4">Pays £7 to £14 plus VAT for each enquiry, shared with about five others</td>
                  <td className="py-3">No arrangement to leave</td>
                </tr>
              </tbody>
            </table>
            <p className="pt-3 text-xs text-muted">Agency figures from their Birmingham pages and job adverts; the app figure from its own quote tool for an Edgbaston postcode. Prices change; the date is the point.</p>
          </div>
        </div>
      </div>

      <section id="how-it-works" className="gutter py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-10">
          <h2 className="text-3xl">How it works</h2>
          <ol className="grid gap-8 md:grid-cols-3">
            <li className="flex flex-col gap-2">
              <span className="font-display text-4xl font-bold text-accent-ink tnum">1</span>
              <h3 className="text-xl">Say when</h3>
              <p className="text-text-2">Your postcode, how many hours, weekly or fortnightly, and every window you could do: mornings, afternoons or evenings, any day.</p>
            </li>
            <li className="flex flex-col gap-2">
              <span className="font-display text-4xl font-bold text-accent-ink tnum">2</span>
              <h3 className="text-xl">Choose</h3>
              <p className="text-text-2">See the cleaners who cover your district and are free then, with the price for your exact booking and their share of it. Read their profile and ask one.</p>
            </li>
            <li className="flex flex-col gap-2">
              <span className="font-display text-4xl font-bold text-accent-ink tnum">3</span>
              <h3 className="text-xl">They accept, you meet</h3>
              <p className="text-text-2">They answer within two days. Once accepted you both get each other’s number and agree the first visit. The slot is yours until either of you ends it.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="gutter border-y border-border bg-surface py-24">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <Stamp className="self-start">Vetted</Stamp>
            <h2 className="text-3xl">What the stamp means</h2>
            <p className="text-text-2">Birmingham has stamped what it has checked since the Assay Office opened in 1773. Ours is smaller. Before a cleaner appears on this site, the person running {BRAND.name} has met them and seen three things.</p>
            <ul className="flex flex-col gap-3">
              <Bullet>Photo ID, in person.</Bullet>
              <Bullet>A Basic DBS certificate, the criminal record check anyone can apply for on gov.uk.</Bullet>
              <Bullet>Public liability insurance, so a broken vase or a scratched floor is covered.</Bullet>
              <Bullet>At least six months cleaning other people’s homes.</Bullet>
            </ul>
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="text-3xl">What you are not signing</h2>
            <ul className="flex flex-col gap-3">
              <Bullet>No contract and no notice period. Agencies around here ask for two months' notice or three months paid up front.</Bullet>
              <Bullet>No cash on the doorstep. A card link after each clean, with the split shown on it.</Bullet>
              <Bullet>No lock-in for the cleaner either. They keep the regulars they win, so they have every reason to keep turning up.</Bullet>
            </ul>
            <p className="pt-2 text-text-2">
              Something not right after the first clean? Say so and we rematch you. <Link href="/terms">The terms, in plain words.</Link>
            </p>
          </div>
        </div>
      </section>

      <section className="gutter py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl">Where we are</h2>
            <p className="measure text-text-2">Twenty districts to start, chosen because that is where our first cleaners live. A district opens when at least three vetted cleaners cover it.</p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {DISTRICT_GROUPS.map((g) => (
              <div key={g} className="flex flex-col gap-2">
                <h3 className="text-lg">{g}</h3>
                <ul className="flex flex-col gap-1 text-text-2">
                  {LAUNCH_DISTRICTS.filter((d) => d.group === g).map((d) => (
                    <li key={d.code}>
                      <span className="font-mono font-bold text-text">{d.code}</span> {d.name}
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

      <section className="gutter border-t border-border bg-accent-tint py-16">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl">Clean homes for a living?</h2>
            <p className="text-text-2">Set your own rate, keep every penny of it, answer only the requests you want. No lead fees, no subscription.</p>
          </div>
          <LinkButton href="/for-cleaners" variant="secondary">
            How it works for cleaners
          </LinkButton>
        </div>
      </section>
    </main>
  );
}
