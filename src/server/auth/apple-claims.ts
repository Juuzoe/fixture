// Sign in with Apple: the two pure parts, with no "server-only" so node:test can import them.
// The flow itself (the redirects and the token call) is in apple.ts.
import { createPrivateKey, sign } from "node:crypto";
import type { ProviderProfile } from "./google-claims.ts";

const ISSUER = "https://appleid.apple.com";
/** Apple allows up to six months; five minutes is all one token exchange needs. */
const SECRET_TTL_SECONDS = 300;

const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

/**
 * Apple has no fixed client secret. It is a short-lived token signed with the key from the developer account:
 * ES256, the key's id in the header, the team as issuer and the Services ID as subject.
 */
export function appleClientSecret(input: { teamId: string; keyId: string; clientId: string; privateKey: string; now?: number }): string {
  const iat = Math.floor((input.now ?? Date.now()) / 1000);
  const head = b64({ alg: "ES256", kid: input.keyId, typ: "JWT" });
  const body = b64({ iss: input.teamId, iat, exp: iat + SECRET_TTL_SECONDS, aud: ISSUER, sub: input.clientId });
  // An env file holds the key on one line with \n written out; a real line break is fine too.
  const key = createPrivateKey(input.privateKey.replace(/\\n/g, "\n"));
  const signature = sign("sha256", Buffer.from(`${head}.${body}`), { key, dsaEncoding: "ieee-p1363" }).toString("base64url");
  return `${head}.${body}.${signature}`;
}

/**
 * Reads an Apple ID token's claims and accepts them only if they are for this client, this attempt, unexpired and a
 * confirmed address. Apple sends the person's name once, in the form post beside the token, never in the token.
 */
export function parseAppleClaims(idToken: string, expect: { clientId: string; nonce: string; now?: number }, givenName = ""): ProviderProfile | null {
  const payload = idToken.split(".")[1];
  if (!payload) return null;
  let c: Record<string, unknown>;
  try {
    c = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  const now = (expect.now ?? Date.now()) / 1000;
  if (c.iss !== ISSUER) return null;
  if (c.aud !== expect.clientId || c.nonce !== expect.nonce) return null;
  if (typeof c.exp !== "number" || c.exp < now) return null;
  // Apple writes these two as the strings "true" and "false" as often as booleans.
  const yes = (v: unknown) => v === true || v === "true";
  if (typeof c.email !== "string" || !yes(c.email_verified)) return null;
  if (typeof c.sub !== "string" || !c.sub) return null;
  const email = c.email.trim().toLowerCase();
  const name = givenName.trim() || email.split("@")[0]!;
  // Apple runs the mailbox at its own domains, and a relay address exists for this app alone. Any other address
  // only shows that someone confirmed it to Apple once.
  const ownsAddress = /@(icloud|me|mac)\.com$/.test(email) || yes(c.is_private_email);
  return { email, name, sub: c.sub, ownsAddress };
}

/** The name from the `user` field Apple posts on a person's first sign-in: {"name":{"firstName":"…","lastName":"…"}}. */
export function appleGivenName(userField: string | null): string {
  if (!userField) return "";
  try {
    const u = JSON.parse(userField) as { name?: { firstName?: unknown; lastName?: unknown } };
    return [u.name?.firstName, u.name?.lastName].filter((p): p is string => typeof p === "string" && p.trim().length > 0).join(" ").slice(0, 80);
  } catch {
    return "";
  }
}
