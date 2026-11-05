"use server";

import { attributeNewAccount } from "@/features/analytics/record";
import { parseHeardFrom } from "@/lib/heard-from";
import { redirect } from "next/navigation";
import { isServiceId } from "@/lib/services";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession, getSession, requireAuth } from "@/server/auth/session";
import { createUser, findUserByEmail } from "@/server/auth/users";
import { allow, clientKey } from "@/server/rate-limit";
import { districtOf, normalisePostcode } from "@/lib/postcode";
import { parseSlotsParam, type Slot } from "@/lib/slots";
import { issueResetToken, redeemResetToken, RESET_TTL_MINUTES } from "@/server/auth/reset";
import { sendEmail } from "@/server/mail/send";
import { confirmEmailEmail, passwordResetEmail } from "@/server/mail/templates";
import { issueVerifyToken, redeemVerifyToken, VERIFY_TTL_MINUTES } from "@/server/auth/verify";
import { BRAND } from "@/lib/brand";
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

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const existing = await getSession();
  const raw = values(formData, ["email", "password", "next"]);
  if (existing) redirect(safeNext(raw.next));
  const parsed = SignInSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: { email: raw.email, next: raw.next } };

  const ip = await clientKey();
  // Per address stops one machine guessing widely; per email stops many machines guessing one account.
  if (!allow("signin-ip", ip, 20, 15 * MINUTE) || !allow("signin-email", parsed.data.email.toLowerCase(), 8, 15 * MINUTE)) {
    return { error: TOO_MANY, values: { email: raw.email, next: raw.next } };
  }

  const user = findUserByEmail(parsed.data.email);
  const ok = user ? await verifyPassword(parsed.data.password, user.password_hash) : false;
  if (!user || !ok) {
    return { error: "That email and password do not match.", why: "Check both and try again. Passwords are case-sensitive.", values: { email: raw.email, next: raw.next } };
  }
  await createSession(user.id);
  redirect(safeNext(parsed.data.next, user.role === "admin" ? "/admin" : "/home"));
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const existing = await getSession();
  if (existing) redirect("/home");
  const raw = values(formData, ["role", "name", "email", "phone", "password", "postcode", "heard_from"]);
  const echo = { ...raw, password: "" };
  const parsed = SignUpSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: echo };

  if (!allow("signup-ip", await clientKey(), 5, 60 * MINUTE)) return { error: TOO_MANY, values: echo };

  if (findUserByEmail(parsed.data.email)) {
    return { fieldErrors: { email: "There is already an account with this email. Sign in instead." }, values: echo };
  }

  let household: { postcode: string; district: string; slots: Slot[] } | undefined;
  if (parsed.data.role === "household") {
    const postcode = normalisePostcode(parsed.data.postcode ?? "");
    const district = postcode ? districtOf(postcode) : null;
    if (!postcode || !district) {
      return { fieldErrors: { postcode: "That does not look like a UK postcode. Try B15 2TT." }, values: echo };
    }
    // The windows searched before signing up become the household's, so the booking it came for can go ahead.
    // Six at most, as Your home allows.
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

/** Sends a link that confirms the address. False when one went out in the last minute. */
async function sendConfirmLink(user: { id: string; email: string; name: string }): Promise<boolean> {
  const token = issueVerifyToken(user.id);
  if (!token) return false;
  const link = `${BRAND.url}/verify-email?token=${encodeURIComponent(token)}`;
  await sendEmail(user.email, confirmEmailEmail(user.name, link, VERIFY_TTL_MINUTES / 60), "email-verify");
  return true;
}

export type ConfirmLinkState = { error?: string; sent?: boolean };

export async function resendConfirmLink(): Promise<ConfirmLinkState> {
  const user = await requireAuth("household", "cleaner");
  if (user.emailVerified) return { sent: true };
  if (!allow("verify-resend", user.id, 3, 60 * MINUTE)) return { error: TOO_MANY };
  if (!(await sendConfirmLink(user))) return { error: "A link went out less than a minute ago. Check your inbox, and the spam folder." };
  return { sent: true };
}

export async function confirmEmail(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const token = String(formData.get("token") ?? "");
  if (!token || !redeemVerifyToken(token)) return { error: "This link has expired or was already used." };
  redirect("/verify-email?done=1");
}

export type ForgotState = AuthState & { sent?: boolean };

/** Answers the same whether or not the email has an account, so the form cannot be used to find out who is signed up. */
export async function requestPasswordReset(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const raw = values(formData, ["email"]);
  const parsed = ForgotSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: raw };
  // Each request can send an email, so it is limited like sign-in: per address, and per inbox it would land in.
  if (!allow("reset-ip", await clientKey(), 10, 60 * MINUTE) || !allow("reset-email", parsed.data.email.toLowerCase(), 3, 60 * MINUTE)) {
    return { error: TOO_MANY, values: raw };
  }
  const user = findUserByEmail(parsed.data.email);
  if (user) {
    const token = issueResetToken(user.id);
    if (token) {
      const link = `${BRAND.url}/reset-password?token=${encodeURIComponent(token)}`;
      await sendEmail(user.email, passwordResetEmail(user.name, link, RESET_TTL_MINUTES), "password-reset");
    }
  }
  return { sent: true, values: { email: parsed.data.email } };
}

export async function resetPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = ResetSchema.safeParse(values(formData, ["token", "password"]));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const ok = redeemResetToken(parsed.data.token, await hashPassword(parsed.data.password));
  if (!ok) return { error: "This link has expired or was already used." };
  redirect("/sign-in?reset=1");
}

export async function signOut(): Promise<void> {
  await getSession();
  await destroySession();
  redirect("/");
}
