import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { isRetryable, MAX_ATTEMPTS, retryableWhere, SECRET_KINDS } from "./policy.ts";

const now = new Date("2026-10-28T12:00:00Z");
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();

test("an email that has not gone out is tried again until it has had five tries", () => {
  assert.equal(isRetryable({ status: "pending", attempts: 0, kind: "request-new", created_at: ago(5) }, now), true);
  assert.equal(isRetryable({ status: "failed", attempts: MAX_ATTEMPTS - 1, kind: "request-new", created_at: ago(5) }, now), true);
  assert.equal(isRetryable({ status: "failed", attempts: MAX_ATTEMPTS, kind: "request-new", created_at: ago(5) }, now), false);
  assert.equal(isRetryable({ status: "sent", attempts: 1, kind: "request-new", created_at: ago(5) }, now), false);
});

test("a link is not sent once it has stopped working; a booking notice is, for three days", () => {
  assert.equal(isRetryable({ status: "pending", attempts: 0, kind: "password-reset", created_at: ago(59) }, now), true);
  assert.equal(isRetryable({ status: "pending", attempts: 0, kind: "password-reset", created_at: ago(61) }, now), false);
  assert.equal(isRetryable({ status: "pending", attempts: 0, kind: "email-verify", created_at: ago(23 * 60) }, now), true);
  assert.equal(isRetryable({ status: "pending", attempts: 0, kind: "email-verify", created_at: ago(25 * 60) }, now), false);
  assert.equal(isRetryable({ status: "failed", attempts: 2, kind: "booking-confirmation", created_at: ago(2 * 24 * 60) }, now), true);
  assert.equal(isRetryable({ status: "failed", attempts: 2, kind: "booking-confirmation", created_at: ago(4 * 24 * 60) }, now), false);
});

/** An outbox in memory, with the columns the retry job reads and the WHERE it uses. */
function outbox() {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE email_outbox (id TEXT PRIMARY KEY, kind TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL, created_at TEXT NOT NULL)");
  const insert = db.prepare("INSERT INTO email_outbox (id, kind, status, attempts, created_at) VALUES (?, ?, ?, ?, ?)");
  const ids = (sql: string, at: Date): string[] => {
    const w = retryableWhere(at);
    return (db.prepare(sql.replace("WHERE", `WHERE ${w.sql}`)).all(...w.params) as Array<{ id: string }>).map((r) => r.id);
  };
  return {
    add: (id: string, kind: string, status: string, attempts: number, createdAt: string) => void insert.run(id, kind, status, attempts, createdAt),
    /** What src/server/mail/send.ts takes in one go: the oldest fifty. */
    batch: (at: Date) => ids("SELECT id FROM email_outbox WHERE ORDER BY created_at LIMIT 50", at),
    matching: (at: Date) => ids("SELECT id FROM email_outbox WHERE ORDER BY id", at),
  };
}

// From the security audit of 15 November 2026, run 2: link emails written while no mail key was set filled every
// batch, so nobody else's mail was tried again for up to three days.
test("fifty expired sign-in emails at the front of the outbox do not hold back a booking notice behind them", () => {
  const box = outbox();
  for (let i = 0; i < 50; i++) box.add(`verify-${i}`, "email-verify", "pending", 0, ago(25 * 60 + i));
  for (let i = 0; i < 50; i++) box.add(`reset-${i}`, "password-reset", "failed", 1, ago(2 * 60 + i));
  box.add("booking", "booking-confirmation", "pending", 0, ago(60));
  assert.deepEqual(box.batch(now), ["booking"]);
});

test("the retry job's SQL picks exactly the emails isRetryable would send", () => {
  const box = outbox();
  const expected: string[] = [];
  let n = 0;
  for (const kind of ["password-reset", "email-verify", "booking-confirmation", "request-new"]) {
    for (const status of ["pending", "failed", "sent"]) {
      for (const attempts of [0, MAX_ATTEMPTS - 1, MAX_ATTEMPTS]) {
        for (const minutes of [1, 59, 60, 61, 23 * 60, 24 * 60, 25 * 60, 3 * 24 * 60 - 1, 3 * 24 * 60, 4 * 24 * 60]) {
          const id = `r${String(n++).padStart(3, "0")}`;
          box.add(id, kind, status, attempts, ago(minutes));
          if (isRetryable({ kind, status, attempts, created_at: ago(minutes) }, now)) expected.push(id);
        }
      }
    }
  }
  assert.ok(expected.length > 0);
  assert.deepEqual(box.matching(now), expected);
});

test("the admin's outbox hides the emails that carry a sign-in link", () => {
  assert.ok(SECRET_KINDS.has("password-reset"));
  assert.ok(SECRET_KINDS.has("email-verify"));
  assert.ok(!SECRET_KINDS.has("booking-confirmation"));
});
