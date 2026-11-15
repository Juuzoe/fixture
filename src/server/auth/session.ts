import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { one, run } from "../db/connection";
import { nowIso } from "../../lib/ids";
import { isProduction } from "../env";
import { SESSION_COOKIE } from "./session-cookie";

export { SESSION_COOKIE };
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type Role = "household" | "cleaner" | "admin";
export type SessionUser = { id: string; email: string; role: Role; name: string; phone: string; emailVerified: boolean };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function sessionCookieOptions(expires: Date) {
  return { httpOnly: true, secure: isProduction, sameSite: "lax", path: "/", expires } as const;
}

/** Only callable from a Server Function or Route Handler, because it sets a cookie. */
export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + TTL_MS);
  run("INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)", hashToken(token), userId, expires.toISOString(), nowIso());
  (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions(expires));
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE id = ?", hashToken(token));
  jar.delete(SESSION_COOKIE);
}

/**
 * Signs this browser in. Whatever session it carried is ended, not kept: if someone else planted it, signing in must
 * leave the person in their own account. Every sign-in goes through here, by password or by a provider.
 */
export async function replaceSession(userId: string): Promise<void> {
  await destroySession();
  await createSession(userId);
}

/** Resolved once per request. Reading the cookie is what makes everything after it request-time. */
export const currentUser = cache(async (): Promise<SessionUser | null> => {
  // connection() keeps everything after it out of every prerender, including the per-session prefetch render,
  // which is what lets the expiry check and the pages' relative times use the real clock.
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = one<{ id: string; email: string; role: Role; name: string; phone: string; email_verified_at: string | null; expires_at: string }>(
    `SELECT u.id, u.email, u.role, u.name, u.phone, u.email_verified_at, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = ?`,
    hashToken(token),
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    run("DELETE FROM sessions WHERE id = ?", hashToken(token));
    return null;
  }
  // Sliding expiry: extend in the database when under half the window remains, and move the cookie with it.
  if (new Date(row.expires_at).getTime() - Date.now() < TTL_MS / 2) {
    const expires = new Date(Date.now() + TTL_MS);
    run("UPDATE sessions SET expires_at = ? WHERE id = ?", expires.toISOString(), hashToken(token));
    try {
      (await cookies()).set(SESSION_COOKIE, token, sessionCookieOptions(expires));
    } catch {
      // Cookies are read-only while rendering; only Server Functions and Route Handlers can set them.
      // The row is already extended, so the next call from one of those refreshes the cookie.
    }
  }
  return { id: row.id, email: row.email, role: row.role, name: row.name, phone: row.phone, emailVerified: Boolean(row.email_verified_at) };
});

/** Signed-out users go to sign-in and come back to `next`. Role checks are the caller's job, so a wrong role can render a real forbidden screen. */
export async function requireUser(next: string): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

/**
 * For every page under /admin, called before its first query. A layout cannot guard its pages: Next renders the page
 * segment into the response whatever the layout returns, and on a client navigation does not run the layout at all.
 * So the layout's role check only chooses what is shown; this is what keeps the admin's data out of the response.
 */
export async function requireAdmin(next: string): Promise<SessionUser> {
  const user = await requireUser(next);
  if (user.role !== "admin") notFound();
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
