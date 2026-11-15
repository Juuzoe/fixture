import "server-only";
import { randomBytes } from "node:crypto";
import { env } from "../env";
import { BRAND } from "../../lib/brand";
import { appleClientSecret, parseAppleClaims } from "./apple-claims";
import type { ProviderProfile } from "./google-claims";
import type { ProviderAttempt } from "./provider-sign-in";

/** As GOOGLE_COOKIE in google.ts: __Host- prefixed on the live site, so no other host can plant an attempt. */
export const APPLE_COOKIE = process.env.NODE_ENV === "production" ? "__Host-fixture_apple" : "fixture_apple";
export const APPLE_COOKIE_PATH = process.env.NODE_ENV === "production" ? "/" : "/api/auth/apple";
export const APPLE_STATE_TTL_SECONDS = 600;

const AUTH_URL = "https://appleid.apple.com/auth/authorize";
const TOKEN_URL = "https://appleid.apple.com/auth/token";

/** Off until all four parts from the Apple developer account are set; the button is hidden and the routes refuse. */
export function appleEnabled(): boolean {
  return Boolean(env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY);
}

export const appleRedirectUri = () => `${BRAND.url}/api/auth/apple/callback`;

/** What the browser carries to the callback: a one-use state and a nonce. Apple's flow has no PKCE. */
export function newAppleAttempt(role: string, next: string, slots = ""): ProviderAttempt {
  return { state: randomBytes(24).toString("base64url"), verifier: "", nonce: randomBytes(16).toString("base64url"), role, next, slots };
}

export function appleAuthorizeUrl(a: ProviderAttempt): string {
  const params = new URLSearchParams({
    client_id: env.APPLE_CLIENT_ID!,
    redirect_uri: appleRedirectUri(),
    response_type: "code",
    // Asking for the name and address makes Apple answer with a form post, not a redirect.
    response_mode: "form_post",
    scope: "name email",
    state: a.state,
    nonce: a.nonce,
  });
  return `${AUTH_URL}?${params}`;
}

/** Trades the code for an ID token. The token comes straight from Apple over TLS, so its claims are checked, not its signature. */
export async function exchangeAppleCode(code: string, a: ProviderAttempt, givenName: string): Promise<ProviderProfile | null> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.APPLE_CLIENT_ID!,
      client_secret: appleClientSecret({ teamId: env.APPLE_TEAM_ID!, keyId: env.APPLE_KEY_ID!, clientId: env.APPLE_CLIENT_ID!, privateKey: env.APPLE_PRIVATE_KEY! }),
      redirect_uri: appleRedirectUri(),
      grant_type: "authorization_code",
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { id_token?: string };
  if (!body.id_token) return null;
  return parseAppleClaims(body.id_token, { clientId: env.APPLE_CLIENT_ID!, nonce: a.nonce }, givenName);
}
