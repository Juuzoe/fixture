import type { AuthStrategy } from "payload";
import { adminForSessionToken } from "../server/auth/session-token.ts";

const SESSION_COOKIE = "fixture_session";

function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

/**
 * The admin signs in on the site (/sign-in) like everyone else; Payload trusts that session instead of keeping its own
 * passwords. The first visit makes the admin's Payload record, and later visits keep its name and email in step.
 */
export const fixtureSession: AuthStrategy = {
  name: "fixture-session",
  authenticate: async ({ headers, payload }) => {
    const token = readCookie(headers.get("cookie"), SESSION_COOKIE);
    const admin = token ? adminForSessionToken(token) : null;
    if (!admin) return { user: null };
    const found = await payload.find({ collection: "admins", where: { fixtureUserId: { equals: admin.id } }, limit: 1, depth: 0, overrideAccess: true });
    let doc = found.docs[0];
    if (!doc) {
      doc = await payload.create({ collection: "admins", data: { email: admin.email, name: admin.name, fixtureUserId: admin.id }, overrideAccess: true });
    } else if (doc.email !== admin.email || doc.name !== admin.name) {
      doc = await payload.update({ collection: "admins", id: doc.id, data: { email: admin.email, name: admin.name }, overrideAccess: true });
    }
    return { user: { ...doc, collection: "admins" } };
  },
};
