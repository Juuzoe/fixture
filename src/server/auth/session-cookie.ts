// No "server-only": the admin (cms/auth.ts) reads the same cookie, and Payload's CLI loads that file.

/**
 * The session cookie's name. On the live site it carries the __Host- prefix: a browser then refuses to let any other
 * host set it, a sibling subdomain included, and only sends it back to this exact host over HTTPS. Development runs on
 * plain http, where a browser would refuse the prefix, so it keeps the bare name.
 */
export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-fixture_session" : "fixture_session";
