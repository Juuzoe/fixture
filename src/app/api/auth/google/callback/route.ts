import { NextResponse, type NextRequest } from "next/server";
import { attributeNewAccount } from "@/features/analytics/record";
import { safeNext, welcomePath } from "@/features/auth/schema";
import { exchangeCode, GOOGLE_COOKIE, googleEnabled, type GoogleAttempt } from "@/server/auth/google";
import { parseSlotsParam } from "@/lib/slots";
import { createSession } from "@/server/auth/session";
import { claimByProvider, createUser, findUserByEmail, markEmailVerified, NO_PASSWORD } from "@/server/auth/users";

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
    // Someone could have signed up with this address before its owner did; signing in here takes the account back.
    claimByProvider(user.id);
  } else {
    if (attempt.role !== "household" && attempt.role !== "cleaner") return back("/sign-up?google=noaccount");
    // The windows searched before signing up become the household's, as with the form. The postcode is still asked for.
    const slots = parseSlotsParam(attempt.slots).slice(0, 6);
    user = createUser({
      email: profile.email,
      passwordHash: NO_PASSWORD,
      role: attempt.role,
      name: profile.name,
      phone: "",
      household: attempt.role === "household" && slots.length ? { postcode: "", district: "", slots } : undefined,
    });
    markEmailVerified(user.id);
    await attributeNewAccount(user.id);
    // A new account still needs its postcode, which the list asks for first, or its profile.
    await createSession(user.id);
    return back(welcomePath(attempt.role, attempt.next || undefined));
  }
  await createSession(user.id);
  return back(safeNext(attempt.next, "/home"));
}
