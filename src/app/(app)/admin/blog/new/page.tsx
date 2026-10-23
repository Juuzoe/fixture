import type { Metadata } from "next";
import Link from "next/link";
import { PostForm } from "@/features/blog/post-form";
import { requireUser } from "@/server/auth/session";

export const metadata: Metadata = { title: "New post" };

export default async function NewPost() {
  await requireUser("/admin/blog/new");
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="text-xs text-text-2">
          <Link href="/admin/blog">Blog</Link>
        </p>
        <h1 className="text-3xl">New post</h1>
      </header>
      <PostForm initial={{ title: "", slug: "", excerpt: "", body: "", service: null, status: "draft" }} />
    </div>
  );
}
