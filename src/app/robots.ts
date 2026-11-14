import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";
import { robotsRules } from "@/lib/indexing";
import { searchIndexingOn } from "@/server/env";

/**
 * Closed to search engines until SEARCH_INDEXING=1 (src/server/env.ts). Open, the public pages are allowed and the
 * signed-in areas are not fetched. Find a pro and the profiles list named people: they are kept out of search by
 * noindex, in a header and on the page, which a crawler has to be let in to read (src/lib/indexing.ts).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [robotsRules(searchIndexingOn)],
    sitemap: `${BRAND.url.replace(/\/$/, "")}/sitemap.xml`,
  };
}
