import type { Metadata } from "next";
import Link from "next/link";
import { ServiceIcon } from "@/components/service-icon";
import { getFromPrices, getMarketSummary } from "@/features/cleaners/from-prices";
import { BRAND } from "@/lib/brand";
import { formatPence } from "@/lib/money";
import { JsonLd } from "@/lib/json-ld";
import { FEE_RULES, quoteFee, type FeeInput } from "@/lib/pricing";
import { pageMeta } from "@/lib/seo";
import { SERVICES } from "@/lib/services";
import { frequencyChoice, frequencyLabel, hoursLabel, type Frequency } from "@/lib/slots";
import { graph, offerCatalog, serviceOffers } from "@/lib/structured-data";

export const metadata: Metadata = pageMeta({
  title: "Prices and how the fee is worked out",
  description: `What a cleaner, handyman or gardener costs on ${BRAND.name} today, and the public formula behind the fee: the job, the pro and local demand, never who you are.`,
  path: "/pricing",
});

const times = (n: number) => `×${n.toFixed(2)}`;
const pct = (n: number) => `${Math.round(n * 100)}%`;

const EXAMPLES: Array<{ title: string; who: string; input: FeeInput; frequency: Frequency }> = [
  { title: "A weekly clean", who: "An established cleaner at £14.50, in a balanced district", input: { ratePence: 1450, hours: 2.5, frequency: "weekly", market: { demand: 4, supply: 4 }, proRegulars: 5 }, frequency: "weekly" },
  { title: "A one-off handyman job", who: "A handyman at £24.00, in a busy district", input: { ratePence: 2400, hours: 2, frequency: "once", market: { demand: 9, supply: 3 }, proRegulars: 2 }, frequency: "once" },
  { title: "A new gardener's first booking", who: "A gardener at £17.00 with no regulars yet, in a quiet district", input: { ratePence: 1700, hours: 3, frequency: "fortnightly", market: { demand: 1, supply: 6 }, proRegulars: 0 }, frequency: "fortnightly" },
];

function Rule({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="grid gap-3 border-t border-border py-5 sm:grid-cols-[3rem_1fr]">
      <span className="flex size-9 items-center justify-center rounded-full bg-night font-bold text-night-fg tnum">{n}</span>
      <div className="flex flex-col gap-2">
        <h3 className="text-lg">{title}</h3>
        <div className="flex flex-col gap-2 text-text-2">{children}</div>
      </div>
    </li>
  );
}

