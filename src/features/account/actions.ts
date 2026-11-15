"use server";

import { BRAND } from "@/lib/brand";
import { inboxKey } from "@/lib/inbox";
import { requireAuth } from "@/server/auth/session";
import { sendEmail } from "@/server/mail/send";
import { deletionAskedEmail, deletionRequestEmail } from "@/server/mail/templates";
import { allow } from "@/server/rate-limit";

export type DeletionState = { error?: string; done?: string };

const DAY = 24 * 60 * 60 * 1000;

/**
 * Asks for the account to be deleted. A person does it, not this action: an account can have visits booked, a card
 * hold in place or payouts owed, and tax law keeps the record of what was paid. So the request goes to the person
 * running Fixture, and a copy goes to the account, so there is a record of the day it was asked.
 */
export async function requestAccountDeletion(): Promise<DeletionState> {
  const user = await requireAuth("household", "cleaner");
  // Per account and per inbox, and a ceiling for the support inbox: each ask sends Fixture an email, and accounts on
  // addresses nobody confirmed cost nothing to make.
  if (!allow("deletion-request", user.id, 2, DAY) || !allow("deletion-inbox", inboxKey(user.email), 2, DAY)) {
    return { error: "You have already asked today. We delete the account within a month and email you when it is done." };
  }
  if (!allow("deletion-all", "support", 50, DAY)) return { error: "We could not take this today. Try again tomorrow." };
  await sendEmail(BRAND.supportEmail, deletionRequestEmail({ id: user.id, name: user.name, email: user.email, role: user.role }), "account-deletion");
  // The copy goes only to an address the account has confirmed it owns.
  if (user.emailVerified) await sendEmail(user.email, deletionAskedEmail(user.name), "account-deletion");
  return { done: `Asked. We delete the account within a month and email ${user.email} when it is done.` };
}
