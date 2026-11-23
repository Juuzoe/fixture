// Attempt counters live in a small SQLite file, so a restart or a deploy does not hand out fresh allowances. It sits
// next to the app database (RATE_LIMIT_DB_PATH overrides), and the table is created on first use. No "server-only" here:
// the tests import this module directly under Node.
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

/** One connection per process, kept on globalThis so dev-server reloads reuse it. */
const g = globalThis as unknown as { __fixtureRateDb?: DatabaseSync };
let sinceSweep = 0;

function store(): DatabaseSync {
  if (g.__fixtureRateDb) return g.__fixtureRateDb;
  const path = resolve(
    /* turbopackIgnore: true */ process.env.RATE_LIMIT_DB_PATH ?? join(dirname(process.env.DATABASE_PATH ?? "./data/app.db"), "rate-limits.db"),
  );
  mkdirSync(dirname(path), { recursive: true });
  const conn = new DatabaseSync(path);
  conn.exec("PRAGMA journal_mode = WAL");
  conn.exec("PRAGMA busy_timeout = 5000");
  conn.exec(
    "CREATE TABLE IF NOT EXISTS rate_hits (key TEXT NOT NULL, at INTEGER NOT NULL, until INTEGER NOT NULL);" +
      "CREATE INDEX IF NOT EXISTS rate_hits_key ON rate_hits (key, at);" +
      "CREATE INDEX IF NOT EXISTS rate_hits_until ON rate_hits (until)",
  );
  g.__fixtureRateDb = conn;
  return conn;
}

/**
 * Sliding window: records one attempt and returns false once `max` attempts fall inside `windowMs`.
 * `key` is "bucket:who". Refused attempts are not recorded, so a refused caller is let in again as soon as its
 * oldest allowed attempt leaves the window.
 */
export function hit(key: string, max: number, windowMs: number, now = Date.now()): boolean {
  const conn = store();
  conn.exec("BEGIN IMMEDIATE");
  try {
    // Rows past their own window count for nothing; sweep them out now and then so the table stays small.
    if (++sinceSweep >= 500) {
      sinceSweep = 0;
      conn.prepare("DELETE FROM rate_hits WHERE until <= ?").run(now);
    }
    const row = conn.prepare("SELECT COUNT(*) AS n FROM rate_hits WHERE key = ? AND at > ?").get(key, now - windowMs) as { n: number | bigint };
    const allowed = Number(row.n) < max;
    if (allowed) conn.prepare("INSERT INTO rate_hits (key, at, until) VALUES (?, ?, ?)").run(key, now, now + windowMs);
    conn.exec("COMMIT");
    return allowed;
  } catch (e) {
    conn.exec("ROLLBACK");
    throw e;
  }
}

/**
 * The visitor's address from an X-Forwarded-For value, given how many proxies of ours sit in front of the app.
 * Each trusted proxy appends the address it received the request from, so the client is the `hops`-th entry from the
 * end; anything further left was supplied by the client or an untrusted party and is ignored. With `hops` at 0, or a
 * header shorter than the chain (it did not pass through all of it), the header is not used and `socketAddress` is.
 */
export function pickClientIp(forwardedFor: string | null | undefined, hops: number, socketAddress: string): string {
  if (!forwardedFor || !Number.isInteger(hops) || hops < 1) return socketAddress;
  const entries = forwardedFor.split(",").map((e) => e.trim());
  if (entries.length < hops) return socketAddress;
  return entries[entries.length - hops] || socketAddress;
}

/** Forgets every count (tests). */
export function resetHits(): void {
  store().exec("DELETE FROM rate_hits");
}

/** Closes the store; the next `hit` reopens the file and the counts in it still apply. */
export function closeHits(): void {
  g.__fixtureRateDb?.close();
  g.__fixtureRateDb = undefined;
}