/** The fee formula, rendered from FEE_RULES so this page cannot drift from what the service charges. */
export default async function PricingPage() {
  const [from, summary] = await Promise.all([getFromPrices(), getMarketSummary()]);
  const offers = serviceOffers(from);
  const r = FEE_RULES;
  const freqs: Frequency[] = ["weekly", "fortnightly", "monthly", "once"];

  return (
    <main id="main" className="gutter mx-auto flex w-full max-w-4xl flex-col gap-12 py-16">
      {/* The "Prices today" table below, for search engines: the same figures, and only for services someone can book. */}
      {offers.length ? <JsonLd data={graph(offerCatalog(offers))} /> : null}
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl">How the fee is worked out</h1>
        <p className="measure text-lg text-text-2">
          Every price on {BRAND.name} is the pro’s own rate plus our fee. The fee comes from one formula, the same for everyone, and this page is that formula. It looks at the job, the pro and how busy the district is. It never looks at who you are.
        </p>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-2xl">The formula</h2>
        <ol>
          <Rule n={1} title={`Start at ${r.basePercent}% of the pro’s rate`}>
            <p>Pros set their own hourly rate. The fee starts as a share of it, so a pro who charges more does not pay more: the household does, and sees it.</p>
          </Rule>
          <Rule n={2} title="Adjust for how often">
            <p>Regular work costs less to arrange per visit than a one-off, which needs a fresh match and more support.</p>
            <ul className="flex flex-wrap gap-2">
              {freqs.map((f) => (
                <li key={f} className="rounded-full bg-surface-3 px-3 py-1 text-xs tnum">
                  {frequencyChoice(f)} <strong>{times(r.frequency[f])}</strong>
                </li>
              ))}
            </ul>
          </Rule>
          <Rule n={3} title="Adjust for long visits">
            <p>
              Visits of {r.longVisit.fromHours} hours or more: <strong className="tnum">{times(r.longVisit.multiplier)}</strong>. The matching work is the same, spread over more hours.
            </p>
          </Rule>
          <Rule n={4} title="Help new pros start">
            <p>
              A pro with no regular households yet: <strong className="tnum">{times(r.newPro)}</strong>. Their first bookings cost households a little less, so good new pros get going faster.
            </p>
          </Rule>
          <Rule n={5} title="Adjust for local demand">
            <p>
              For the service and the household’s district, we divide the requests in the last {r.marketWindowDays} days by the approved pros who cover it, adding one to each side so a district with no history reads as balanced. Plenty of pros lowers the fee to{" "}
              <strong className="tnum">{times(r.market.min)}</strong>; pros fully booked raises it, never above <strong className="tnum">{times(r.market.max)}</strong>.
            </p>
            <table className="w-full max-w-md text-left text-xs tnum">
              <thead>
                <tr className="text-text-2">
                  <th className="py-1 font-bold">Requests for each pro</th>
                  <th className="py-1 font-bold">Multiplier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="py-1">Half a request or fewer</td>
                  <td className="py-1">{times(r.market.min)}</td>
                </tr>
                <tr>
                  <td className="py-1">One request each</td>
                  <td className="py-1">×1.00</td>
                </tr>
                <tr>
                  <td className="py-1">Two each</td>
                  <td className="py-1">×1.10</td>
                </tr>
                <tr>
                  <td className="py-1">Three or more each</td>
                  <td className="py-1">{times(r.market.max)}</td>
                </tr>
              </tbody>
            </table>
          </Rule>
          <Rule n={6} title="Round, and keep inside the limits">
            <p>
              Rounded to the nearest {r.roundToPence}p. Never less than <strong className="tnum">{formatPence(r.floorPerHourPence)}</strong> or more than <strong className="tnum">{formatPence(r.capPerHourPence)}</strong> an hour, and at least{" "}
              <strong className="tnum">{formatPence(r.minPerVisitPence)}</strong> a visit, which covers card costs on short jobs.
            </p>
          </Rule>
        </ol>
      </section>

      <section className="flex flex-col gap-4 rounded bg-surface-2 p-6 md:p-8">
        <h2 className="text-2xl">What the formula never uses</h2>
        <p className="text-text-2">
          Your name, address beyond its district, device, browser, past spending, how often you have looked, or anything else about you. Two households asking the same pro for the same job in the same district see the same fee. The price is locked when you ask, so it cannot change between asking and paying.
        </p>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">Worked examples</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {EXAMPLES.map((e) => {
            const q = quoteFee(e.input);
            return (
              <article key={e.title} className="flex flex-col gap-3 rounded border border-border p-5">
                <h3 className="text-lg">{e.title}</h3>
                <p className="text-xs text-text-2">
                  {e.who}. {hoursLabel(e.input.hours)}, {frequencyLabel(e.frequency)}.
                </p>
                <ul className="flex flex-col gap-1 text-xs tnum">
                  {q.factors.map((f) => (
                    <li key={f.key} className="flex justify-between gap-3">
                      <span className="text-text-2">{f.label}</span>
                      <strong>{f.key === "base" ? pct(f.multiplier) : times(f.multiplier)}</strong>
                    </li>
                  ))}
                </ul>
                <p className="border-t border-border pt-3 tnum">
                  Fee <strong>{formatPence(q.feePerHourPence)}</strong> an hour{q.limitedBy ? ` (${q.limitedBy === "minimum" ? "visit minimum applies" : `hits the ${q.limitedBy}`})` : ""}. Visit <strong>{formatPence(q.totalPence)}</strong>, of which {formatPence(q.proSharePence)} to the pro.
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">Prices today, by service</h2>
        <p className="text-text-2">Updated every hour. “From” is the lowest all-in price someone could book today for a typical visit, with the cheapest rhythm the service allows.</p>
        <div className="overflow-x-auto rounded border border-border">
          <table className="w-full min-w-xl text-left tnum">
            <thead className="bg-surface-2 text-xs text-text-2">
              <tr>
                <th className="px-4 py-3 font-bold">Service</th>
                <th className="px-4 py-3 text-right font-bold">Approved pros</th>
                <th className="px-4 py-3 text-right font-bold">Requests, last {r.marketWindowDays} days</th>
                <th className="px-4 py-3 text-right font-bold">From, an hour all in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {SERVICES.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      <ServiceIcon id={s.id} size={20} className="text-text-2" />
                      {s.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">{summary[s.id].pros}</td>
                  <td className="px-4 py-3 text-right">{summary[s.id].requests}</td>
                  <td className="px-4 py-3 text-right font-bold">{from[s.id] ? formatPence(from[s.id]!.pricePerHourPence) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted">
          If we change the formula, this page changes first, with what changed and when. Questions about a price: <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>. <Link href="/terms">The terms</Link> say the same in legal words.
        </p>
      </section>
    </main>
  );
}
