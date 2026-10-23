import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { all, one, run } from "@/server/db/connection";
import { newId, nowIso } from "@/lib/ids";
import type { ServiceId } from "@/lib/services";
import type { PostInput } from "./schema";

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  service: ServiceId | null;
  status: "draft" | "published";
  author_id: string | null;
  author_name: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

const SELECT = "SELECT p.*, u.name AS author_name FROM posts p LEFT JOIN users u ON u.id = p.author_id";

/** Every post, drafts first then newest: the admin's list. */
export function listPosts(): Post[] {
  return all<Post>(`${SELECT} ORDER BY CASE p.status WHEN 'draft' THEN 0 ELSE 1 END, COALESCE(p.published_at, p.updated_at) DESC`);
}

export function getPost(id: string): Post | null {
  return one<Post>(`${SELECT} WHERE p.id = ?`, id) ?? null;
}

export function slugTaken(slug: string, exceptId?: string): boolean {
  return Boolean(one<{ id: string }>("SELECT id FROM posts WHERE slug = ? AND id <> ?", slug, exceptId ?? ""));
}

/** Published posts, newest first. Cached for a day and refreshed the moment the admin saves a post. */
export async function getPublishedPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("days");
  cacheTag("posts");
  // node:sqlite rows have a null prototype, which the cache cannot serialise; copy them into plain objects.
  return all<Post>(`${SELECT} WHERE p.status = 'published' ORDER BY p.published_at DESC`).map((r) => ({ ...r }));
}

export async function getPublishedPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("days");
  cacheTag("posts");
  const r = one<Post>(`${SELECT} WHERE p.slug = ? AND p.status = 'published'`, slug);
  return r ? { ...r } : null;
}

export function createPost(input: PostInput, authorId: string): string {
  const id = newId();
  const now = nowIso();
  run(
    "INSERT INTO posts (id, slug, title, excerpt, body, service, status, author_id, published_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    input.slug,
    input.title,
    input.excerpt,
    input.body,
    input.service,
    input.status,
    authorId,
    input.status === "published" ? now : null,
    now,
    now,
  );
  return id;
}

/** Keeps the first publication date when a published post is edited; sets it when a draft is first published. */
export function updatePost(id: string, input: PostInput): void {
  const now = nowIso();
  run(
    `UPDATE posts SET slug = ?, title = ?, excerpt = ?, body = ?, service = ?, status = ?,
       published_at = CASE WHEN ? = 'published' THEN COALESCE(published_at, ?) ELSE published_at END, updated_at = ? WHERE id = ?`,
    input.slug,
    input.title,
    input.excerpt,
    input.body,
    input.service,
    input.status,
    input.status,
    now,
    now,
    id,
  );
}

export function deletePost(id: string): void {
  run("DELETE FROM posts WHERE id = ?", id);
}

/** About 200 words a minute, never less than one. */
export function readingMinutes(body: string): number {
  return Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));
}
