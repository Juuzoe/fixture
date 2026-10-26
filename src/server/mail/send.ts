import "server-only";
import { one, run } from "../db/connection";
import { newId, nowIso } from "../../lib/ids";
import { env, isProduction } from "../env";
import type { Email } from "./templates";

/**
 * Writes the email to the outbox, then tries to send it. Never throws: a mail failure must not undo a booking
 * or a password reset request. Returns whether it was sent. With no RESEND_API_KEY the row stays pending
 * (and outside production the text is printed), so nothing is lost before a provider is chosen.
 * `ref` makes a send idempotent per kind: the same booking is confirmed once.
 */
export async function sendEmail(to: string, email: Email, kind: string, ref = ""): Promise<boolean> {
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
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: env.MAIL_FROM, to, subject: email.subject, text: email.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Provider answered ${res.status}`);
    run("UPDATE email_outbox SET status = 'sent', sent_at = ? WHERE id = ?", nowIso(), id);
    return true;
  } catch (e) {
    run("UPDATE email_outbox SET status = 'failed', error = ? WHERE id = ?", String((e as Error).message).slice(0, 300), id);
    return false;
  }
}
