"use server";

import { redirect } from "next/navigation";
import { requireAuth } from "@/server/auth/session";
import { payments, paymentsDouble } from "@/server/payments";
import { retryForHousehold } from "@/features/visits/engine";
import { getProPayouts } from "./queries";
import { ensureCustomer, onboardingUrl, readCardForm, saveCard, syncPayouts } from "./service";

export type CardState = { error?: string };

/** Stripe only: a SetupIntent for the Payment Element to confirm in the browser. */
export async function prepareCardSetup(): Promise<{ clientSecret: string } | { error: string }> {
  const user = await requireAuth("household");
  if (await paymentsDouble()) return { error: "Card payments are running on the offline test double; pick a test card instead." };
  const customerId = await ensureCustomer(user);
  const { clientSecret } = await (await payments()).createSetupIntent(customerId);
  return { clientSecret };
}

/** Saves or replaces the household's card from Your details, then tries any visit the old card could not hold. */
export async function saveCardOnAccount(_prev: CardState, formData: FormData): Promise<CardState> {
  const user = await requireAuth("household");
  const result = await saveCard(user, readCardForm(formData));
  if (!result.ok) return { error: result.message };
  await retryForHousehold(user.id);
  redirect("/account?card=saved");
}

/** Sends the pro to Stripe's onboarding, or back into it where they left off. */
export async function startPayouts(): Promise<void> {
  const user = await requireAuth("cleaner");
  redirect(await onboardingUrl(user));
}

/** The pro's Express dashboard, where Stripe shows their payouts. */
export async function openPayoutsDashboard(): Promise<void> {
  const user = await requireAuth("cleaner");
  const { accountId } = getProPayouts(user.id);
  const url = accountId ? await (await payments()).dashboardLink(accountId) : null;
  redirect(url ?? "/account");
}

/** The double's stand-in for finishing Stripe's onboarding: the account can now be paid. */
export async function finishTestOnboarding(formData: FormData): Promise<void> {
  const user = await requireAuth("cleaner");
  const double = await paymentsDouble();
  const { accountId } = getProPayouts(user.id);
  if (!double || !accountId || accountId !== String(formData.get("account") ?? "")) redirect("/account");
  if (formData.get("finish") === "1") await double.finishOnboarding(accountId);
  await syncPayouts(user.id);
  redirect("/account?payouts=returned");
}
