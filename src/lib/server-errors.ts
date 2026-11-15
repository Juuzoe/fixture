// What is kept of an error the server caught, for /admin/health. Pure, so node:test can import it.

/** How long an error stays listed after it was last seen. */
export const ERROR_KEEP_DAYS = 30;

const MAX_TEXT = 300;

/**
 * An error's text as it is stored: one line, cut to a length, with anything shaped like an email address or a phone or
 * card number taken out. An error message is written by code, but it can quote what a person typed.
 */
export function scrubErrorText(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/[^\s@<>"'()]+@[^\s@<>"'()]+\.[a-z]{2,}/gi, "[email]")
    .replace(/\+?(?:\d ?){9,}/g, "[number] ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TEXT);
}

/**
 * Next names a route by its file: /(site)/(app)/introductions/[id]/page. The folders in brackets and the file's own
 * name are how the code is laid out, not part of any address, so the list shows /introductions/[id].
 */
export function routePattern(routePath: string): string {
  return routePath.replace(/\/\([^/)]+\)/g, "").replace(/\/(page|route)$/, "") || "/";
}

/**
 * An error's text with whatever it quotes taken out, and long ids with it. Messages quote what a request sent (a body
 * that is not JSON, a server action id that does not exist), so the same kind of error from different requests would
 * otherwise be a new row each time, and anyone could fill the list. The server log keeps the full text.
 */
export function errorKind(text: string): string {
  return text
    .replace(/"(?:[^"\\]|\\.)*"/g, '"…"')
    .replace(/'[^'\n]*'/g, "'…'")
    .replace(/`[^`]*`/g, "`…`")
    .replace(/(?<![A-Za-z0-9_-])(?=[A-Za-z_-]*\d)[A-Za-z0-9_-]{16,}(?![A-Za-z0-9_-])/g, "…");
}

export type ErrorFacts = { message: string; digest: string };

/** The message and Next's reference for it (the "ref" an error page shows), from whatever was thrown. */
export function errorFacts(err: unknown): ErrorFacts {
  const named = err instanceof Error && err.name && err.name !== "Error" ? `${err.name}: ` : "";
  const text = err instanceof Error ? `${named}${err.message}` : typeof err === "string" ? err : "";
  const digest = typeof err === "object" && err !== null && "digest" in err ? String((err as { digest: unknown }).digest ?? "") : "";
  return { message: scrubErrorText(errorKind(text)) || "An error with no message", digest: digest.slice(0, 64) };
}

/** How many new kinds of error one place (source and route) may add in a day; the rest are counted in one row. */
export const NEW_KINDS_PER_PLACE_PER_DAY = 10;

/** The row that counts what one place threw past its day's allowance of new kinds. */
export const MORE_KINDS_MESSAGE = "More new kinds of error here today than the list keeps; the server log has each one";

/** The two statements recordErrorKind needs, so it can run on the app's database or on a test's. */
export type ErrorStore = {
  one(sql: string, ...params: string[]): { n: number } | undefined;
  run(sql: string, ...params: string[]): { changes: number | bigint };
};

/**
 * Keeps one kind of error: the same kind again counts on its row. A place that already added its allowance of new kinds
 * in the last day counts any further one on a single row, so neither the table nor /admin/health's latest-100 list can be
 * filled from outside, while real errors elsewhere still get their own rows.
 */
export function recordErrorKind(
  store: ErrorStore,
  e: { source: string; route: string; message: string; digest: string },
  now: Date,
  newId: () => string,
): void {
  const at = now.toISOString();
  const counted = store.run(
    "UPDATE server_errors SET count = count + 1, last_at = ?, digest = ? WHERE source = ? AND route = ? AND message = ?",
    at,
    e.digest,
    e.source,
    e.route,
    e.message,
  );
  if (Number(counted.changes) > 0) return;
  const since = new Date(now.getTime() - 86_400_000).toISOString();
  const today = Number(
    store.one("SELECT COUNT(*) AS n FROM server_errors WHERE source = ? AND route = ? AND first_at >= ? AND message <> ?", e.source, e.route, since, MORE_KINDS_MESSAGE)?.n ?? 0,
  );
  const message = today >= NEW_KINDS_PER_PLACE_PER_DAY ? MORE_KINDS_MESSAGE : e.message;
  store.run(
    `INSERT INTO server_errors (id, source, route, message, digest, first_at, last_at) VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (source, route, message) DO UPDATE SET count = count + 1, last_at = excluded.last_at, digest = excluded.digest`,
    newId(),
    e.source,
    e.route,
    message,
    e.digest,
    at,
    at,
  );
}
