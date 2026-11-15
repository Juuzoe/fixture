import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { one, run, transaction } from "../db/connection";
import { nowIso } from "../../lib/ids";
import { LINK_TTL_MINUTES } from "../mail/policy";
import { markEmailVerified, setPasswordHash } from "./users";

export const RESET_TTL_MINUTES = LINK_TTL_MINUTES["password-reset"];
/** One link per account per this long, so the form cannot be used to flood an inbox. */
const RESEND_AFTER_MS = 60_000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Returns a fresh token, or null if one was issued to this account in the last minute. Older unused links stop working. */
export function issueResetToken(userId: string): string | null {
  const last = one<{ created_at: string }>("SELECT created_at FROM password_resets WHERE user_id = ? ORDER BY created_at DESC LIMIT 1", userId);
  if (last && Date.now() - new Date(last.created_at).getTime() < RESEND_AFTER_MS) return null;
  const token = randomBytes(32).toString("base64url");
  transaction(() => {
    run("DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL", userId);
    run(
      "INSERT INTO password_resets (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
      hashToken(token),
      userId,
      new Date(Date.now() + RESET_TTL_MINUTES * 60_000).toISOString(),
      nowIso(),
    );
  });
  return token;
}

export function isResetTokenValid(token: string): boolean {
  const row = one<{ expires_at: string; used_at: string | null }>("SELECT expires_at, used_at FROM password_resets WHERE token_hash = ?", hashToken(token));
  return !!row && !row.used_at && new Date(row.expires_at).getTime() > Date.now();
}

/** Spends the token, sets the new password and signs the account out everywhere. False if the token is unknown, used or expired. */
export function redeemResetToken(token: string, passwordHash: string): boolean {
  return transaction(() => {
    const row = one<{ user_id: string; expires_at: string; used_at: string | null }>(
      "SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?",
      hashToken(token),
    );
    if (!row || row.used_at || new Date(row.expires_at).getTime() <= Date.now()) return false;
    run("UPDATE password_resets SET used_at = ? WHERE token_hash = ?", nowIso(), hashToken(token));
    setPasswordHash(row.user_id, passwordHash);
    // The link reached them, so the address is theirs. Every other way in ends: sessions, and provider sign-ins linked
    // before, which may be someone who held the address earlier. The owner's own Google or Apple sign-in links again
    // the next time they use it, when the provider vouches for the mailbox.
    markEmailVerified(row.user_id);
    run("DELETE FROM sessions WHERE user_id = ?", row.user_id);
    run("DELETE FROM user_identities WHERE user_id = ?", row.user_id);
    return true;
  });
}
