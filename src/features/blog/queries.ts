import "server-only";
import config from "@payload-config";
import { convertLexicalToMarkdown, editorConfigFactory } from "@payloadcms/richtext-lexical";
import { cacheLife, cacheTag } from "next/cache";
import { getPayload, type Where } from "payload";
import type { Media } from "@/cms/payload-types";
import type { ServiceId } from "@/lib/services";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  /** Markdown, converted from the rich text written in the admin and rendered by markdown.tsx, as before the move. */
  body: string;
  service: ServiceId | null;
  cover: { url: string; alt: string; width: number; height: number } | null;
  published_at: string | null;
  updated_at: string;
};

function coverOf(m: unknown): Post["cover"] {
  if (!m || typeof m !== "object") return null;
  const media = m as Media;
  const card = media.sizes?.card;
  const url = card?.url ?? media.url;
  if (!url) return null;
  // Payload gives absolute addresses when the site's address is set; the page wants its own path.
  const path = url.replace(/^https?:\/\/[^/]+/, "");
  return { url: path, alt: media.alt, width: card?.width ?? media.width ?? 800, height: card?.height ?? media.height ?? 450 };
}

/** Published guides from the admin (src/cms/collections/posts.ts), newest first. */
async function published(where?: Where): Promise<Post[]> {
  const payload = await getPayload({ config });
  const editorConfig = await editorConfigFactory.default({ config: payload.config });
  const res = await payload.find({
    collection: "posts",
    where: where ? { and: [{ _status: { equals: "published" } }, where] } : { _status: { equals: "published" } },
    sort: "-publishedAt",
    limit: 500,
    depth: 1,
  });
  // The slug is filled from the title on save (the collection's hook), so a saved guide always has one.
  return res.docs.filter((d) => d.slug).map((d) => ({
    id: String(d.id),
    slug: d.slug as string,
    title: d.title,
    excerpt: d.excerpt,
    body: convertLexicalToMarkdown({ data: d.content, editorConfig }),
    service: (d.service ?? null) as ServiceId | null,
    cover: coverOf(d.cover),
    published_at: d.publishedAt ?? null,
    updated_at: d.updatedAt,
  }));
}

/** Cached for a day, and refreshed the moment a guide is saved in the admin (the collection's afterChange hook). */
export async function getPublishedPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("days");
  cacheTag("posts");
  return published();
}

export async function getPublishedPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("days");
  cacheTag("posts");
  return (await published({ slug: { equals: slug } }))[0] ?? null;
}

/** About 200 words a minute, never less than one. */
export function readingMinutes(body: string): number {
  return Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));
}
