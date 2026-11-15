// Which emails Fixture sends, and when one that did not go out is still worth sending.
// Pure, no "server-only", so node:test can import it.

/** Every kind of email, with the name the admin's outbox shows. */
export const MAIL_KINDS = {
  "booking-confirmation": "Booking confirmed",
  "password-reset": "Password reset",
  "email-verify": "Confirm email",
  "request-new": "New request",
  "request-declined": "Request declined",
  "request-withdrawn": "Request withdrawn",
  "introduction-ended": "Arrangement ended",
  "visit-cancelled": "Visit cancelled",
  "visit-skipped": "Visit skipped",
  "move-asked": "Move asked",
  "move-answered": "Move answered",
  "move-withdrawn": "Move withdrawn",
  "no-show-reported": "No-show reported",
  "hold-problem": "Card problem",
  "payouts-needed": "Payouts needed",
  "cover-found": "Cover found",
  "cover-visit": "Cover visit",
  "account-deletion": "Deletion request",
  "review-ask": "Review request",
} as const;

export type MailKind = keyof typeof MAIL_KINDS;

/** Five tries over the ten-minute job is most of an hour of provider trouble. */
export const MAX_ATTEMPTS = 5;

/** How long the links in these emails work. Sent later than that, the email only confuses. */
export const LINK_TTL_MINUTES = { "password-reset": 60, "email-verify": 24 * 60 } as const;

/** A booking notice is still useful a few days late; it is the household's record of what they agreed. */
const DEFAULT_MAX_AGE_MINUTES = 3 * 24 * 60;

/** Kinds whose body carries a link that signs someone in or changes their password. The admin's outbox hides them. */
export const SECRET_KINDS: ReadonlySet<string> = new Set(Object.keys(LINK_TTL_MINUTES));

export function maxAgeMinutes(kind: string): number {
  return (LINK_TTL_MINUTES as Record<string, number>)[kind] ?? DEFAULT_MAX_AGE_MINUTES;
}

/** The oldest any email can be and still be retried: how far back the job needs to look. */
export const OLDEST_RETRY_MINUTES = Math.max(DEFAULT_MAX_AGE_MINUTES, ...Object.values(LINK_TTL_MINUTES));

export type RetryFacts = { status: string; attempts: number; kind: string; created_at: string };

export function isRetryable(row: RetryFacts, now: Date): boolean {
  if (row.status === "sent" || row.attempts >= MAX_ATTEMPTS) return false;
  return now.getTime() - new Date(row.created_at).getTime() < maxAgeMinutes(row.kind) * 60_000;
}

/**
 * isRetryable as a WHERE clause on email_outbox, with its parameters. The retry job cuts its batch to the oldest rows,
 * so each kind's age has to be applied before that cut, in SQL: applied after it, a link email too old to send (one
 * written while no key was set) stayed at the front of every batch, and fifty of them held back everyone else's mail
 * for up to three days. Kinds and limits are parameters; nothing typed by a person reaches the SQL.
 */
export function retryableWhere(now: Date): { sql: string; params: Array<string | number> } {
  const before = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();
  const links = Object.entries(LINK_TTL_MINUTES);
  return {
    sql: ["status IN ('pending', 'failed')", "attempts < ?", "created_at > ?", ...links.map(() => "NOT (kind = ? AND created_at <= ?)")].join(" AND "),
    params: [MAX_ATTEMPTS, before(OLDEST_RETRY_MINUTES), ...links.flatMap(([kind, minutes]) => [kind, before(minutes)])],
  };
}
