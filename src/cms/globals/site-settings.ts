import { revalidateTag } from "next/cache";
import type { GlobalConfig } from "payload";
import { safeNext } from "../../features/auth/schema";

/** Settings for the public site that change without a release. */
export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  label: "Site settings",
  admin: { group: "Settings", description: "Changes show on the site at once." },
  access: { read: () => true, update: ({ req }) => Boolean(req.user) },
  fields: [
    {
      type: "group",
      name: "announcement",
      label: "Announcement bar",
      admin: { description: "One line across the top of every public page: a new district, a holiday closure, a pro drive." },
      fields: [
        { name: "show", type: "checkbox", defaultValue: false },
        { name: "text", type: "text", maxLength: 140, admin: { condition: (_, s) => Boolean(s?.show) } },
        {
          name: "link",
          type: "text",
          admin: { condition: (_, s) => Boolean(s?.show), description: "Optional. A path on the site, like /for-pros, or a full https:// address." },
          // A path on this site or an https address, nothing else: the bar is on every public page.
          validate: (value: string | null | undefined) =>
            !value || (value.startsWith("/") ? safeNext(value, "") !== "" : /^https:\/\/[^\s\\]+$/i.test(value)) || "Use a path such as /for-pros, or an address starting https://",
        },
        { name: "linkLabel", label: "Link text", type: "text", maxLength: 40, admin: { condition: (_, s) => Boolean(s?.show) } },
      ],
    },
  ],
  hooks: {
    afterChange: [
      () => {
        try {
          revalidateTag("site-settings", { expire: 0 });
        } catch {
          // Not in a request: nothing cached yet.
        }
      },
    ],
  },
};
