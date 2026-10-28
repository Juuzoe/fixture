import "server-only";
import { all } from "../db/connection";

export type OutboxEntry = {
  id: string;
  to_email: string;
  subject: string;
  body: string;
  kind: string;
  status: "pending" | "sent" | "failed";
  error: string;
  attempts: number;
  created_at: string;
  sent_at: string | null;
};

/** Newest first: what the admin reads to see whether email is working, and what a person was told. */
export function listOutbox(limit = 100): OutboxEntry[] {
  return all<OutboxEntry>(
    "SELECT id, to_email, subject, body, kind, status, error, attempts, created_at, sent_at FROM email_outbox ORDER BY created_at DESC LIMIT ?",
    limit,
  ).map((r) => ({ ...r }));
}

/** Emails from the last week that have not gone out, by status. */
export function countUnsent(): { pending: number; failed: number } {
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const rows = all<{ status: string; n: number }>("SELECT status, COUNT(*) AS n FROM email_outbox WHERE status <> 'sent' AND created_at > ? GROUP BY status", since);
  return { pending: rows.find((r) => r.status === "pending")?.n ?? 0, failed: rows.find((r) => r.status === "failed")?.n ?? 0 };
}
