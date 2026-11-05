import type { CollectionConfig } from "payload";
import { fixtureSession } from "../auth.ts";

/** Mirrors the site's admin accounts (npm run admin:create). Nobody is added or removed here. */
export const Admins: CollectionConfig = {
  slug: "admins",
  labels: { singular: "Admin", plural: "Admins" },
  admin: {
    useAsTitle: "email",
    group: "Settings",
    description: "Fixture's admin accounts. They are made on the server with npm run admin:create and sign in on the site; this list fills itself.",
  },
  auth: { disableLocalStrategy: true, strategies: [fixtureSession] },
  access: {
    read: ({ req }) => Boolean(req.user),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: "email", type: "email", required: true, unique: true, admin: { readOnly: true } },
    { name: "name", type: "text", admin: { readOnly: true } },
    { name: "fixtureUserId", type: "text", required: true, unique: true, index: true, admin: { readOnly: true, hidden: true } },
  ],
};
