/** The browser's answer to the cookie question: "yes" to analytics, "no" to essential only. Unset: not asked yet. */
export const CONSENT_COOKIE = "fixture_consent";
/** A random id for one browser, set only after a "yes". It is what ties a visit's pages and searches together. */
export const VISITOR_COOKIE = "fixture_vid";
/** Both last a year; the question is asked again after that. */
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 365;
export const VISITOR_ID = /^[a-z0-9]{16,32}$/;
