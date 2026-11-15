import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { env } from "../env";
import { BRAND } from "../../lib/brand";
import { parseGoogleClaims, type GoogleProfile } from "./google-claims";
import type { ProviderAttempt } from "./provider-sign-in";

/**
 * The sign-in attempt (state, PKCE verifier, nonce) between the start route and the callback. On the live site the
 * name carries the __Host- prefix, as the session cookie does: a browser then refuses one set by any other host, a
 * sibling subdomain or a plain-http answer included, so nobody can plant their own attempt and sign a visitor into
 * their account. The prefix needs Path=/, so the cookie is no longer scoped to the callback there.
 */
export const GOOGLE_COOKIE = process.env.NODE_ENV === "production" ? "__Host-fixture_google" : "fixture_google";
export const GOOGLE_COOKIE_PATH = process.env.NODE_ENV === "production" ? "/" : "/api/auth/google";
export const GOOGLE_STATE_TTL_SECONDS = 600;

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

/** Off until both halves of the OAuth client are set; the buttons are hidden and the routes refuse. */
export function googleEnabled(): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

export const googleRedirectUri = () => `${BRAND.url}/api/auth/google/callback`;

export type GoogleAttempt = ProviderAttempt;

/** What the browser carries to the callback: a one-use state, a nonce and the PKCE verifier. `slots` are the windows a new household searched, as "2am,4am". */
export function newAttempt(role: string, next: string, slots = ""): GoogleAttempt {
  return {
    state: randomBytes(24).toString("base64url"),
    verifier: randomBytes(32).toString("base64url"),
    nonce: randomBytes(16).toString("base64url"),
    role,
    next,
    slots,
  };
}

export function authorizeUrl(a: GoogleAttempt): string {
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state: a.state,
    nonce: a.nonce,
    code_challenge: createHash("sha256").update(a.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return `${AUTH_URL}?${params}`;
}

/** Trades the code for an ID token. The token comes straight from Google over TLS, so its claims are checked, not its signature. */
export async function exchangeCode(code: string, a: GoogleAttempt): Promise<GoogleProfile | null> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(),
      grant_type: "authorization_code",
      code_verifier: a.verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { id_token?: string };
  if (!body.id_token) return null;
  return parseGoogleClaims(body.id_token, { clientId: env.GOOGLE_CLIENT_ID!, nonce: a.nonce });
}
