import "server-only";
import { run } from "./db/connection";
import { newId, nowIso } from "../lib/ids";
import { env } from "./env";

export type Mail = { to: string; subject: string; text: string };

/**
 * Sends one email and records it in the outbox. With RESEND_API_KEY and MAIL_FROM set it goes out through Resend;
 * without them it is only recorded (and printed in development), so the flows work before a provider is chosen.
 * Never throws: a failed email must not undo the booking or the reset that caused it.
 */
export async function sendMail(mail: Mail): Promise<void> {
  let status: "sent" | "logged" | "failed" = "logged";
  let error = "";
  if (env.RESEND_API_KEY && env.MAIL_FROM) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: env.MAIL_FROM, to: [mail.to], subject: mail.subject, text: mail.text }),
      });
      if (res.ok) status = "sent";
      else {
        status = "failed";
        error = `Provider answered ${res.status}`;
      }
    } catch (e) {
      status = "failed";
      error = (e as Error).message;
    }
  } else if (env.NODE_ENV === "development") {
    console.log(`[mail] to ${mail.to}: ${mail.subject}\n${mail.text}`);
  }
  try {
    run("INSERT INTO outbox (id, to_email, subject, body, status, error, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", newId(), mail.to, mail.subject, mail.text, status, error, nowIso());
  } catch (e) {
    console.error("[mail] could not record outbox row", e);
  }
}
