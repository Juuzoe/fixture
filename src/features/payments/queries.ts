import "server-only";
import { one, run } from "@/server/db/connection";
import { nowIso } from "@/lib/ids";
import { isSameCard } from "@/lib/visits";
import type { CardSummary, PayoutsStatus } from "./gateway";

export type SavedCard = { brand: string; last4: string; savedAt: string };

export type HouseholdBilling = {
  customerId: string | null;
  paymentMethodId: string | null;
  card: SavedCard | null;
};

export function getHouseholdBilling(householdId: string): HouseholdBilling {
  const r = one<{ stripe_customer_id: string | null; card_payment_method_id: string | null; card_brand: string | null; card_last4: string | null; card_saved_at: string | null }>(
    "SELECT stripe_customer_id, card_payment_method_id, card_brand, card_last4, card_saved_at FROM household_profiles WHERE user_id = ?",
    householdId,
  );
  return {
    customerId: r?.stripe_customer_id ?? null,
    paymentMethodId: r?.card_payment_method_id ?? null,
    card: r?.card_payment_method_id && r.card_saved_at ? { brand: r.card_brand ?? "card", last4: r.card_last4 ?? "", savedAt: r.card_saved_at } : null,
  };
}

export function setHouseholdCustomer(householdId: string, customerId: string): void {
  run("UPDATE household_profiles SET stripe_customer_id = ? WHERE user_id = ?", customerId, householdId);
}

/** The card replaces any earlier one: every future hold uses it. */
export function saveHouseholdCard(householdId: string, card: CardSummary): { isNew: boolean } {
  const saved = getHouseholdBilling(householdId).card;
  // The same card saved again keeps the moment it was first saved: that moment is what lets a declined hold be tried
  // again at once (shouldRetryHold), and only a different card should.
  const isNew = !isSameCard(saved, card);
  run(
    "UPDATE household_profiles SET card_payment_method_id = ?, card_brand = ?, card_last4 = ?, card_saved_at = ? WHERE user_id = ?",
    card.paymentMethodId,
    card.brand,
    card.last4,
    isNew || !saved ? nowIso() : saved.savedAt,
    householdId,
  );
  return { isNew };
}

export function findHouseholdByCustomer(customerId: string): string | null {
  return one<{ user_id: string }>("SELECT user_id FROM household_profiles WHERE stripe_customer_id = ?", customerId)?.user_id ?? null;
}

export type ProPayouts = { accountId: string | null; status: "none" | PayoutsStatus };

export function getProPayouts(proId: string): ProPayouts {
  const r = one<{ stripe_account_id: string | null; payouts_status: ProPayouts["status"] }>("SELECT stripe_account_id, payouts_status FROM cleaner_profiles WHERE user_id = ?", proId);
  return { accountId: r?.stripe_account_id ?? null, status: r?.payouts_status ?? "none" };
}

export function setProPayouts(proId: string, accountId: string, status: PayoutsStatus): void {
  run("UPDATE cleaner_profiles SET stripe_account_id = ?, payouts_status = ? WHERE user_id = ?", accountId, status, proId);
}

export function findProByAccount(accountId: string): string | null {
  return one<{ user_id: string }>("SELECT user_id FROM cleaner_profiles WHERE stripe_account_id = ?", accountId)?.user_id ?? null;
}

/** "Visa ending 4242" */
export function cardLabel(card: { brand: string; last4: string }): string {
  const brand = ({ visa: "Visa", mastercard: "Mastercard", amex: "American Express", discover: "Discover", diners: "Diners Club", jcb: "JCB", unionpay: "UnionPay" } as Record<string, string>)[card.brand] ?? "Card";
  return `${brand} ending ${card.last4}`;
}
