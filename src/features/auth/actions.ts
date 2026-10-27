"use server";

import { redirect } from "next/navigation";
import { isServiceId } from "@/lib/services";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession, getSession } from "@/server/auth/session";
import { createUser, findUserByEmail } from "@/server/auth/users";
import { completeReset, issueResetToken, userForResetToken } from "@/server/auth/resets";
import { env } from "@/server/env";
import { sendMail } from "@/server/mail";
import { BRAND } from "@/lib/brand";
import { districtOf, normalisePostcode } from "@/lib/postcode";
import { ForgotSchema, ResetSchema, safeNext, SignInSchema, SignUpSchema } from "./schema";

export type AuthState = {
  error?: string;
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

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const existing = await getSession();
  const raw = values(formData, ["email", "password", "next"]);
  if (existing) redirect(safeNext(raw.next));
  const parsed = SignInSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: { email: raw.email, next: raw.next } };

  const user = findUserByEmail(parsed.data.email);
  const ok = user ? await verifyPassword(parsed.data.password, user.password_hash) : false;
  if (!user || !ok) {
    return { error: "That email and password do not match.", values: { email: raw.email, next: raw.next } };
  }
  await createSession(user.id);
  redirect(safeNext(parsed.data.next, user.role === "admin" ? "/admin" : "/home"));
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const existing = await getSession();
  if (existing) redirect("/home");
  const raw = values(formData, ["role", "name", "email", "phone", "password", "postcode"]);
  const echo = { ...raw, password: "" };
  const parsed = SignUpSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: echo };

  if (findUserByEmail(parsed.data.email)) {
    return { fieldErrors: { email: "There is already an account with this email. Sign in instead." }, values: echo };
  }

  let household: { postcode: string; district: string } | undefined;
  if (parsed.data.role === "household") {
    const postcode = normalisePostcode(parsed.data.postcode ?? "");
    const district = postcode ? districtOf(postcode) : null;
    if (!postcode || !district) {
      return { fieldErrors: { postcode: "That does not look like a UK postcode. Try B15 2TT." }, values: echo };
    }
    household = { postcode, district };
  }

  const role = env.ADMIN_EMAILS.includes(parsed.data.email) ? "admin" : parsed.data.role;
  const user = createUser({
    email: parsed.data.email,
    passwordHash: await hashPassword(parsed.data.password),
    role,
    name: parsed.data.name,
    phone: parsed.data.phone,
    household,
  });
  await createSession(user.id);
  // A household that started from a service on the landing page lands on that service's list after its slots.
  const service = formData.get("service");
  const then = role === "household" && isServiceId(service) ? `&next=${encodeURIComponent(`/find?service=${service}`)}` : "";
  redirect(role === "admin" ? "/admin" : `/account?welcome=1${then}`);
}

export type ForgotState = AuthState & { sent?: boolean };

/** Always answers the same way, so the form cannot be used to find out which emails have accounts. */
export async function requestPasswordReset(_prev: ForgotState, formData: FormData): Promise<ForgotState> {
  const raw = values(formData, ["email"]);
  const parsed = ForgotSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: raw };
  const user = findUserByEmail(parsed.data.email);
  if (user) {
    const token = issueResetToken(user.id);
    const link = `${BRAND.url}/reset-password?token=${token}`;
    await sendMail({
      to: user.email,
      subject: `Reset your ${BRAND.name} password`,
      text: `Hello ${user.name.split(" ")[0]},\n\nUse this link within the hour to choose a new password:\n${link}\n\nIf you did not ask for this, ignore this email; your password has not changed.\n\n${BRAND.name}`,
    });
  }
  return { sent: true, values: raw };
}

export async function resetPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = values(formData, ["token", "password", "confirm"]);
  const parsed = ResetSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: { token: raw.token } };
  const userId = userForResetToken(parsed.data.token);
  if (!userId || !completeReset(parsed.data.token, userId, await hashPassword(parsed.data.password))) {
    return { error: "This link has expired or was already used.", values: { token: raw.token } };
  }
  redirect("/sign-in?reset=1");
}

export async function signOut(): Promise<void> {
  await getSession();
  await destroySession();
  redirect("/");
}
