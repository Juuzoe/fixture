import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/button";
import { PriceSplit } from "@/components/price";
import { Tick } from "@/components/tick";
import { BRAND, RATE_DEFAULT_PENCE } from "@/lib/brand";

export const metadata: Metadata = {
  title: "For cleaners",
  description: "Self-employed cleaner in Birmingham, Sutton Coldfield or Solihull? Set your own rate, keep all of it, no lead fees, no contract.",
};

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Tick size={20} className="mt-1 shrink-0 text-accent-ink" />
      <span>{children}</span>
    </li>
  );
}

export default function ForCleanersPage() {
  return (
    <main id="main">
      <section className="gutter border-b border-border bg-surface py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <div className="flex flex-col gap-8">
            <h1 className="text-hero">Regular clients, on your terms.</h1>
            <p className="measure text-lg text-text-2">
              {BRAND.name} finds you households in the districts you choose, for the slots you say you are free. You set your rate. We add our fee on top, so nothing comes out of your side.
            </p>
            <div className="flex flex-wrap gap-4">
              <LinkButton href="/sign-up?role=cleaner">Apply to join</LinkButton>
              <LinkButton href="/sign-in" variant="secondary">
                Sign in
              </LinkButton>
            </div>
          </div>
          <div className="rounded border border-border bg-bg p-6">
            <PriceSplit ratePence={RATE_DEFAULT_PENCE} />
            <p className="pt-4 text-text-2">At the typical rate, a 2.5-hour weekly clean pays you £36.25 a visit, £1,885 a year, from one household.</p>
          </div>
        </div>
      </section>

      <section className="gutter py-24">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <h2 className="text-3xl">What you get</h2>
            <ul className="flex flex-col gap-3">
              <Bullet>Requests from households who already know your rate, your districts and your free windows. No haggling.</Bullet>
              <Bullet>Accept or decline each one. Declining costs nothing and changes nothing.</Bullet>
              <Bullet>Paid by bank transfer after each clean. No chasing cash.</Bullet>
              <Bullet>Your regulars are yours. If a household leaves {BRAND.name} with you, nobody owes anybody anything.</Bullet>
              <Bullet>Change your rate, your districts or your windows whenever you like.</Bullet>
            </ul>
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="text-3xl">What it costs you</h2>
            <p className="text-lg">Nothing.</p>
            <p className="text-text-2">
              Lead sites charge cleaners £7 to £14 plus VAT for each enquiry, shared with about five other people, whether or not it turns into work. Trade directories ask for a 12-month contract. Agencies take their cut out of the hourly rate.
            </p>
            <p className="text-text-2">
              {BRAND.name} charges the household £4.00 an hour on top of what you set. That pays for the vetting, the matching, the card payments and the cover when you are off. You never pay us.
            </p>
          </div>
        </div>
      </section>

      <section className="gutter border-y border-border bg-surface py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <h2 className="text-3xl">What we check</h2>
          <p className="measure text-text-2">We meet you in person once, see three documents, and you are listed the same week.</p>
          <ol className="grid gap-8 md:grid-cols-3">
            <li className="flex flex-col gap-2">
              <h3 className="text-xl">Photo ID</h3>
              <p className="text-text-2">Passport, driving licence or biometric residence permit, plus your right to work.</p>
            </li>
            <li className="flex flex-col gap-2">
              <h3 className="text-xl">Basic DBS</h3>
              <p className="text-text-2">
                The criminal record check anyone can get. £20 on <a href="https://www.gov.uk/request-copy-criminal-record">gov.uk</a>, about two weeks. Already have one from the last year? That works.
              </p>
            </li>
            <li className="flex flex-col gap-2">
              <h3 className="text-xl">Public liability insurance</h3>
              <p className="text-text-2">£1m cover as a sole trader is around £6 a month from the usual insurers. It protects you if something gets damaged.</p>
            </li>
          </ol>
          <p className="text-text-2">
            Six months cleaning other people’s homes is the minimum. You stay self-employed: you decide your rate, your hours, your districts, and whether to take each job. <Link href="/terms">The terms say so in writing.</Link>
          </p>
        </div>
      </section>

      <section className="gutter py-16">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl">Ready?</h2>
            <p className="text-text-2">Ten minutes to fill in, one meeting, then households can find you.</p>
          </div>
          <LinkButton href="/sign-up?role=cleaner">Apply to join</LinkButton>
        </div>
      </section>
    </main>
  );
}
