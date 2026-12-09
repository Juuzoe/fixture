"use server";

import { DEMO_SAVES_NOTHING } from "@/lib/demo";
import { isResettingDemo } from "@/server/env";
import { attributeNewAccount } from "@/features/analytics/record";
import { parseHeardFrom } from "@/lib/heard-from";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { isServiceId } from "@/lib/services";
import { hashPassword, needsRehash, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession, getSession, replaceSession, requireAuth } from "@/server/auth/session";
import { createUser, findUserByEmail, setPasswordHash } from "@/server/auth/users";
import { allow, clientKey } from "@/server/rate-limit";
import { districtOf, normalisePostcode, POSTCODE_INVALID } from "@/lib/postcode";
import { parseSlotsParam, type Slot } from "@/lib/slots";
import { randomBytes } from "node:crypto";
import { isResetTokenValid, issueResetToken, redeemResetToken, RESET_TTL_MINUTES } from "@/server/auth/reset";
import { sendEmail } from "@/server/mail/send";
import { confirmEmailEmail, passwordResetEmail } from "@/server/mail/templates";
import { issueVerifyToken, redeemVerifyToken, VERIFY_TTL_MINUTES } from "@/server/auth/verify";
import { BRAND } from "@/lib/brand";
import { inboxKey } from "@/lib/inbox";
import { ForgotSchema, ResetSchema, safeNext, SignInSchema, SignUpSchema, welcomePath } from "./schema";

export type AuthState = {
  error?: string;
  /** What to do about `error`, when the message itself does not say. */
  why?: string;
  fieldErrors?: Partial<Record<string, string>>;
  /** Echoed back so a failed submit never empties the form. */
  values?: Record<string, string>;
};

function values(formData: FormData, keys: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of keys) out[k] = String(formData.get(k) ?? "");
  return out;
}

function fieldErrors(issues: Array<{ path: PropertyKey[]; message: string }>): Partial<Record<string, string>> {
  const out: Partial<Record<string, string>> = {};
  for (const i of issues) {
    const key = String(i.path[0] ?? "form");
    if (!out[key]) out[key] = i.message;
  }
  return out;
}

const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** A real scrypt hash of a password nobody has, made once: what a sign-in for an unknown address is checked against. */
let decoy: Promise<string> | undefined;
const decoyHash = () => (decoy ??= hashPassword(randomBytes(24).toString("base64url")));

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (isResettingDemo) return { error: DEMO_SAVES_NOTHING };
  const raw = values(formData, ["email", "password", "next"]);
  const parsed = SignInSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: { email: raw.email, next: raw.next } };

  const ip = await clientKey();
  const email = parsed.data.email.toLowerCase();
  // Three counts. Per address stops one machine guessing widely. Per address and email together stops it guessing one
  // account, without letting it lock that account's owner out from somewhere else. Per email alone, set looser, stops
  // many machines guessing one account.
  if (!allow("signin-ip", ip, 20, 15 * MINUTE) || !allow("signin-pair", `${ip}|${email}`, 8, 15 * MINUTE) || !allow("signin-email", email, 40, 60 * MINUTE)) {
    return { error: TOO_MANY, values: { email: raw.email, next: raw.next } };
  }

  // The same work whether or not the address has an account with a password, so the answer's timing does not say which.
  // The decoy is made for every address, or the first unknown one after a restart would be the only slow one; and a
  // hash from before the cost was raised, quick to check, is checked beside the decoy, which takes the full time.
  const decoyed = await decoyHash();
  const user = findUserByEmail(parsed.data.email);
  const stored = user?.password_hash.startsWith("scrypt$") ? user.password_hash : decoyed;
  const [matches] = await Promise.all([
    verifyPassword(parsed.data.password, stored),
    needsRehash(stored) ? verifyPassword(parsed.data.password, decoyed) : undefined,
  ]);
  if (!user || !matches || stored !== user.password_hash) {
    return { error: "That email and password do not match.", why: "Check both and try again. Passwords are case-sensitive.", values: { email: raw.email, next: raw.next } };
  }
  // The password just checked out, so it is the moment to move a weaker hash to the current cost.
  if (needsRehash(stored)) setPasswordHash(user.id, await hashPassword(parsed.data.password));
  await replaceSession(user.id);
  redirect(safeNext(parsed.data.next, user.role === "admin" ? "/admin" : "/home"));
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (isResettingDemo) return { error: DEMO_SAVES_NOTHING };
  const existing = await getSession();
  if (existing) redirect("/home");
  const raw = values(formData, ["role", "name", "email", "phone", "password", "postcode", "heard_from"]);
  const echo = { ...raw, password: "" };
  const parsed = SignUpSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: echo };

  // Per address, and per inbox: plus-tags and Gmail's dots make many addresses out of one inbox, and every new account
  // sends that inbox an email.
  if (!allow("signup-ip", await clientKey(), 5, 60 * MINUTE) || !allow("signup-inbox", inboxKey(parsed.data.email), 3, DAY)) {
    return { error: TOO_MANY, values: echo };
  }

  if (findUserByEmail(parsed.data.email)) {
    return { fieldErrors: { email: "There is already an account with this email. Sign in instead." }, values: echo };
  }
  // Fixture's own inbox receives other people's deletion requests and no-show reports; nobody signs up as it, plus-tag or not.
  if (inboxKey(parsed.data.email) === inboxKey(BRAND.supportEmail)) {
    return { fieldErrors: { email: "This address cannot be used for an account." }, values: echo };
  }

  let household: { postcode: string; district: string; slots: Slot[] } | undefined;
  if (parsed.data.role === "household") {
    const postcode = normalisePostcode(parsed.data.postcode ?? "");
    const district = postcode ? districtOf(postcode) : null;
    if (!postcode || !district) {
      return { fieldErrors: { postcode: POSTCODE_INVALID }, values: echo };
    }
    // The windows searched before signing up become the household's, so the booking it came for can go ahead.
    // Six at most, as Your details allows.
    household = { postcode, district, slots: parseSlotsParam(String(formData.get("slots") ?? "")).slice(0, 6) };
  }

  // Sign-up only ever makes the role the form asked for. Admins are made on the server with `npm run admin:create`,
  // because nothing here proves the person typing an address owns it.
  const role = parsed.data.role;
  const user = createUser({
    email: parsed.data.email,
    passwordHash: await hashPassword(parsed.data.password),
    role,
    name: parsed.data.name,
    phone: parsed.data.phone,
    household,
    heardFrom: parseHeardFrom(raw.heard_from),
  });
  await createSession(user.id);
  await attributeNewAccount(user.id);
  await sendConfirmLink(user);
  // A household goes back to the pro it was booking, or on to the list for the service it started from.
  const next = formData.get("next");
  const service = formData.get("service");
  const back = typeof next === "string" && next ? next : isServiceId(service) ? `/find?service=${service}` : undefined;
  redirect(welcomePath(role, role === "household" ? back : undefined));
}

