import "server-only";
import { attributeNewAccount } from "@/features/analytics/record";
import { safeNext, welcomePath } from "@/features/auth/schema";
import { personName } from "@/lib/names";
import { parseSlotsParam } from "@/lib/slots";
import type { ProviderProfile } from "./google-claims";
import { findUserByIdentity, linkIdentity, type Provider } from "./identities";
import { replaceSession } from "./session";
import { claimByProvider, createUser, findUserByEmail, markEmailVerified, NO_PASSWORD } from "./users";

/** What the browser carries from the start of a provider sign-in to its callback. `slots` are the windows a new household searched, as "2am,4am". */
export type ProviderAttempt = { state: string; verifier: string; nonce: string; role: string; next: string; slots?: string };

export function readAttempt(raw: string | undefined): ProviderAttempt | null {
  try {
    const a = JSON.parse(raw ?? "") as ProviderAttempt;
    return typeof a.state === "string" && typeof a.verifier === "string" && typeof a.nonce === "string" ? a : null;
  } catch {
    return null;
  }
}

/**
 * Where an address the provider does not run ends when it is not signed in, whether or not it has an account: the
 * person has not shown they read that mailbox, so they are not told which. The sign-in page explains both ways on.
 */
const UNMATCHED = "/sign-in?sso=unmatched";

/**
 * The provider has said who this is. Signs them in, or makes their account, and returns where to send them.
 * Only callable from a Route Handler, because it sets the session cookie.
 */
export async function finishProviderSignIn(provider: Provider, profile: ProviderProfile, attempt: ProviderAttempt): Promise<string> {
  // The same person as last time, by the provider's own id for them: the address they use there may have changed.
  let user = findUserByIdentity(provider, profile.sub);
  if (!user) {
    const existing = findUserByEmail(profile.email);
    if (existing) {
      // Joining an account that already exists needs the provider to vouch for the mailbox itself, whether or not the
      // account has a password: an address outside the provider's own mail may have changed hands since its holder
      // confirmed it there, and the account may now be someone else's. An admin's address gets the same answer.
      if (!profile.ownsAddress) return UNMATCHED;
      // Admins sign in with a password only: their access is not worth tying to a second provider's account.
      if (existing.role === "admin") return "/sign-in?sso=admin";
      // Someone could have signed up with this address before its owner did; signing in here takes the account back.
      claimByProvider(existing.id);
      linkIdentity(provider, profile.sub, existing.id);
      user = existing;
    }
  } else if (user.role === "admin") {
    return "/sign-in?sso=admin";
  }

  if (!user) {
    if (attempt.role !== "household" && attempt.role !== "cleaner") return profile.ownsAddress ? "/sign-up?sso=noaccount" : UNMATCHED;
    // The windows searched before signing up become the household's, as with the form. The postcode is still asked for.
    const slots = parseSlotsParam(attempt.slots).slice(0, 6);
    const created = createUser({
      email: profile.email,
      passwordHash: NO_PASSWORD,
      role: attempt.role,
      // The provider's name goes into emails to other people, so it meets the same rule as a name typed at sign-up.
      name: personName(profile.name, profile.email),
      phone: "",
      household: attempt.role === "household" && slots.length ? { postcode: "", district: "", slots } : undefined,
    });
    linkIdentity(provider, profile.sub, created.id);
    // Confirmed only when the provider runs the mailbox. Otherwise the account confirms it by link, like a form sign-up,
    // so that a later claim by the address's owner can still take it back.
    if (profile.ownsAddress) markEmailVerified(created.id);
    await attributeNewAccount(created.id);
    await replaceSession(created.id);
    // A new account still needs its postcode, which the list asks for first, or its profile.
    return welcomePath(attempt.role, attempt.next || undefined);
  }

  await replaceSession(user.id);
  return safeNext(attempt.next, "/home");
}
