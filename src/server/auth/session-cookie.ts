// No "server-only": the admin (cms/auth.ts) reads the same cookie, and Payload's CLI loads that file.

/**
 * The session cookie's name. On the live site it carries the __Host- prefix: a browser then refuses to let any other
 * host set it, a sibling subdomain included, and only sends it back to this exact host over HTTPS. Development runs on
 * plain http, where a browser would refuse the prefix, so it keeps the bare name.
 */
export const SESSION_COOKIE = hostCookie("fixture_session", "/").name;

/**
 * A cookie of this site's own, by the same rule: on the live site __Host- prefixed, which needs Path=/; in development
 * the bare name, kept to `devPath`. The provider sign-in attempts use it, so nobody can plant their own attempt.
 */
export function hostCookie(name: string, devPath: string): { name: string; path: string } {
  return process.env.NODE_ENV === "production" ? { name: `__Host-${name}`, path: "/" } : { name, path: devPath };
}
