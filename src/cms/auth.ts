import type { AuthStrategy } from "payload";
import { adminForSessionToken } from "../server/auth/session-token.ts";

import { SESSION_COOKIE } from "../server/auth/session-cookie.ts";

/**
 * True when the request comes from this host's own pages, or from no page at all (a navigation the person typed, or a
 * tool). A browser marks every request with Sec-Fetch-Site, so one it says came from another site, a sibling subdomain
 * included, is refused even when it carries no Origin; then a named Origin must be this host.
 */
function sameOrigin(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const origin = headers.get("origin");
  if (!origin) return true;
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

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
    // The cookie is sent with any request to this host, so one that says it comes from another site is refused: a page
    // elsewhere (a sibling subdomain included) must not be able to post to the admin's API as the admin.
    if (!sameOrigin(headers)) return { user: null };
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
