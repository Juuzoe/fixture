// No "server-only": the admin (cms/auth.ts) reads the site's session through this, and Payload's CLI loads that file.
import { createHash } from "node:crypto";
import { one } from "../db/connection.ts";

export type SessionAdmin = { id: string; email: string; name: string };

/** The admin a session cookie belongs to, or null: no session, an expired one, or someone who is not the admin. */
export function adminForSessionToken(token: string): SessionAdmin | null {
  const row = one<{ id: string; email: string; name: string; role: string }>(
    // The clock is SQLite's, so rendering the admin reads no time of its own (Cache Components treat that as unstable).
    `SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ? AND s.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
    createHash("sha256").update(token).digest("hex"),
  );
  if (!row || row.role !== "admin") return null;
  return { id: row.id, email: row.email, name: row.name };
}
