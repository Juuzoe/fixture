import type { MetadataRoute } from "next";
import { getPublishedPosts } from "@/features/blog/queries";
import { BRAND } from "@/lib/brand";
import { LEGAL_UPDATED } from "@/lib/seo";
import { SERVICES } from "@/lib/services";

/**
 * Public pages, each service's page and every published guide. Refreshed whenever a post is saved, through the posts cache tag.
 *
 * A date is given only where one is known: a guide's last save, the newest guide for the list of them, and the day
 * each legal page last changed. Search engines ignore a priority or a change frequency, so neither is stated.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = BRAND.url.replace(/\/$/, "");
  const posts = await getPublishedPosts();
  const newestGuide = posts.map((p) => p.updated_at).sort().at(-1);
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/` },
    { url: `${base}/for-pros` },
    { url: `${base}/pricing` },
    ...SERVICES.map((s) => ({ url: `${base}/services/${s.id}` })),
    { url: `${base}/blog`, ...(newestGuide ? { lastModified: newestGuide } : {}) },
    { url: `${base}/terms`, lastModified: LEGAL_UPDATED.terms },
    { url: `${base}/privacy`, lastModified: LEGAL_UPDATED.privacy },
  ];
  return [...pages, ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.updated_at }))];
}
