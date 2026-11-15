import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs, type Trail } from "@/components/breadcrumbs";
import { LinkButton } from "@/components/button";
import { ServiceIcon } from "@/components/service-icon";
import { VettingChecks } from "@/components/vetting-checks";
import { getPublishedPosts } from "@/features/blog/queries";
import { getFromPrices } from "@/features/cleaners/from-prices";
import { FromPriceBox, IncludesList } from "@/features/households/service-facts";
import { BRAND } from "@/lib/brand";
import { DISTRICT_GROUPS, LAUNCH_DISTRICTS } from "@/lib/districts";
import { JsonLd } from "@/lib/json-ld";
import { formatPence } from "@/lib/money";
import { pageMeta, snippet } from "@/lib/seo";
import { SERVICES, isServiceId, serviceById, type ServiceId } from "@/lib/services";
import { frequencyChoice, hoursLabel } from "@/lib/slots";
import { breadcrumbs, graph, organization, serviceNode } from "@/lib/structured-data";

/**
 * One page per service: what it is, what is included, what it costs today, who does it and where. Every word comes
 * from src/lib/services.ts and from sentences the landing page already says, so nothing here is a new claim.
 *
 * Why it exists: Find a pro and the profiles name people and are kept out of search (src/lib/indexing.ts), which left
 * no page a search engine may list that is about one service. Someone looking for a handyman in Birmingham had only
 * the landing page to land on.
 */

/** What a service leaves out, where it does: each needs a registration the pilot cannot check yet (src/lib/services.ts). */
const NOT_INCLUDED: Partial<Record<ServiceId, string>> = {
  handyman: "Gas and electrical work are left out: each needs a registration we cannot check yet.",
  gardening: "Rubbish removal is left out: it needs a waste carrier licence we cannot check yet.",
};

/** "every week, every two weeks or just once" */
function orList(items: string[]): string {
  return items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} or ${items.at(-1)}`;
}

export function generateStaticParams() {
  return SERVICES.map((s) => ({ service: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/services/[service]">): Promise<Metadata> {
  const { service } = await params;
  if (!isServiceId(service)) return { title: "Service not found" };
  const s = serviceById(service);
  const lead = `${s.name} in Birmingham, Sutton Coldfield and Solihull, from ${s.pros} we have met in person.`;
  return pageMeta({
    title: `${s.name} in Birmingham`,
    // The blurb when it fits in what a results page shows, else a shorter second sentence.
    description: [s.blurb, "See who is free and the price before you ask."].map((tail) => `${lead} ${tail}`).find((d) => d.length <= 160) ?? snippet(lead),
    path: `/services/${s.id}`,
  });
}

export default async function ServicePage({ params }: PageProps<"/services/[service]">) {
  const { service } = await params;
  if (!isServiceId(service)) notFound();
  const s = serviceById(service);
  const [from, posts] = await Promise.all([getFromPrices(), getPublishedPosts()]);
  const f = from[s.id];
  const guides = posts.filter((p) => p.service === s.id).slice(0, 3);
  const others = SERVICES.filter((x) => x.id !== s.id);
  const onceOnly = s.frequencies.length === 1 && s.frequencies[0] === "once";
  const trail: Trail = [["Home", "/"], [s.name, `/services/${s.id}`]];

  return (
    <main id="main" className="gutter mx-auto flex w-full max-w-4xl flex-col gap-12 py-12">
      <JsonLd data={graph(organization(), serviceNode(s, f), breadcrumbs(trail))} />
      <Breadcrumbs trail={trail} />

      <header className="flex flex-col gap-4">
        <ServiceIcon id={s.id} size={40} className="text-text-2" />
        <h1 className="text-4xl">{s.name} in Birmingham, Sutton Coldfield and Solihull</h1>
        <p className="measure text-xl text-text-2">
          {s.blurb} See which {s.pros} cover your district and are free when you are, with the price, before you ask anyone.
        </p>
        <div>
          <LinkButton href={`/find?service=${s.id}`}>See {s.pros} near you</LinkButton>
        </div>
      </header>

      <section className="grid gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <h2 className="text-2xl">What is included</h2>
          <IncludesList service={s} />
          {NOT_INCLUDED[s.id] ? <p className="text-text-2">{NOT_INCLUDED[s.id]}</p> : null}
          <div className="flex flex-col gap-2">
            <h3 className="text-base">Often asked for</h3>
            <ul className="flex flex-wrap gap-2">
              {s.examples.map((e) => (
                <li key={e} className="rounded-full border border-border-strong bg-surface px-3 py-2 text-xs font-bold">
                  {e}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <h2 className="text-2xl">What it costs</h2>
          <FromPriceBox service={s} from={f} className="bg-surface-2" none="No pro is approved for this service yet." />
          <p className="text-text-2">
            Each {s.pro} sets their own rate, usually {formatPence(s.rate.min)} to {formatPence(s.rate.max)} an hour, and keeps all of it. Our fee goes on top, by <Link href="/pricing">a public formula</Link>.
          </p>
          <p className="text-text-2">
            {onceOnly
              ? `Each job is one visit of ${s.hours.min} to ${hoursLabel(s.hours.max)}.`
              : `Visits are ${s.hours.min} to ${hoursLabel(s.hours.max)} long, booked ${orList(s.frequencies.map((x) => frequencyChoice(x).toLowerCase()))}.`}{" "}
            No contract: stop any time, at no cost.
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">Who does the work</h2>
        <p className="measure text-text-2">
          Before a {s.pro} appears on {BRAND.name}, we have met them and seen four things. Not right after the first visit? We find you someone else.
        </p>
        <VettingChecks />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl">Areas we cover</h2>
        <p className="measure text-text-2">A district opens for a service once three vetted pros cover it.</p>
        <dl className="grid gap-6 md:grid-cols-3">
          {DISTRICT_GROUPS.map((g) => (
            <div key={g} className="flex flex-col gap-1">
              <dt className="font-bold">{g}</dt>
              <dd className="text-text-2">
                {LAUNCH_DISTRICTS.filter((d) => d.group === g)
                  .map((d) => `${d.name} (${d.code})`)
                  .join("; ")}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-text-2">
          <Link href={`/find?service=${s.id}`}>Type your postcode</Link> to see who covers it.
        </p>
      </section>

      {guides.length ? (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl">Guides</h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {guides.map((p) => (
              <li key={p.id}>
                <Link href={`/blog/${p.slug}`} className="flex h-full flex-col gap-2 rounded border border-border p-4 text-text no-underline hover:border-text hover:no-underline">
                  <span className="font-bold leading-tight">{p.title}</span>
                  <span className="text-xs text-text-2">{p.excerpt}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <nav aria-label="Other services" className="flex flex-col gap-3 border-t border-border pt-8">
        <h2 className="text-xl">Other services</h2>
        <ul className="flex flex-wrap gap-2">
          {others.map((x) => (
            <li key={x.id}>
              <Link href={`/services/${x.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border-strong px-4 text-xs font-bold text-text no-underline hover:border-text hover:no-underline">
                <ServiceIcon id={x.id} size={16} />
                {x.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
