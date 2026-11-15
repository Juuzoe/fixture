import "server-only";
import { headers } from "next/headers";
import { env, isProduction } from "@/server/env";
import { payments, paymentsDouble } from "@/server/payments";
import { allow } from "@/server/rate-limit";
import type { SessionUser } from "@/server/auth/session";
import { retryForPro } from "@/features/visits/engine";
import type { CardSummary } from "./gateway";
import { getHouseholdBilling, getProPayouts, saveHouseholdCard, setHouseholdCustomer, setProPayouts } from "./queries";

/** The site's own address, for the links Stripe sends people back to. */
export async function appUrl(): Promise<string> {
  if (env.NEXT_PUBLIC_APP_URL) return env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  // On the live site the request's Host never decides where Stripe sends a pro back to (Site health flags the gap).
  if (isProduction) throw new Error("NEXT_PUBLIC_APP_URL is not set");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

/** One Stripe customer per household, made the first time it saves a card. */
export async function ensureCustomer(user: SessionUser): Promise<string> {
  const existing = getHouseholdBilling(user.id).customerId;
  if (existing) return existing;
  const id = await (await payments()).createCustomer({ email: user.email, name: user.name, householdId: user.id });
  setHouseholdCustomer(user.id, id);
  return id;
}

export type CardFormInput = {
  /** Stripe: the SetupIntent the browser confirmed with the Payment Element. */
  setupIntentId?: string;
  /** The test double: the test card picked from the list. */
  testCard?: string;
};

export function readCardForm(formData: FormData): CardFormInput {
  return { setupIntentId: String(formData.get("setupIntentId") ?? "") || undefined, testCard: String(formData.get("testCard") ?? "") || undefined };
}

/**
 * Saves and authenticates the household's card from a submitted card form, replacing any earlier card.
 * With Stripe, the browser has confirmed the SetupIntent (and any 3D Secure step); the server reads it back and checks
 * it is this household's. With the double, the server plays the browser's part with the picked test card.
 */
export async function saveCard(user: SessionUser, input: CardFormInput): Promise<{ ok: true; card: CardSummary; isNew: boolean } | { ok: false; message: string }> {
  const customerId = await ensureCustomer(user);
  const double = await paymentsDouble();
  let setupIntentId = input.setupIntentId;
  if (double) {
    if (!input.testCard) return { ok: false, message: "Pick a test card." };
    setupIntentId = (await double.createSetupIntent(customerId)).id;
    await double.confirmSetupWithTestCard(setupIntentId, input.testCard);
  }
  if (!setupIntentId) return { ok: false, message: "Enter your card details." };
  const result = await (await payments()).completeSetup(setupIntentId, customerId);
  if (!result.ok) return result;
  const { isNew } = saveHouseholdCard(user.id, result.card);
  return { ...result, isNew };
}

/**
 * Onboarding and dashboard links are a Stripe request each, on the platform's account, which the payment round also
 * needs. One pro asking twenty times in an hour is already more than finishing onboarding takes.
 */
export function payoutsLinkAllowed(proId: string): boolean {
  return allow("payouts-link", proId, 20, 60 * 60 * 1000);
}

/** The pro's Express account, made the first time they set up payouts. */
async function ensureAccount(user: SessionUser): Promise<string> {
  const existing = getProPayouts(user.id).accountId;
  if (existing) return existing;
  const id = await (await payments()).createPayoutAccount({ email: user.email, proId: user.id });
  setProPayouts(user.id, id, "onboarding");
  return id;
}

/** Where to send the pro to give Stripe their details: Stripe's hosted onboarding, or the double's stand-in. */
export async function onboardingUrl(user: SessionUser): Promise<string> {
  const accountId = await ensureAccount(user);
  const base = await appUrl();
  return (await payments()).onboardingLink({ accountId, refreshUrl: `${base}/api/stripe/connect/refresh`, returnUrl: `${base}/api/stripe/connect/return` });
}

/** Reads the pro's account back from Stripe; a pro who can now be paid gets their waiting visits held. */
export async function syncPayouts(proId: string): Promise<void> {
  const { accountId, status: before } = getProPayouts(proId);
  if (!accountId) return;
  const status = await (await payments()).payoutsStatus(accountId);
  setProPayouts(proId, accountId, status);
  if (status === "enabled" && before !== "enabled") await retryForPro(proId);
}
