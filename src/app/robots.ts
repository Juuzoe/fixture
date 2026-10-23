import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

/** Public pages are open to search engines; signed-in areas are not, and nothing there is linked publicly anyway. */
export default function robots(): MetadataRoute.Robots {
  const base = BRAND.url.replace(/\/$/, "");
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/home", "/find", "/introductions", "/pros/", "/states", "/api/"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
