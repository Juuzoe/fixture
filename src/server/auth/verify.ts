import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { one, run, transaction } from "../db/connection";
import { nowIso } from "../../lib/ids";
import { LINK_TTL_MINUTES } from "../mail/policy";
import { markEmailVerified } from "./users";

export const VERIFY_TTL_MINUTES = LINK_TTL_MINUTES["email-verify"];
/** One link per account per this long, so the resend button cannot be used to flood an inbox. */
const RESEND_AFTER_MS = 60_000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Returns a fresh token, or null if one was issued to this account in the last minute. Older unused links stop working. */
export function issueVerifyToken(userId: string): string | null {
  const last = one<{ created_at: string }>("SELECT created_at FROM email_verifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 1", userId);
  if (last && Date.now() - new Date(last.created_at).getTime() < RESEND_AFTER_MS) return null;
  const token = randomBytes(32).toString("base64url");
  transaction(() => {
    run("DELETE FROM email_verifications WHERE user_id = ? AND used_at IS NULL", userId);
    run(
      "INSERT INTO email_verifications (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
      hashToken(token),
      userId,
      new Date(Date.now() + VERIFY_TTL_MINUTES * 60_000).toISOString(),
      nowIso(),
    );
  });
  return token;
}

/** Whether the link still works, without spending it: the page asks for a click before it confirms. */
export function isVerifyTokenValid(token: string): boolean {
  const row = one<{ expires_at: string; used_at: string | null }>("SELECT expires_at, used_at FROM email_verifications WHERE token_hash = ?", hashToken(token));
  return !!row && !row.used_at && new Date(row.expires_at).getTime() > Date.now();
}

/** The account a live link was sent for, or null if the link is unknown, used or expired. Spends nothing. */
export function verifyTokenOwner(token: string): string | null {
  const row = one<{ user_id: string; expires_at: string; used_at: string | null }>("SELECT user_id, expires_at, used_at FROM email_verifications WHERE token_hash = ?", hashToken(token));
  return row && !row.used_at && new Date(row.expires_at).getTime() > Date.now() ? row.user_id : null;
}

/** Spends the token and marks the address confirmed. False if the token is unknown, used, expired, or was sent for another account than `userId`. */
export function redeemVerifyToken(token: string, userId: string): boolean {
  return transaction(() => {
    const row = one<{ user_id: string; expires_at: string; used_at: string | null }>(
      "SELECT user_id, expires_at, used_at FROM email_verifications WHERE token_hash = ?",
      hashToken(token),
    );
    if (!row || row.used_at || row.user_id !== userId || new Date(row.expires_at).getTime() <= Date.now()) return false;
    run("UPDATE email_verifications SET used_at = ? WHERE token_hash = ?", nowIso(), hashToken(token));
    markEmailVerified(row.user_id);
    return true;
  });
}
