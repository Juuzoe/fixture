import "server-only";
import { all, one, run } from "../db/connection";
import { newId, nowIso } from "../../lib/ids";
import { env, isProduction } from "../env";
import { isRetryable, MAX_ATTEMPTS, OLDEST_RETRY_MINUTES, SECRET_KINDS, type MailKind } from "./policy";
import type { Email } from "./templates";

type Outgoing = { id: string; to_email: string; subject: string; body: string };

/** The kinds whose text is dropped after sending, as SQL: constants from policy.ts, never anything a person typed. */
const SECRET_KIND_LIST = [...SECRET_KINDS].map((k) => `'${k}'`).join(", ");

/**
 * Writes the email to the outbox, then tries to send it. Never throws: a mail failure must not undo a booking
 * or a password reset request. Returns whether it was sent. With no RESEND_API_KEY the row stays pending
 * (and outside production the text is printed), so nothing is lost before a provider is chosen.
 * `ref` makes a send idempotent per kind: the same booking is confirmed once.
 */
export async function sendEmail(to: string, email: Email, kind: MailKind, ref = ""): Promise<boolean> {
  const id = newId();
  try {
    run(
      "INSERT INTO email_outbox (id, to_email, subject, body, kind, ref, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      id,
      to,
      email.subject,
      email.text,
      kind,
      ref,
      nowIso(),
    );
  } catch (e) {
    if (ref && one("SELECT 1 AS x FROM email_outbox WHERE kind = ? AND ref = ?", kind, ref)) return false;
    console.error("email outbox write failed", e);
    return false;
  }
  if (!env.RESEND_API_KEY) {
    if (!isProduction) console.log(`\n[mail not sent: no RESEND_API_KEY] to ${to}\nSubject: ${email.subject}\n\n${email.text}\n`);
    return false;
  }
  return deliver({ id, to_email: to, subject: email.subject, body: email.text });
}

/** One try at the provider. The outbox id is the idempotency key, so a retry after a lost answer never sends twice. */
async function deliver(row: Outgoing): Promise<boolean> {
  try {
    run("UPDATE email_outbox SET attempts = attempts + 1 WHERE id = ?", row.id);
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": row.id },
      body: JSON.stringify({ from: env.MAIL_FROM, to: row.to_email, subject: row.subject, text: row.body }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Provider answered ${res.status}`);
    run("UPDATE email_outbox SET status = 'sent', sent_at = ?, error = '' WHERE id = ?", nowIso(), row.id);
    // A sign-in or confirmation link is as good as a password while it lasts. Once the email has gone, its text is
    // dropped, so the link is not sitting in the database or in a backup of it. (Unsent ones: src/server/retention.ts.)
    run(`UPDATE email_outbox SET body = '' WHERE id = ? AND kind IN (${SECRET_KIND_LIST})`, row.id);
    return true;
  } catch (e) {
    try {
      run("UPDATE email_outbox SET status = 'failed', error = ? WHERE id = ?", String((e as Error).message).slice(0, 300), row.id);
    } catch {
      // The database is the problem too; the row stays as it was and the next round looks at it again.
    }
    return false;
  }
}

/**
 * Tries again each email that has not gone out and is still worth sending: emails written while no key was set,
 * and ones the provider refused. Run every ten minutes by src/server/jobs.ts, and from the admin's outbox.
 */
export async function flushOutbox(now: Date = new Date()): Promise<{ sent: number; failed: number }> {
  if (!env.RESEND_API_KEY) return { sent: 0, failed: 0 };
  const since = new Date(now.getTime() - OLDEST_RETRY_MINUTES * 60_000).toISOString();
  const rows = all<Outgoing & { status: string; attempts: number; kind: string; created_at: string }>(
    `SELECT id, to_email, subject, body, status, attempts, kind, created_at FROM email_outbox
      WHERE status IN ('pending', 'failed') AND attempts < ? AND created_at > ? ORDER BY created_at LIMIT 50`,
    MAX_ATTEMPTS,
    since,
  );
  let sent = 0;
  let failed = 0;
  for (const r of rows) {
    if (!isRetryable(r, now)) continue;
    if (await deliver(r)) sent++;
    else failed++;
  }
  return { sent, failed };
}
