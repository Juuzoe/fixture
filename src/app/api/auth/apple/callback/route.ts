import { NextResponse, type NextRequest } from "next/server";
import { APPLE_COOKIE, appleEnabled, exchangeAppleCode } from "@/server/auth/apple";
import { appleGivenName } from "@/server/auth/apple-claims";
import { finishProviderSignIn, readAttempt } from "@/server/auth/provider-sign-in";

/**
 * Apple posts the code here from its own site. The post is trusted for nothing by itself: the state must match the one
 * in this browser's cookie, and the code is only worth anything once Apple's token endpoint has answered for it.
 */
export async function POST(req: NextRequest) {
  // 303: the browser follows a post with a plain GET.
  const back = (to: string) => {
    const res = NextResponse.redirect(new URL(to, req.url), 303);
    res.cookies.delete({ name: APPLE_COOKIE, path: "/api/auth/apple" });
    return res;
  };
  if (!appleEnabled()) return back("/sign-in");

  const form = await req.formData().catch(() => null);
  const field = (name: string) => {
    const v = form?.get(name);
    return typeof v === "string" ? v : null;
  };
  const attempt = readAttempt(req.cookies.get(APPLE_COOKIE)?.value);
  if (field("error") === "user_cancelled_authorize") return back("/sign-in?sso=cancelled");
  const code = field("code");
  if (!attempt || !code || field("state") !== attempt.state) return back("/sign-in?sso=failed");

  const profile = await exchangeAppleCode(code, attempt, appleGivenName(field("user"))).catch(() => null);
  if (!profile) return back("/sign-in?sso=failed");
  return back(await finishProviderSignIn("apple", profile, attempt));
}
