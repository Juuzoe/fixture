// The schema.org description of Fixture that the public pages carry as JSON-LD (src/lib/json-ld.tsx renders it).
// Pure, so node:test can import it. Only facts the pages show: no address, phone, hours, rating or review exists to
// publish, so none is stated, and a search engine is never told more than a visitor can read.
import { BRAND } from "./brand.ts";
import { LAUNCH_DISTRICTS } from "./districts.ts";
import { penceToInput } from "./money.ts";
import { SERVICES, type Service, type ServiceId } from "./services.ts";

const base = BRAND.url.replace(/\/$/, "");

export const ORGANIZATION_ID = `${base}/#organization`;
export const WEBSITE_ID = `${base}/#website`;

/** What Fixture is, in one sentence a search engine or an assistant can quote. From the first paragraph of PRODUCT.md. */
export const WHAT_FIXTURE_IS =
  "Fixture introduces households in south-west Birmingham, Sutton Coldfield and Solihull to self-employed cleaners, handymen, gardeners, flat-pack fitters and window cleaners it has met in person, at a published hourly price that shows the pro's share.";

type Node = Record<string, unknown>;

/** An hourly "From" price, as the pages show it. */
function hourlyFrom(pence: number): Node {
  return { "@type": "UnitPriceSpecification", minPrice: penceToInput(pence), priceCurrency: "GBP", unitCode: "HUR", unitText: "hour" };
}

/** The three towns, then each launch district by its first name and its code: "Moseley (B13)". */
export function areaServed(): Node[] {
  return [
    { "@type": "City", name: "Birmingham" },
    { "@type": "City", name: "Sutton Coldfield" },
    { "@type": "City", name: "Solihull" },
    ...LAUNCH_DISTRICTS.map((d) => ({ "@type": "AdministrativeArea", name: `${d.name.split(",")[0]} (${d.code})` })),
  ];
}

/**
 * One offer per service somebody could book today, at the "From" price the page shows for it. A service with no
 * approved pro has no price, so it has no offer. Fixture is the broker: the pro does the work and is paid for it
 * (terms, section 1), so the organisation is never named as the provider.
 */
export function serviceOffers(from: Partial<Record<ServiceId, { pricePerHourPence: number }>>): Node[] {
  return SERVICES.flatMap((s) => {
    const f = from[s.id];
    if (!f) return [];
    return [
      {
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.name, serviceType: s.name, description: s.blurb, broker: { "@id": ORGANIZATION_ID } },
        priceSpecification: hourlyFrom(f.pricePerHourPence),
      },
    ];
  });
}

/** Fixture itself. An Organization, not a LocalBusiness: that type is for a place people can visit, and needs its address. */
export function organization(offers: Node[] = []): Node {
  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: BRAND.name,
    url: base,
    description: WHAT_FIXTURE_IS,
    logo: { "@type": "ImageObject", url: `${base}/apple-icon.png`, width: 180, height: 180 },
    // Only an address that receives mail: unset, the pages fall back to a placeholder nobody reads.
    ...(process.env.NEXT_PUBLIC_SUPPORT_EMAIL ? { email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL } : {}),
    areaServed: areaServed(),
    ...(offers.length ? { makesOffer: offers } : {}),
  };
}

export function website(): Node {
  return { "@type": "WebSite", "@id": WEBSITE_ID, name: BRAND.name, url: base, inLanguage: "en-GB", publisher: { "@id": ORGANIZATION_ID } };
}

/** One service, for its own page (/services/[service]): what it is, where, who arranges it, and its "From" price if it has one. */
export function serviceNode(s: Service, from?: { pricePerHourPence: number }): Node {
  const url = `${base}/services/${s.id}`;
  return {
    "@type": "Service",
    "@id": `${url}#service`,
    name: s.name,
    serviceType: s.name,
    description: s.blurb,
    url,
    broker: { "@id": ORGANIZATION_ID },
    areaServed: areaServed(),
    ...(from ? { offers: { "@type": "Offer", priceSpecification: hourlyFrom(from.pricePerHourPence) } } : {}),
  };
}

/** The prices table on Pricing, as a catalogue of the same offers. */
export function offerCatalog(offers: Node[]): Node {
  return { "@type": "OfferCatalog", "@id": `${base}/pricing#prices`, name: `${BRAND.name} prices by service`, url: `${base}/pricing`, itemListElement: offers };
}

/** The trail a page shows above its heading, in order: [name, path]. */
export function breadcrumbs(trail: Array<[name: string, path: string]>): Node {
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${base}${path}` })),
  };
}

/** A guide. Written by the person running Fixture and signed by nobody, so the organisation is its author and publisher. */
export function guide(post: { slug: string; title: string; excerpt: string; published_at: string | null; updated_at: string; cover: { url: string; width: number; height: number } | null }, section?: string): Node {
  const url = `${base}/blog/${post.slug}`;
  return {
    "@type": "BlogPosting",
    "@id": `${url}#guide`,
    headline: post.title,
    description: post.excerpt,
    inLanguage: "en-GB",
    mainEntityOfPage: url,
    ...(post.published_at ? { datePublished: post.published_at } : {}),
    dateModified: post.updated_at,
    ...(section ? { articleSection: section } : {}),
    ...(post.cover ? { image: { "@type": "ImageObject", url: `${base}${post.cover.url}`, width: post.cover.width, height: post.cover.height } } : {}),
    author: { "@id": ORGANIZATION_ID },
    publisher: { "@id": ORGANIZATION_ID },
  };
}

/** Several nodes as one JSON-LD document. */
export function graph(...nodes: Node[]): Node {
  return { "@context": "https://schema.org", "@graph": nodes };
}
