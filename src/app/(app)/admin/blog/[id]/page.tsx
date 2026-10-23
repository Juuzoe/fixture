import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/button";
import { Notice } from "@/components/feedback";
import { removePost } from "@/features/blog/actions";
import { PostForm } from "@/features/blog/post-form";
import { getPost } from "@/features/blog/queries";
import { formatDateTime } from "@/lib/dates";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPost({ params, searchParams }: PageProps<"/admin/blog/[id]">) {
  const { id } = await params;
  await requireUser(`/admin/blog/${id}`);
  const post = getPost(id);
  if (!post) notFound();
  const sp = await searchParams;
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="text-xs text-text-2">
          <Link href="/admin/blog">Blog</Link>
        </p>
        <h1 className="text-3xl">Edit post</h1>
        <p className="text-xs text-text-2">
          {post.status === "published" && post.published_at ? (
            <>
              Published {formatDateTime(post.published_at)}. <Link href={`/blog/${post.slug}`}>View it on the site</Link>.
            </>
          ) : (
            "Draft. Only admins can see it."
          )}
        </p>
      </header>
      {sp.saved === "published" ? <Notice tone="ok" title="Published.">It is live on the blog and in the sitemap now.</Notice> : null}
      {sp.saved === "draft" ? <Notice tone="info" title="Saved as a draft.">Nothing changes on the site until you publish it.</Notice> : null}
      <PostForm key={post.updated_at} initial={{ id: post.id, title: post.title, slug: post.slug, excerpt: post.excerpt, body: post.body, service: post.service, status: post.status }} />
      <details className="max-w-xl rounded border border-border p-4">
        <summary className="cursor-pointer font-bold text-danger">Delete this post</summary>
        <form action={removePost} className="flex flex-col gap-3 pt-3">
          <input type="hidden" name="id" value={post.id} />
          <p className="text-text-2">It disappears from the blog and the sitemap straight away, and links to it stop working. This cannot be undone.</p>
          <div>
            <Button type="submit" variant="danger">
              Delete for good
            </Button>
          </div>
        </form>
      </details>
    </div>
  );
}
