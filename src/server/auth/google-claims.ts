/**
 * What a provider's ID token says about the person. `sub` is the provider's own id for them and never changes.
 * `ownsAddress` is whether the provider itself vouches for the mailbox: only then may the sign-in join an account that
 * already exists at that address.
 */
export type ProviderProfile = { email: string; name: string; sub: string; ownsAddress: boolean };
export type GoogleProfile = ProviderProfile;

/** Reads an ID token's claims and accepts them only if they are for this client, this attempt, unexpired and a confirmed address. */
export function parseGoogleClaims(idToken: string, expect: { clientId: string; nonce: string; now?: number }): GoogleProfile | null {
  const payload = idToken.split(".")[1];
  if (!payload) return null;
  let c: Record<string, unknown>;
  try {
    c = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  const now = (expect.now ?? Date.now()) / 1000;
  if (c.iss !== "https://accounts.google.com" && c.iss !== "accounts.google.com") return null;
  if (c.aud !== expect.clientId || c.nonce !== expect.nonce) return null;
  if (typeof c.exp !== "number" || c.exp < now) return null;
  if (typeof c.email !== "string" || c.email_verified !== true) return null;
  if (typeof c.sub !== "string" || !c.sub) return null;
  const email = c.email.trim().toLowerCase();
  const name = typeof c.name === "string" && c.name.trim() ? c.name.trim() : email.split("@")[0]!;
  // Google runs the mailbox for gmail.com, and for a Workspace domain (the hd claim). For any other address a Google
  // account only shows that someone confirmed it once, which may have been before the address changed hands.
  // The hd claim vouches only for addresses on that domain.
  const ownsAddress = /@(gmail|googlemail)\.com$/.test(email) || (typeof c.hd === "string" && c.hd.length > 0 && email.endsWith(`@${c.hd.toLowerCase()}`));
  return { email, name, sub: c.sub, ownsAddress };
}
