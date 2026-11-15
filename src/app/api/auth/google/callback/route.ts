import { NextResponse, type NextRequest } from "next/server";
import { exchangeCode, GOOGLE_COOKIE, GOOGLE_COOKIE_PATH, googleEnabled } from "@/server/auth/google";
import { finishProviderSignIn, readAttempt } from "@/server/auth/provider-sign-in";

export async function GET(req: NextRequest) {
  const back = (to: string) => {
    const res = NextResponse.redirect(new URL(to, req.url));
    res.cookies.delete({ name: GOOGLE_COOKIE, path: GOOGLE_COOKIE_PATH });
    return res;
  };
  if (!googleEnabled()) return back("/sign-in");

  const attempt = readAttempt(req.cookies.get(GOOGLE_COOKIE)?.value);
  const code = req.nextUrl.searchParams.get("code");
  if (req.nextUrl.searchParams.get("error") === "access_denied") return back("/sign-in?sso=cancelled");
  if (!attempt || !code || req.nextUrl.searchParams.get("state") !== attempt.state) return back("/sign-in?sso=failed");

  const profile = await exchangeCode(code, attempt).catch(() => null);
  if (!profile) return back("/sign-in?sso=failed");
  return back(await finishProviderSignIn("google", profile, attempt));
}
