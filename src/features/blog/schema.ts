import { z } from "zod";
import { isServiceId, type ServiceId } from "@/lib/services";

/** Lower-case words joined by hyphens: the post's address under /blog/. */
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

export const PostSchema = z.object({
  title: z.string().trim().min(8, "A title of 8 characters or more").max(110, "110 characters at most, or search results cut it off"),
  slug: z.string().trim().toLowerCase().min(3, "3 characters or more").max(80, "80 characters at most").regex(SLUG, "Lower-case letters, numbers and single hyphens only"),
  excerpt: z.string().trim().min(50, "Search engines show about 150 characters; write at least 50").max(170, "170 characters at most, or search results cut it off"),
  body: z.string().trim().min(200, "A post needs at least a few paragraphs: 200 characters or more"),
  service: z
    .string()
    .optional()
    .transform((v) => (v && isServiceId(v) ? (v as ServiceId) : null)),
  status: z.enum(["draft", "published"]),
});

export type PostInput = z.infer<typeof PostSchema>;
