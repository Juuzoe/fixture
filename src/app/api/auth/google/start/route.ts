import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/features/auth/schema";
import { authorizeUrl, GOOGLE_COOKIE, GOOGLE_COOKIE_PATH, GOOGLE_STATE_TTL_SECONDS, googleEnabled, newAttempt } from "@/server/auth/google";
import { parseSlotsParam, slotKey } from "@/lib/slots";
import { isProduction } from "@/server/env";
import { allow, clientKey } from "@/server/rate-limit";

/** Sends the browser to Google's consent screen. `role` is only read when the address has no account yet. */
export async function GET(req: NextRequest) {
  if (!googleEnabled()) return NextResponse.redirect(new URL("/sign-in", req.url));
  const role = req.nextUrl.searchParams.get("role");
  const next = safeNext(req.nextUrl.searchParams.get("next") ?? undefined, "");
  if (!allow("google-start", await clientKey(), 20, 15 * 60_000)) return NextResponse.redirect(new URL("/sign-in?sso=busy", req.url));

  const slots = parseSlotsParam(req.nextUrl.searchParams.get("slots") ?? undefined).slice(0, 6).map(slotKey).join(",");
  const attempt = newAttempt(role === "household" || role === "cleaner" ? role : "", next, slots);
  const res = NextResponse.redirect(authorizeUrl(attempt));
  res.cookies.set(GOOGLE_COOKIE, JSON.stringify(attempt), {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: GOOGLE_COOKIE_PATH,
    maxAge: GOOGLE_STATE_TTL_SECONDS,
  });
  return res;
}
