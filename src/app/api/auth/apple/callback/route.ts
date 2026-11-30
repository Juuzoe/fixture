import { NextResponse, type NextRequest } from "next/server";
import { APPLE_COOKIE, APPLE_COOKIE_PATH, appleEnabled, exchangeAppleCode } from "@/server/auth/apple";
import { appleGivenName } from "@/server/auth/apple-claims";
import { finishProviderSignIn, readAttempt } from "@/server/auth/provider-sign-in";
import { readTextCapped } from "@/server/body";
import { allow, clientKey } from "@/server/rate-limit";

/**
 * Apple posts the code here from its own site. The post is trusted for nothing by itself: the state must match the one
 * in this browser's cookie, and the code is only worth anything once Apple's token endpoint has answered for it.
 */
export async function POST(req: NextRequest) {
  // 303: the browser follows a post with a plain GET.
  const back = (to: string) => {
    const res = NextResponse.redirect(new URL(to, req.url), 303);
    res.cookies.delete({ name: APPLE_COOKIE, path: APPLE_COOKIE_PATH });
    return res;
  };
  if (!appleEnabled()) return back("/sign-in");

  // Apple's form post is a few hundred bytes of form fields; read it with a ceiling rather than whole.
  const text = await readTextCapped(req, 16 * 1024).catch(() => null);
  const form = text === null ? null : new URLSearchParams(text);
  const field = (name: string) => form?.get(name) ?? null;
  const attempt = readAttempt(req.cookies.get(APPLE_COOKIE)?.value);
  if (field("error") === "user_cancelled_authorize") return back("/sign-in?sso=cancelled");
  const code = field("code");
  if (!attempt || !code || field("state") !== attempt.state) return back("/sign-in?sso=failed");

  // Counted here as well as at the start: one attempt cookie could otherwise be used for any number of codes.
  if (!allow("apple-callback", await clientKey(), 20, 15 * 60_000)) return back("/sign-in?sso=busy");
  const profile = await exchangeAppleCode(code, attempt, appleGivenName(field("user"))).catch(() => null);
  if (!profile) return back("/sign-in?sso=failed");
  return back(await finishProviderSignIn("apple", profile, attempt));
}
