import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

/**
 * The demo is closed to search engines for now. To open the public pages, allow "/" and keep the signed-in areas
 * disallowed. /find and /pros/[id] are open to visitors but carry noindex of their own: they list named people.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", disallow: "/" }],
    sitemap: `${BRAND.url.replace(/\/$/, "")}/sitemap.xml`,
  };
}
