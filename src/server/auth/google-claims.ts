export type GoogleProfile = { email: string; name: string };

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
  const name = typeof c.name === "string" && c.name.trim() ? c.name.trim() : c.email.split("@")[0];
  return { email: c.email, name };
}
