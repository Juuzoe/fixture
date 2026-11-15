// What a public page tells a search engine and a link preview about itself. Pure, so node:test can import it.
import { BRAND } from "./brand.ts";

/** The picture a pasted link shows: src/app/opengraph-image.png (scripts/brand/build_og.mjs). */
export const OG_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630, alt: `${BRAND.name}. ${BRAND.tagline}` } as const;

/** The home page's title and description, also the site's defaults (src/app/(site)/layout.tsx). The town comes early: a results page cuts a title at about 60 characters. */
export const HOME_TITLE = `Cleaners and handymen in Birmingham, met in person · ${BRAND.name}`;
export const HOME_DESCRIPTION =
  "Vetted cleaners, handymen and gardeners in south-west Birmingham, Sutton Coldfield and Solihull. Every pro met in person. See the price and their share first.";

/**
 * A description cut to what a results page shows (about 160 characters): at the last full sentence that fits,
 * else at a word with an ellipsis. Google cuts a longer one mid-word, or rewrites it.
 */
export function snippet(text: string, max = 160): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const sentence = cut.lastIndexOf(". ");
  if (sentence >= max / 2) return cut.slice(0, sentence + 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
}

/** The day each legal page last changed, for the page itself and for the sitemap. */
export const LEGAL_UPDATED = { terms: "2026-11-13", privacy: "2026-11-05" } as const;

const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-11-13" as "13 November 2026". */
export function longDateOf(isoDay: string): string {
  return longDate.format(new Date(`${isoDay}T00:00:00Z`));
}

export type PageMeta = {
  title: string | { absolute: string };
  description: string;
  alternates: { canonical: string };
  openGraph: { type: "website"; siteName: string; locale: "en_GB"; url: string; title: string; description: string; images: Array<typeof OG_IMAGE> };
};

/**
 * A public page's title, description, canonical address and link preview, from one set of words.
 *
 * Next merges metadata shallowly: a page that sets no openGraph of its own inherits the layout's whole object. So a
 * link to Pricing or For pros pasted into WhatsApp previewed as the home page, with the home page's title and no
 * address of its own. Every public page now states its own.
 */
export function pageMeta({
  title,
  description,
  path,
  absoluteTitle,
  preview,
}: {
  title: string;
  description: string;
  path: string;
  /** The title as given, without the site's name added after it. */
  absoluteTitle?: boolean;
  /** The line under the title in a link preview, where it should differ from the search description. */
  preview?: string;
}): PageMeta {
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: BRAND.name, locale: "en_GB", url: path, title, description: preview ?? description, images: [OG_IMAGE] },
  };
}
