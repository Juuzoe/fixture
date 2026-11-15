import assert from "node:assert/strict";
import { test } from "node:test";
import { formatLongDate } from "./dates.ts";
import { pageMeta, HOME_TITLE, HOME_DESCRIPTION } from "./seo.ts";
import { SERVICES } from "./services.ts";
import { breadcrumbs, graph, guide, offerCatalog, organization, serviceNode, serviceOffers, website, ORGANIZATION_ID } from "./structured-data.ts";

// What the public pages tell a search engine about Fixture. The rule these hold: nothing is stated that a page does not show.

test("the organisation carries no address, phone, hours, rating or review: there is none to publish", () => {
  const text = JSON.stringify(graph(organization(serviceOffers({ cleaning: { pricePerHourPence: 1790 } })), website()));
  for (const key of ["address", "telephone", "openingHours", "aggregateRating", "review", "LocalBusiness", "priceRange"]) {
    assert.ok(!text.includes(`"${key}`), `the structured data states ${key}`);
  }
  assert.ok(text.includes('"@type":"Organization"'));
  assert.ok(text.includes('"@type":"WebSite"'));
});

test("a service has an offer only when somebody could book it today, at the price the page shows", () => {
  const offers = serviceOffers({ cleaning: { pricePerHourPence: 1790 }, gardening: { pricePerHourPence: 2205 } });
  assert.equal(offers.length, 2);
  const cleaning = offers[0] as { itemOffered: { name: string; broker: { "@id": string } }; priceSpecification: { minPrice: string; priceCurrency: string; unitCode: string } };
  assert.equal(cleaning.itemOffered.name, "Regular cleaning");
  assert.deepEqual(cleaning.priceSpecification.minPrice, "17.90");
  assert.equal(cleaning.priceSpecification.priceCurrency, "GBP");
  assert.equal(cleaning.priceSpecification.unitCode, "HUR");
  // Fixture arranges the work; the pro does it. It is never named as the provider.
  assert.equal(cleaning.itemOffered.broker["@id"], ORGANIZATION_ID);
  assert.ok(!JSON.stringify(offers).includes('"provider"'));
  assert.deepEqual(serviceOffers({}), []);
  assert.equal((organization([]) as { makesOffer?: unknown }).makesOffer, undefined);
  assert.equal((offerCatalog(offers) as { itemListElement: unknown[] }).itemListElement.length, 2);
});

test("a service's own page names the service and where, with a price only when one can be booked", () => {
  const handyman = SERVICES.find((s) => s.id === "handyman")!;
  const priced = serviceNode(handyman, { pricePerHourPence: 2450 }) as { name: string; url: string; broker: { "@id": string }; areaServed: unknown[]; offers?: { priceSpecification: { minPrice: string } } };
  assert.equal(priced.name, "Handyman jobs");
  assert.ok(priced.url.endsWith("/services/handyman"));
  assert.equal(priced.broker["@id"], ORGANIZATION_ID);
  assert.ok(priced.areaServed.length > 3);
  assert.equal(priced.offers?.priceSpecification.minPrice, "24.50");
  assert.equal((serviceNode(handyman) as { offers?: unknown }).offers, undefined);
  assert.ok(!JSON.stringify(priced).includes('"provider"'));
});

test("a guide names its dates and its place in the site, and a picture only when it has one", () => {
  const post = { slug: "what-is-a-basic-dbs-check", title: "What is a Basic DBS check?", excerpt: "The check anyone can get.", published_at: "2026-11-01T09:00:00.000Z", updated_at: "2026-11-03T09:00:00.000Z", cover: null };
  const g = guide(post, "Regular cleaning") as Record<string, unknown>;
  assert.equal(g["@type"], "BlogPosting");
  assert.equal(g.headline, post.title);
  assert.equal(g.datePublished, post.published_at);
  assert.equal(g.dateModified, post.updated_at);
  assert.equal(g.articleSection, "Regular cleaning");
  assert.equal(g.image, undefined);
  assert.ok(String(g.mainEntityOfPage).endsWith("/blog/what-is-a-basic-dbs-check"));
  const withCover = guide({ ...post, cover: { url: "/api/media/file/dbs.webp", width: 800, height: 450 } }) as { image: { url: string } };
  assert.ok(withCover.image.url.endsWith("/api/media/file/dbs.webp"));
  assert.ok(/^https?:\/\//.test(withCover.image.url), "an image address must be absolute");

  const trail = breadcrumbs([["Home", "/"], ["Guides", "/blog"], [post.title, `/blog/${post.slug}`]]) as { itemListElement: Array<{ position: number; name: string; item: string }> };
  assert.deepEqual(trail.itemListElement.map((i) => i.position), [1, 2, 3]);
  assert.equal(trail.itemListElement[1]!.name, "Guides");
  assert.ok(trail.itemListElement[2]!.item.endsWith(`/blog/${post.slug}`));
});

test("every public page states its own link preview, and the home title keeps the town inside what a results page shows", () => {
  const m = pageMeta({ title: "Prices and how the fee is worked out", description: "What it costs.", path: "/pricing" });
  assert.equal(m.title, "Prices and how the fee is worked out");
  assert.equal(m.alternates.canonical, "/pricing");
  assert.equal(m.openGraph.url, "/pricing");
  assert.equal(m.openGraph.title, "Prices and how the fee is worked out");
  assert.equal(m.openGraph.images.length, 1);
  assert.deepEqual(pageMeta({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/", absoluteTitle: true }).title, { absolute: HOME_TITLE });
  assert.ok(HOME_TITLE.indexOf("Birmingham") < 40, "the town is cut off in a results page");
  assert.ok(HOME_DESCRIPTION.length <= 160, `the description is ${HOME_DESCRIPTION.length} characters`);
  assert.equal(formatLongDate("2026-11-13"), "13 November 2026");
  assert.equal(formatLongDate("2026-06-30"), "30 June 2026", "a summer day stays that day on London time");
});
