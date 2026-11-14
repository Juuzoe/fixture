import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/button";
import { ServiceIcon } from "@/components/service-icon";
import { Tick } from "@/components/tick";
import { EarningsCalculator } from "@/features/cleaners/earnings-calculator";
import { BRAND } from "@/lib/brand";
import { pageMeta } from "@/lib/seo";
import { SERVICES } from "@/lib/services";

export const metadata: Metadata = pageMeta({
  title: "Work for cleaners and handymen in Birmingham",
  description: "Self-employed cleaner, handyman or gardener in Birmingham, Sutton Coldfield or Solihull? Set your own rate, keep all of it. No lead fees, no contract.",
  path: "/for-pros",
});

const STEPS = [
  { title: "Create an account", body: "Name, email, mobile number and a password. Takes a minute." },
  { title: "Fill in your profile", body: "The services you offer and your rate for each, the districts you cover and the windows you are free." },
  { title: "Get three documents ready", body: "Photo ID with your right to work, a Basic DBS certificate, and public liability insurance." },
  { title: "Meet us once", body: "Half an hour in person, so we can see the originals and say hello." },
  { title: "Get approved", body: "Households in your districts can now see you for the services you ticked, at the rates you set." },
  { title: "Take the work you want", body: "Accept or decline each request. Paid by bank transfer after each visit. Your regulars stay yours." },
];

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Tick size={20} className="mt-0.5 shrink-0 text-accent-ink" />
      <span>{children}</span>
    </li>
  );
}

export default function ForProsPage() {
  return (
    <main id="main">
      <section className="band band-hero gutter py-16 text-on-night md:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div className="flex flex-col gap-6">
            <h1 className="text-hero">Regular work, at the rate you set.</h1>
            <p className="measure text-lg text-on-night-2">
              {BRAND.name} finds you households in south-west Birmingham, Sutton Coldfield and Solihull, in the districts you choose and the windows you say you are free. You set your rate. We add our fee on top, so nothing comes out of your side.
            </p>
            <div className="flex flex-wrap gap-3">
              <LinkButton href="/sign-up?role=cleaner" variant="accent">
                Join as a pro
              </LinkButton>
              <LinkButton href="/sign-in" variant="inverse">
                Sign in
              </LinkButton>
            </div>
            <ul className="flex flex-wrap gap-2" aria-label="Services you can offer">
              {SERVICES.map((s) => (
                <li key={s.id} className="inline-flex items-center gap-2 rounded-full border border-on-night-2 px-3 py-1 text-xs">
                  <ServiceIcon id={s.id} size={16} />
                  {s.short}
                </li>
              ))}
            </ul>
          </div>
          <EarningsCalculator />
        </div>
      </section>

      <section className="gutter py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-10">
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl">How to join</h2>
            <p className="measure text-text-2">Six steps. The slowest is the Basic DBS, about two weeks if you do not have one yet.</p>
          </div>
          <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-night text-lg font-bold text-night-fg tnum">{i + 1}</span>
                <h3 className="text-xl">{s.title}</h3>
                <p className="text-text-2">{s.body}</p>
              </li>
            ))}
          </ol>
          <div>
            <LinkButton href="/sign-up?role=cleaner">Start with step one</LinkButton>
          </div>
        </div>
      </section>

      <section className="band-quiet gutter py-16 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 md:grid-cols-2">
          <div className="flex flex-col gap-4">
            <h2 className="text-3xl">What you get</h2>
            <ul className="flex flex-col gap-3">
              <Bullet>Requests from households who already know your rate, your districts and your free windows. No haggling.</Bullet>
              <Bullet>Accept or decline each one. Declining costs nothing and changes nothing.</Bullet>
              <Bullet>Paid by bank transfer after each visit. No chasing cash.</Bullet>
              <Bullet>Your regulars are yours. If a household leaves {BRAND.name} with you, nobody owes anybody anything.</Bullet>
              <Bullet>Change your services, rates, districts or windows whenever you like.</Bullet>
            </ul>
          </div>
          <div className="flex flex-col gap-4">
            <h2 className="text-3xl">What it costs you</h2>
            <p className="text-2xl font-bold">Nothing.</p>
            <p className="text-text-2">
              Lead sites charge £7 to £14 plus VAT for each enquiry, shared with about five other people, whether or not it turns into work. Trade directories ask for a 12-month contract. Agencies take their cut out of the hourly rate.
            </p>
            <p className="text-text-2">
              {BRAND.name} adds its fee to the household’s price, on top of what you set, worked out by a formula anyone can read on the <Link href="/pricing">pricing page</Link>. New pros’ bookings carry a lower fee, so your first jobs come more easily. That fee pays for the vetting, the matching, the card payments and finding cover when you are off. You never pay us.
            </p>
          </div>
        </div>
      </section>

      <section className="gutter py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-8">
          <h2 className="text-3xl">What we check</h2>
          <ul className="grid gap-4 md:grid-cols-3">
            <li className="flex flex-col gap-2 rounded border border-border p-5">
              <h3 className="text-xl">Photo ID and right to work</h3>
              <p className="text-text-2">Passport, or a share code from gov.uk if you have a visa or settled status. We check it before your first job, as the law asks of us.</p>
            </li>
            <li className="flex flex-col gap-2 rounded border border-border p-5">
              <h3 className="text-xl">Basic DBS</h3>
              <p className="text-text-2">
                The criminal record check anyone can get. £20 on <a href="https://www.gov.uk/request-copy-criminal-record">gov.uk</a>, about two weeks. One from the last year works.
              </p>
            </li>
            <li className="flex flex-col gap-2 rounded border border-border p-5">
              <h3 className="text-xl">Public liability insurance</h3>
              <p className="text-text-2">£1m cover as a sole trader runs from about £6 a month for cleaning to a little more for handyman work. It protects you if something gets damaged.</p>
            </li>
          </ul>
          <p className="measure text-text-2">
            Six months doing the work in other people’s homes is the minimum. We list handyman work without gas or electrics, and gardening without rubbish removal: those need registrations we cannot check yet. You stay self-employed: you decide your rate, your hours, your districts, and whether to take each job.{" "}
            <Link href="/terms">The terms say so in writing.</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
