import "server-only";
import { one, run } from "../db/connection";
import { nowIso } from "../../lib/ids";
import { findUserById, type UserRow } from "./users";

export type Provider = "google" | "apple";

/** The account this provider's person signed in to before, if any. */
export function findUserByIdentity(provider: Provider, subject: string): UserRow | undefined {
  const row = one<{ user_id: string }>("SELECT user_id FROM user_identities WHERE provider = ? AND subject = ?", provider, subject);
  return row ? findUserById(row.user_id) : undefined;
}

/** Remembers that this provider's person is this account. A second call for the same person changes nothing. */
export function linkIdentity(provider: Provider, subject: string, userId: string): void {
  run("INSERT OR IGNORE INTO user_identities (provider, subject, user_id, created_at) VALUES (?, ?, ?, ?)", provider, subject, userId, nowIso());
}
