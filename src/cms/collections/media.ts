import path from "node:path";
import type { CollectionConfig } from "payload";
import { cmsDataDir } from "../paths.ts";

/** Pictures for guides and the site. Stored beside the database; Payload makes the smaller sizes on upload. */
export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Picture", plural: "Pictures" },
  admin: { group: "Content", description: "Pictures for guides and site pages. Alt text is required: it is what a screen reader says." },
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  upload: {
    staticDir: path.join(cmsDataDir(), "media"),
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    imageSizes: [
      { name: "thumb", width: 400, height: 300, position: "centre" },
      { name: "card", width: 800, height: 450, position: "centre" },
      { name: "wide", width: 1600 },
    ],
    formatOptions: { format: "webp", options: { quality: 82 } },
    adminThumbnail: "thumb",
  },
  fields: [{ name: "alt", label: "Alt text", type: "text", required: true, admin: { description: "What the picture shows, in a sentence, for people who cannot see it." } }],
};
