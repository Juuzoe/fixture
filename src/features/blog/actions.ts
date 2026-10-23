"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAuth } from "@/server/auth/session";
import { createPost, deletePost, getPost, slugTaken, updatePost } from "./queries";
import { PostSchema, slugify } from "./schema";

export type PostFormState = { error?: string; fieldErrors?: Partial<Record<string, string>>; values?: Record<string, string> };

/** Creates or updates a post. Publishing refreshes the blog, the post page and the sitemap at once. */
export async function savePost(_prev: PostFormState, formData: FormData): Promise<PostFormState> {
  const user = await requireAuth("admin");
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "");
  const raw = {
    title,
    slug: String(formData.get("slug") ?? "").trim() || slugify(title),
    excerpt: String(formData.get("excerpt") ?? ""),
    body: String(formData.get("body") ?? ""),
    service: String(formData.get("service") ?? ""),
    status: String(formData.get("status") ?? "draft"),
  };
  const parsed = PostSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<string, string>> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { fieldErrors, values: raw };
  }
  if (slugTaken(parsed.data.slug, id || undefined)) return { fieldErrors: { slug: "Another post already uses this address." }, values: raw };
  let postId = id;
  if (id) {
    if (!getPost(id)) return { error: "That post no longer exists.", values: raw };
    updatePost(id, parsed.data);
  } else {
    postId = createPost(parsed.data, user.id);
  }
  updateTag("posts");
  redirect(`/admin/blog/${postId}?saved=${parsed.data.status}`);
}

export async function removePost(formData: FormData): Promise<void> {
  await requireAuth("admin");
  const id = String(formData.get("id") ?? "");
  if (!getPost(id)) throw new Error("No such post");
  deletePost(id);
  updateTag("posts");
  redirect("/admin/blog?deleted=1");
}
