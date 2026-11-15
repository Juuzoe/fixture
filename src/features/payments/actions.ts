"use server";

import { redirect } from "next/navigation";
import { requireAuth } from "@/server/auth/session";
import { allow } from "@/server/rate-limit";
import { payments, paymentsDouble } from "@/server/payments";
import { retryForHousehold } from "@/features/visits/engine";
import { getProPayouts } from "./queries";
import { ensureCustomer, onboardingUrl, payoutsLinkAllowed, readCardForm, saveCard, syncPayouts } from "./service";

export type CardState = { error?: string };

const DAY = 24 * 60 * 60 * 1000;
const CARD_LIMITED = "That is a lot of card changes for one day. Try again tomorrow, or ring us to sort it out.";

/** Stripe only: a SetupIntent for the Payment Element to confirm in the browser. */
export async function prepareCardSetup(): Promise<{ clientSecret: string } | { error: string }> {
  const user = await requireAuth("household");
  // Each call is a Stripe request on the platform's account. Ten a day is far more than saving a card takes.
  if (!allow("card-setup", user.id, 10, DAY)) return { error: CARD_LIMITED };
  if (await paymentsDouble()) return { error: "Card payments are running on the offline test double; pick a test card instead." };
  const customerId = await ensureCustomer(user);
  const { clientSecret } = await (await payments()).createSetupIntent(customerId);
  return { clientSecret };
}

/**
 * Saves or replaces the household's card from Your details, then tries any visit the old card could not hold. The same
 * card saved again is not a new card: a hold it could not make waits for the round, which tries it once a day.
 */
export async function saveCardOnAccount(_prev: CardState, formData: FormData): Promise<CardState> {
  const user = await requireAuth("household");
  if (!allow("card-save", user.id, 10, DAY)) return { error: CARD_LIMITED };
  const result = await saveCard(user, readCardForm(formData));
  if (!result.ok) return { error: result.message };
  // Every visit is paced the same inside placeHold, so this tries only what a new card may try now.
  await retryForHousehold(user.id);
  redirect(result.isNew ? "/account?card=saved" : "/account?card=same");
}

/** Sends the pro to Stripe's onboarding, or back into it where they left off. */
export async function startPayouts(): Promise<void> {
  const user = await requireAuth("cleaner");
  if (!payoutsLinkAllowed(user.id)) redirect("/account?payouts=wait");
  redirect(await onboardingUrl(user));
}

/** The pro's Express dashboard, where Stripe shows their payouts. */
export async function openPayoutsDashboard(): Promise<void> {
  const user = await requireAuth("cleaner");
  if (!payoutsLinkAllowed(user.id)) redirect("/account?payouts=wait");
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
