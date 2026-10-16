import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { cache } from "react";
import { one, run } from "../db/connection";
import { nowIso } from "../../lib/ids";
import { isProduction } from "../env";

export const SESSION_COOKIE = "fixture_session";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type Role = "household" | "cleaner" | "admin";
export type SessionUser = { id: string; email: string; role: Role; name: string; phone: string };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Only callable from a Server Function or Route Handler, because it sets a cookie. */
export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + TTL_MS);
  run("INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)", hashToken(token), userId, expires.toISOString(), nowIso());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE id = ?", hashToken(token));
  jar.delete(SESSION_COOKIE);
}

/** Resolved once per request. Reading the cookie is what makes everything after it request-time. */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  // connection() keeps everything after it out of every prerender, including the per-session prefetch render,
  // which is what lets the expiry check and the pages' relative times use the real clock.
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = one<{ id: string; email: string; role: Role; name: string; phone: string; expires_at: string }>(
    `SELECT u.id, u.email, u.role, u.name, u.phone, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ?`,
    hashToken(token),
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    run("DELETE FROM sessions WHERE id = ?", hashToken(token));
    return null;
  }
  // Sliding expiry: extend in the database when under half the window remains. The cookie keeps
  // its own date; it is refreshed on the next sign-in, which is fine for a 30-day window.
  if (new Date(row.expires_at).getTime() - Date.now() < TTL_MS / 2) {
    run("UPDATE sessions SET expires_at = ? WHERE id = ?", new Date(Date.now() + TTL_MS).toISOString(), hashToken(token));
  }
  return { id: row.id, email: row.email, role: row.role, name: row.name, phone: row.phone };
});

/** Signed-out users go to sign-in and come back to `next`. Role checks are the caller's job, so a wrong role can render a real forbidden screen. */
export async function requireUser(next: string): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

export class ForbiddenError extends Error {
  constructor(public readonly requiredRole: Role) {
    super(`This needs the ${requiredRole} role`);
  }
}

/** For Server Functions: the caller must be signed in with one of the roles, or the action refuses. */
export const getSession = currentUser;

export async function requireAuth(...roles: Role[]): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) throw new Error("Signed out");
  if (!roles.includes(user.role)) throw new ForbiddenError(roles[0]);
  return user;
}
