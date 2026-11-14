import "server-only";
import { pruneEvents } from "@/features/analytics/record";
import { run } from "./db/connection";
import { pruneServerErrors } from "./errors";
import { LINK_TTL_MINUTES } from "./mail/policy";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

const g = globalThis as unknown as { __fixtureRetentionAt?: number };

export type Retention = { events: number; waitlist: number; links: number; emails: number; errors: number };

/**
 * Keeps the promises in section 5 of the privacy notice, which nothing did before November 2026:
 * analytics rows go after 13 months, waitlist rows after 12, the copy of an email after 12, and the text of an email
 * that carried a sign-in or confirmation link as soon as that link has run out. A server error not seen for 30 days goes
 * too (src/server/errors.ts): it holds nothing about a person, and an old one only hides the new ones.
 */
export function applyRetention(now: Date = new Date()): Retention {
  const before = (ms: number) => new Date(now.getTime() - ms).toISOString();
  const changed = (sql: string, ...params: string[]) => Number(run(sql, ...params).changes);
  let links = 0;
  for (const [kind, minutes] of Object.entries(LINK_TTL_MINUTES)) {
    links += changed("UPDATE email_outbox SET body = '' WHERE kind = ? AND body <> '' AND created_at < ?", kind, before(minutes * 60_000));
  }
  return {
    events: pruneEvents(now),
    waitlist: changed("DELETE FROM waitlist WHERE created_at < ?", before(365 * DAY_MS)),
    links,
    emails: changed("DELETE FROM email_outbox WHERE created_at < ?", before(365 * DAY_MS)),
    errors: pruneServerErrors(now),
  };
}

/** For the ten-minute job: the same work, at most once an hour. */
export function applyRetentionHourly(now: Date = new Date()): Retention | null {
  if (g.__fixtureRetentionAt && now.getTime() - g.__fixtureRetentionAt < HOUR_MS) return null;
  g.__fixtureRetentionAt = now.getTime();
  return applyRetention(now);
}