/**
 * Sends a link that confirms the address: "recent" when one went out in the last minute, "limit" when that inbox has
 * had its share today. The share is per inbox, not per account, so making more accounts on one inbox sends no more.
 */
async function sendConfirmLink(user: { id: string; email: string; name: string }): Promise<"sent" | "recent" | "limit"> {
  if (!allow("confirm-inbox", inboxKey(user.email), 6, DAY)) return "limit";
  const token = issueVerifyToken(user.id);
  if (!token) return "recent";
  const link = `${BRAND.url}/verify-email?token=${encodeURIComponent(token)}`;
  await sendEmail(user.email, confirmEmailEmail(user.name, link, VERIFY_TTL_MINUTES / 60), "email-verify");
  return "sent";
}

export type ConfirmLinkState = { error?: string; sent?: boolean };

export async function resendConfirmLink(): Promise<ConfirmLinkState> {
  if (isResettingDemo) return { error: DEMO_SAVES_NOTHING };
  const user = await requireAuth("household", "cleaner");
  if (user.emailVerified) return { sent: true };
  if (!allow("verify-resend", user.id, 3, 60 * MINUTE)) return { error: TOO_MANY };
  const sent = await sendConfirmLink(user);
  if (sent === "recent") return { error: "A link went out less than a minute ago. Check your inbox, and the spam folder." };
  if (sent === "limit") return { error: "We have sent this address enough links for today. Try again tomorrow, or check the spam folder." };
  return { sent: true };
}

/**
 * Only the account the link was sent for can spend it, signed in. Otherwise someone could make an account on another
 * person's address, wait for them to click the link, and keep a password to an account that now looks confirmed.
 */
export async function confirmEmail(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (isResettingDemo) return { error: DEMO_SAVES_NOTHING };
  const token = String(formData.get("token") ?? "");
  const user = await getSession();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(`/verify-email?token=${token}`)}`);
  if (!token || !redeemVerifyToken(token, user.id)) return { error: "This link has expired, was already used, or is for another account." };
  redirect("/verify-email?done=1");
}

export type ForgotState = AuthState & { sent?: boolean };

/** Answers the same whether or not the email has an account, so the form cannot be used to find out who is signed up. */
export async function requestPasswordReset(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  if (isResettingDemo) return { error: DEMO_SAVES_NOTHING };
  const raw = values(formData, ["email"]);
  const parsed = ForgotSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: raw };
  // Each request can send an email, so it is limited like sign-in: per address, and per inbox it would land in.
  if (!allow("reset-ip", await clientKey(), 10, 60 * MINUTE) || !allow("reset-email", inboxKey(parsed.data.email), 3, 60 * MINUTE)) {
    return { error: TOO_MANY, values: raw };
  }
  // Looked up and written once the answer has gone: the writes are only made when the address has an account, and an
  // answer that waits for them says, by its timing, which addresses do.
  after(() => sendResetLink(parsed.data.email));
  return { sent: true, values: { email: parsed.data.email } };
}

async function sendResetLink(email: string): Promise<void> {
  const user = findUserByEmail(email);
  const token = user && issueResetToken(user.id);
  if (!token) return;
  const link = `${BRAND.url}/reset-password?token=${encodeURIComponent(token)}`;
  await sendEmail(user.email, passwordResetEmail(user.name, link, RESET_TTL_MINUTES), "password-reset");
}

export async function resetPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (isResettingDemo) return { error: DEMO_SAVES_NOTHING };
  const parsed = ResetSchema.safeParse(values(formData, ["token", "password"]));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  // The link is looked at before the password is hashed, and the tries are counted: hashing is the slowest thing the
  // server does, and it should not do it for a made-up link.
  if (!allow("reset-submit", await clientKey(), 10, 60 * MINUTE)) return { error: TOO_MANY };
  if (!isResetTokenValid(parsed.data.token)) return { error: "This link has expired or was already used." };
  const ok = redeemResetToken(parsed.data.token, await hashPassword(parsed.data.password));
  if (!ok) return { error: "This link has expired or was already used." };
  redirect("/sign-in?reset=1");
}

export async function signOut(): Promise<void> {
  await getSession();
  await destroySession();
  redirect("/");
}
