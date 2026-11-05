import { revalidateTag } from "next/cache";
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig } from "payload";
import { SERVICES } from "../../lib/services.ts";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(title: string): string {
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

/** The blog is cached for days (features/blog/queries.ts); any change shows on the next visit, not a stale copy. */
function refreshBlog(context: Record<string, unknown>) {
  if (context.skipRevalidate) return;
  try {
    revalidateTag("posts", { expire: 0 });
  } catch {
    // Outside a request (the first-start import of old posts) there is nothing cached to refresh.
  }
}
const afterChange: CollectionAfterChangeHook = ({ req }) => refreshBlog(req.context);
const afterDelete: CollectionAfterDeleteHook = ({ req }) => refreshBlog(req.context);

/** Guides for households and pros: written, previewed and published here, shown on /blog. */
export const Posts: CollectionConfig = {
  slug: "posts",
  labels: { singular: "Guide", plural: "Guides" },
  admin: {
    useAsTitle: "title",
    group: "Content",
    defaultColumns: ["title", "_status", "service", "publishedAt", "updatedAt"],
    description: "The blog at /blog. Save a draft as often as you like; Publish puts it live at once.",
    preview: (doc) => (doc?.slug ? `/blog/${doc.slug}` : null),
  },
  versions: { drafts: true, maxPerDoc: 30 },
  access: {
    read: ({ req }) => (req.user ? true : { _status: { equals: "published" } }),
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  fields: [
    { name: "title", type: "text", required: true, minLength: 8, maxLength: 110, admin: { description: "Up to 110 characters, or search results cut it off." } },
    {
      name: "excerpt",
      label: "Summary",
      type: "textarea",
      required: true,
      minLength: 50,
      maxLength: 200,
      admin: { description: "Under the title and in search results. 50 to 200 characters." },
    },
    { name: "content", type: "richText", required: true },
    {
      name: "slug",
      type: "text",
      // Not required in the form: left empty, it is made from the title when the guide is saved (the hook below), and
      // the database's unique index keeps two guides from sharing an address.
      unique: true,
      index: true,
      admin: { position: "sidebar", description: "The address, /blog/… Leave it empty and it is made from the title. Change it before publishing, not after." },
      hooks: { beforeValidate: [({ value, data }) => slugify(String(value || data?.title || "")) || undefined] },
      validate: (v: unknown) => v === undefined || v === null || v === "" || (typeof v === "string" && SLUG.test(v)) || "Lower-case letters, numbers and hyphens only",
    },
    {
      name: "service",
      type: "select",
      options: SERVICES.map((s) => ({ label: s.name, value: s.id })),
      admin: { position: "sidebar", description: "The service the guide is about. Its call to action links there." },
    },
    { name: "cover", type: "upload", relationTo: "media", admin: { position: "sidebar", description: "Optional. Shown at the top of the guide and when it is shared." } },
    {
      name: "publishedAt",
      label: "First published",
      type: "date",
      admin: { position: "sidebar", date: { pickerAppearance: "dayAndTime" }, description: "Set the first time it is published." },
    },
  ],
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        if (data._status === "published" && !data.publishedAt) data.publishedAt = originalDoc?.publishedAt ?? new Date().toISOString();
        return data;
      },
    ],
    afterChange: [afterChange],
    afterDelete: [afterDelete],
  },
};
