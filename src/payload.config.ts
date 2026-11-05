import path from "node:path";
import { fileURLToPath } from "node:url";
import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { buildConfig } from "payload";
import sharp from "sharp";
import { Admins } from "./cms/collections/admins.ts";
import { Media } from "./cms/collections/media.ts";
import { Posts } from "./cms/collections/posts.ts";
import { SiteSettings } from "./cms/globals/site-settings.ts";
import { importLegacyPosts } from "./cms/import-legacy.ts";
import { migrations } from "./cms/migrations/index.ts";
import { cmsDataDir, payloadSecret } from "./cms/paths.ts";

const dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * The admin at /admin. Payload holds the content (guides, pictures, site settings) in its own SQLite file beside the
 * app's database, and the admin views read the app's own tables for the numbers. The operations pages (vetting, matching,
 * visits, emails) stay where they were, under /admin/board and its neighbours, linked from the admin's sidebar.
 */
export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_APP_URL ?? "",
  secret: payloadSecret(),
  telemetry: false,
  admin: {
    user: Admins.slug,
    // Payload's own avatar, not Gravatar: opening the admin should not send a hash of the admin's email to a third party.
    avatar: "default",
    importMap: { baseDir: dirname },
    meta: { titleSuffix: " · Fixture admin", robots: "noindex, nofollow" },
    dateFormat: "d MMM yyyy, HH:mm",
    components: {
      graphics: { Logo: "@/cms/components/brand#AdminLogo", Icon: "@/cms/components/brand#AdminIcon" },
      afterNavLinks: ["@/cms/components/nav-links#OpsNavLinks"],
      views: {
        dashboard: { Component: "@/cms/views/dashboard#Dashboard" },
        audience: { Component: "@/cms/views/audience#AudienceView", path: "/audience", meta: { title: "Audience" } },
      },
    },
  },
  collections: [Posts, Media, Admins],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  db: sqliteAdapter({
    client: { url: `file:${path.join(cmsDataDir(), "cms.db")}` },
    // Migrations only, in development too (onInit below): a schema pushed in development and then migrated in production
    // makes Payload stop and ask which to trust. A change to a collection needs npx payload migrate:create.
    push: false,
    prodMigrations: migrations,
    migrationDir: path.resolve(dirname, "cms/migrations"),
  }),
  sharp,
  graphQL: { disable: true },
  typescript: { outputFile: path.resolve(dirname, "cms/payload-types.ts") },
  onInit: async (payload) => {
    // The generated migrations are typed for this adapter; migrate() takes Payload's general shape of the same thing.
    if (process.env.NODE_ENV !== "production") await payload.db.migrate({ migrations: migrations as unknown as Parameters<typeof payload.db.migrate>[0] extends { migrations?: infer M } ? M : never });
    await importLegacyPosts(payload);
  },
});
