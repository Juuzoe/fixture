import type { Payload } from "payload";
import { convertMarkdownToLexical, editorConfigFactory } from "@payloadcms/richtext-lexical";
import { all, one, run } from "../server/db/connection.ts";

type LegacyPost = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  service: string | null;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * The guides written before the admin moved to Payload lived in the app's posts table as Markdown. On the first start
 * they are copied into Payload once, drafts as drafts, keeping their addresses and first-published dates.
 */
export async function importLegacyPosts(payload: Payload): Promise<void> {
  if (one(`SELECT name FROM cms_imports WHERE name = 'posts'`)) return;
  const rows = all<LegacyPost>(`SELECT slug, title, excerpt, body, service, status, published_at, created_at, updated_at FROM posts ORDER BY created_at`);
  if (rows.length) {
    const editorConfig = await editorConfigFactory.default({ config: payload.config });
    for (const r of rows) {
      const exists = await payload.find({ collection: "posts", where: { slug: { equals: r.slug } }, limit: 1, depth: 0, draft: true, overrideAccess: true });
      if (exists.docs.length) continue;
      try {
        await payload.create({
          collection: "posts",
          data: {
            title: r.title,
            excerpt: r.excerpt,
            slug: r.slug,
            service: (r.service ?? undefined) as never,
            content: convertMarkdownToLexical({ editorConfig, markdown: r.body }),
            publishedAt: r.published_at ?? undefined,
            _status: r.status,
            // Kept, so a guide does not read "updated today" because it moved.
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          },
          draft: r.status === "draft",
          overrideAccess: true,
          context: { skipRevalidate: true },
        });
      } catch (e) {
        payload.logger.error({ err: e, slug: r.slug }, "Could not copy an old post into Payload; it is still in the posts table");
      }
    }
  }
  run(`INSERT INTO cms_imports (name, at) VALUES ('posts', ?)`, new Date().toISOString());
}
