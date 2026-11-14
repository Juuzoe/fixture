import "server-only";
import { newId, nowIso } from "@/lib/ids";
import { ERROR_KEEP_DAYS, errorFacts } from "@/lib/server-errors";
import { all, one, run } from "./db/connection";

export type ServerError = { id: string; source: string; route: string; message: string; digest: string; count: number; first_at: string; last_at: string };

/** Where an error was caught: answering a page, a route or an action (Next's own words), or in the ten-minute job. */
export type ErrorSource = "render" | "route" | "action" | "proxy" | "job";

/**
 * Keeps an error for /admin/health: the same one again adds to its count. Never throws, because recording an error must
 * not become a second one, and it is called from the places that are already failing.
 */
export function recordServerError(err: unknown, where: { source: ErrorSource | (string & {}); route: string }): void {
  try {
    const { message, digest } = errorFacts(err);
    const now = nowIso();
    run(
      `INSERT INTO server_errors (id, source, route, message, digest, first_at, last_at) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (source, route, message) DO UPDATE SET count = count + 1, last_at = excluded.last_at, digest = excluded.digest`,
      newId(),
      where.source,
      where.route.slice(0, 200),
      message,
      digest,
      now,
      now,
    );
  } catch (e) {
    console.error("[errors] an error could not be recorded:", e);
  }
}

/** The latest first. */
export function listServerErrors(limit = 100): ServerError[] {
  return all<ServerError>("SELECT * FROM server_errors ORDER BY last_at DESC LIMIT ?", limit);
}

/** How many kinds of error were seen in the last day: what the board and the admin's front page count. */
export function countServerErrorsToday(now: Date = new Date()): number {
  return Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM server_errors WHERE last_at >= ?", new Date(now.getTime() - 86_400_000).toISOString())?.n ?? 0);
}

/** Errors not seen for a month are dropped (src/server/retention.ts). */
export function pruneServerErrors(now: Date = new Date()): number {
  return Number(run("DELETE FROM server_errors WHERE last_at < ?", new Date(now.getTime() - ERROR_KEEP_DAYS * 86_400_000).toISOString()).changes);
}
