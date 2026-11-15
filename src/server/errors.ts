import "server-only";
import { newId } from "@/lib/ids";
import { ERROR_KEEP_DAYS, errorFacts, recordErrorKind } from "@/lib/server-errors";
import { all, one, run } from "./db/connection";

export type ServerError = { id: string; source: string; route: string; message: string; digest: string; count: number; first_at: string; last_at: string };

/** Where an error was caught: answering a page, a route or an action (Next's own words), or in the ten-minute job. */
export type ErrorSource = "render" | "route" | "action" | "proxy" | "job";

/**
 * Keeps an error for /admin/health: the same kind again adds to its count, and one place cannot add new kinds without
 * end (recordErrorKind). Never throws, because recording an error must not become a second one, and it is called from
 * the places that are already failing.
 */
export function recordServerError(err: unknown, where: { source: ErrorSource | (string & {}); route: string }): void {
  try {
    const { message, digest } = errorFacts(err);
    recordErrorKind({ one: (sql, ...p) => one<{ n: number }>(sql, ...p), run }, { source: where.source, route: where.route.slice(0, 200), message, digest }, new Date(), newId);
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
