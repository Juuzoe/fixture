import "server-only";
import { all, one, run, transaction } from "../db/connection";
import { newId, nowIso } from "../../lib/ids";
import type { Slot } from "../../lib/slots";
import type { Role } from "./session";

export type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  role: Role;
  name: string;
  phone: string;
  email_verified_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Not a scrypt string, so verifyPassword never accepts it: the account signs in with Google, or sets a password by reset. */
export const NO_PASSWORD = "google";

export function findUserByEmail(email: string): UserRow | undefined {
  return one<UserRow>("SELECT * FROM users WHERE email = ?", email.trim().toLowerCase());
}

export function findUserById(id: string): UserRow | undefined {
  return one<UserRow>("SELECT * FROM users WHERE id = ?", id);
}

/** Sign-up's only writer. It cannot make an admin; that is scripts/admin-create.ts, on the server. */
export function createUser(input: {
  email: string;
  passwordHash: string;
  role: Exclude<Role, "admin">;
  name: string;
  phone: string;
  /** Household sign-up carries the postcode so the first /find already knows the district, and the windows when it searched first. */
  household?: { postcode: string; district: string; slots?: Slot[] };
  /** The answer to "How did you hear about Fixture?" (lib/heard-from.ts), or empty. */
  heardFrom?: string;
}): UserRow {
  const id = newId();
  const now = nowIso();
  transaction(() => {
    run(
      "INSERT INTO users (id, email, password_hash, role, name, phone, heard_from, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      input.email.trim().toLowerCase(),
      input.passwordHash,
      input.role,
      input.name.trim(),
      input.phone.trim(),
      input.heardFrom ?? "",
      now,
      now,
    );
    if (input.role === "household") {
      run(
        "INSERT INTO household_profiles (user_id, postcode, district, slots, updated_at) VALUES (?, ?, ?, ?, ?)",
        id,
        input.household?.postcode ?? "",
        input.household?.district ?? "",
        JSON.stringify(input.household?.slots ?? []),
        now,
      );
    }
    if (input.role === "cleaner") {
      run("INSERT INTO cleaner_profiles (user_id, updated_at) VALUES (?, ?)", id, now);
    }
  });
  return findUserById(id)!;
}

export function setPasswordHash(userId: string, passwordHash: string): void {
  run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", passwordHash, nowIso(), userId);
}

/** The owner has shown they read this inbox. The first confirmation's time is kept. */
export function markEmailVerified(userId: string): void {
  run("UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?", nowIso(), nowIso(), userId);
}

/**
 * Google has shown that the person signing in owns this address. If the account was never confirmed, whoever made it
 * may not be them, so its password stops working, its sessions end and any provider sign-in linked to it is unlinked:
 * only the owner of the address keeps a way in.
 */
export function claimByProvider(userId: string): void {
  transaction(() => {
    const row = one<{ email_verified_at: string | null }>("SELECT email_verified_at FROM users WHERE id = ?", userId);
    if (row && !row.email_verified_at) {
      run("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", NO_PASSWORD, nowIso(), userId);
      revokeAccess(userId);
    }
    markEmailVerified(userId);
  });
}

/** Every way into the account but its password ends: its sessions, and the provider sign-ins linked to it. */
export function revokeAccess(userId: string): void {
  run("DELETE FROM sessions WHERE user_id = ?", userId);
  run("DELETE FROM user_identities WHERE user_id = ?", userId);
}

export function countUsers(): number {
  return Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM users")?.n ?? 0);
}

export function listUsers(role: Role): UserRow[] {
  return all<UserRow>("SELECT * FROM users WHERE role = ? ORDER BY created_at DESC", role);
}
