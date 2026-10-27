import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { one, run, transaction } from "../db/connection";
import { nowIso } from "../../lib/ids";

const TTL_MS = 60 * 60 * 1000;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Issues a one-hour token and voids any earlier unused ones. Returns the raw token, which exists only in the email. */
export function issueResetToken(userId: string): string {
  const token = randomBytes(32).toString("base64url");
  transaction(() => {
    run("DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL", userId);
    run(
      "INSERT INTO password_resets (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
      hashToken(token),
      userId,
      new Date(Date.now() + TTL_MS).toISOString(),
      nowIso(),
    );
  });
  return token;
}

/** The user a still-valid token belongs to, or null if it is unknown, used or expired. */
export function userForResetToken(token: string): string | null {
  const row = one<{ user_id: string; expires_at: string; used_at: string | null }>(
    "SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?",
    hashToken(token),
  );
  if (!row || row.used_at || new Date(row.expires_at).getTime() < Date.now()) return null;
  return row.user_id;
}

/** Sets the new password, burns the token and signs the user out everywhere, in one transaction. */
export function completeReset(token: string, userId: string, passwordHash: string): boolean {
  return transaction(() => {
    const used = run("UPDATE password_resets SET used_at = ? WHERE token_hash = ? AND used_at IS NULL", nowIso(), hashToken(token));
    if (Number(used.changes) !== 1) return false;
    run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", passwordHash, nowIso(), userId);
    run("DELETE FROM sessions WHERE user_id = ?", userId);
    return true;
  });
}
