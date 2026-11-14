// What search engines are told about the site. robots.txt (src/app/robots.ts) reads its rules from here; the
// X-Robots-Tag header (next.config.ts) keeps its own copy of the closed list, which indexing.test.ts holds to this one,
// because that file cannot import from src on every Node version. Pure, so node:test can import it.

/** Behind a sign-in, or not pages at all: a crawler is asked not to fetch them. */
export const PRIVATE_PATHS = ["/admin", "/api", "/home", "/account", "/introductions"] as const;

/**
 * Open to any visitor, and so to a crawler, but never to be listed: Find a pro and the profiles name people, and the
 * rest are steps of signing in. These are left out of robots.txt on purpose. A page a crawler may not fetch can still
 * be listed by its address when another site links to it; a page it fetches and finds marked noindex is dropped.
 */
export const UNLISTED_PATHS = ["/find", "/pros", "/sign-out", "/reset-password", "/verify-email"] as const;

/** Every area that says noindex, in a header and on the page, whether or not the site is open. */
export const CLOSED_PATHS = [...PRIVATE_PATHS, ...UNLISTED_PATHS] as const;

export type RobotsRules = { userAgent: "*"; allow?: "/"; disallow: "/" | string[] };

/** robots.txt: everything closed, or the public pages open and the private areas not fetched. */
export function robotsRules(open: boolean): RobotsRules {
  return open ? { userAgent: "*", allow: "/", disallow: [...PRIVATE_PATHS] } : { userAgent: "*", disallow: "/" };
}
