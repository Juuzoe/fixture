import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/features/auth/schema";
import { APPLE_COOKIE, APPLE_COOKIE_PATH, APPLE_STATE_TTL_SECONDS, appleAuthorizeUrl, appleEnabled, newAppleAttempt } from "@/server/auth/apple";
import { parseSlotsParam, slotKey } from "@/lib/slots";
import { allow, clientKey } from "@/server/rate-limit";

/** Sends the browser to Apple's sign-in page. `role` is only read when the address has no account yet. */
export async function GET(req: NextRequest) {
  if (!appleEnabled()) return NextResponse.redirect(new URL("/sign-in", req.url));
  const role = req.nextUrl.searchParams.get("role");
  const next = safeNext(req.nextUrl.searchParams.get("next") ?? undefined, "");
  if (!allow("apple-start", await clientKey(), 20, 15 * 60_000)) return NextResponse.redirect(new URL("/sign-in?sso=busy", req.url));

  const slots = parseSlotsParam(req.nextUrl.searchParams.get("slots") ?? undefined).slice(0, 6).map(slotKey).join(",");
  const attempt = newAppleAttempt(role === "household" || role === "cleaner" ? role : "", next, slots);
  const res = NextResponse.redirect(appleAuthorizeUrl(attempt));
  // Apple answers with a form post from its own site, and a browser sends a cookie on a cross-site post only when the
  // cookie says SameSite=None, which in turn needs Secure. It holds a random state and nonce, nothing about the person.
  res.cookies.set(APPLE_COOKIE, JSON.stringify(attempt), {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    path: APPLE_COOKIE_PATH,
    maxAge: APPLE_STATE_TTL_SECONDS,
  });
  return res;
}
