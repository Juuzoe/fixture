import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/features/auth/schema";
import { exchangeCode, GOOGLE_COOKIE, googleEnabled, type GoogleAttempt } from "@/server/auth/google";
import { createSession } from "@/server/auth/session";
import { createUser, findUserByEmail, markEmailVerified } from "@/server/auth/users";

/** Not a scrypt string, so verifyPassword never accepts it: an account made here signs in with Google or sets a password by reset. */
const NO_PASSWORD = "google";

function readAttempt(raw: string | undefined): GoogleAttempt | null {
  try {
    const a = JSON.parse(raw ?? "") as GoogleAttempt;
    return typeof a.state === "string" && typeof a.verifier === "string" && typeof a.nonce === "string" ? a : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const back = (to: string) => {
    const res = NextResponse.redirect(new URL(to, req.url));
    res.cookies.delete({ name: GOOGLE_COOKIE, path: "/api/auth/google" });
    return res;
  };
  if (!googleEnabled()) return back("/sign-in");

  const attempt = readAttempt(req.cookies.get(GOOGLE_COOKIE)?.value);
  const code = req.nextUrl.searchParams.get("code");
  if (req.nextUrl.searchParams.get("error") === "access_denied") return back("/sign-in?google=cancelled");
  if (!attempt || !code || req.nextUrl.searchParams.get("state") !== attempt.state) return back("/sign-in?google=failed");

  const profile = await exchangeCode(code, attempt).catch(() => null);
  if (!profile) return back("/sign-in?google=failed");

  let user = findUserByEmail(profile.email);
  if (user) {
    // Admins sign in with a password only: their access is not worth tying to a second provider's account.
    if (user.role === "admin") return back("/sign-in?google=admin");
    markEmailVerified(user.id);
  } else {
    if (attempt.role !== "household" && attempt.role !== "cleaner") return back("/sign-up?google=noaccount");
    user = createUser({ email: profile.email, passwordHash: NO_PASSWORD, role: attempt.role, name: profile.name, phone: "" });
    markEmailVerified(user.id);
    // A new account still needs its postcode or its profile, which the account page asks for.
    await createSession(user.id);
    const res = back(`/account?welcome=1${attempt.next ? `&next=${encodeURIComponent(attempt.next)}` : ""}`);
    return res;
  }
  await createSession(user.id);
  return back(safeNext(attempt.next, "/home"));
}
