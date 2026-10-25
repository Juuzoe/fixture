"use server";

import { redirect } from "next/navigation";
import { isServiceId } from "@/lib/services";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession, getSession } from "@/server/auth/session";
import { createUser, findUserByEmail } from "@/server/auth/users";
import { allow, clientKey } from "@/server/rate-limit";
import { districtOf, normalisePostcode } from "@/lib/postcode";
import { safeNext, SignInSchema, SignUpSchema } from "./schema";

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
  const raw = values(formData, ["role", "name", "email", "phone", "password", "postcode"]);
  const echo = { ...raw, password: "" };
  const parsed = SignUpSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues), values: echo };

  if (!allow("signup-ip", await clientKey(), 5, 60 * MINUTE)) return { error: TOO_MANY, values: echo };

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
  });
  await createSession(user.id);
  // A household that started from a service on the landing page lands on that service's list after its slots.
  const service = formData.get("service");
  const then = role === "household" && isServiceId(service) ? `&next=${encodeURIComponent(`/find?service=${service}`)}` : "";
  redirect(`/account?welcome=1${then}`);
}

export async function signOut(): Promise<void> {
  await getSession();
  await destroySession();
  redirect("/");
}
