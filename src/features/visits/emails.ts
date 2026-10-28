import "server-only";
import { serviceById } from "@/lib/services";
import { visitLabel } from "@/lib/visits";
import { findUserById } from "@/server/auth/users";
import { coverFoundEmail, coverVisitEmail, holdProblemEmail, payoutsNeededEmail, visitCancelledEmail, type VisitFacts } from "@/server/mail/notices";
import { sendEmail } from "@/server/mail/send";
import type { Visit } from "./queries";

// Each notice has a ref, so the outbox sends it once however often the round or a webhook passes the same state.
// A failure here is logged and never undoes the payment step that came before it.

function facts(v: Visit): VisitFacts {
  return {
    introductionId: v.introduction_id,
    when: visitLabel(v.starts_at, v.window),
    serviceName: serviceById(v.service).name,
    hours: v.hours,
    householdName: v.household_name,
    householdPhone: v.household_phone,
    address: [v.household_address_line, v.household_postcode].filter(Boolean).join(", "),
    proName: v.cleaner_name,
    proPhone: v.cleaner_phone,
    pricePence: v.price_pence,
    proSharePence: v.pro_share_pence,
    capturedPence: v.captured_pence,
  };
}

async function quietly(what: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
  } catch (e) {
    console.error(`[mail] ${what} failed:`, e);
  }
}

function emailOf(userId: string): string | undefined {
  return findUserById(userId)?.email;
}

/** Tells the side that can fix a hold that did not go through. Nothing for a lapsed hold: the round places it again. */
export function emailHoldProblem(v: Visit | null): Promise<void> {
  return quietly("hold notice", async () => {
    if (!v || v.status !== "unconfirmed" || !v.problem) return;
    if (v.problem === "pro_payouts") {
      const to = emailOf(v.cleaner_id);
      if (to) await sendEmail(to, payoutsNeededEmail(facts(v)), "payouts-needed", v.introduction_id);
      return;
    }
    if (v.problem === "expired") return;
    const to = emailOf(v.household_id);
    if (to) await sendEmail(to, holdProblemEmail(facts(v), v.problem), "hold-problem", `${v.id}:${v.problem}`);
  });
}

/** Tells whoever did not cancel; both sides when Fixture did. */
export function emailVisitCancelled(v: Visit): Promise<void> {
  return quietly("cancel notice", async () => {
    if (v.status !== "cancelled" || !v.cancelled_by) return;
    const by = v.cancelled_by;
    if (by !== "household") {
      const to = emailOf(v.household_id);
      if (to) await sendEmail(to, visitCancelledEmail(facts(v), by, "household"), "visit-cancelled", `${v.id}:household`);
    }
    if (by !== "pro") {
      const to = emailOf(v.cleaner_id);
      if (to) await sendEmail(to, visitCancelledEmail(facts(v), by, "pro"), "visit-cancelled", `${v.id}:pro`);
    }
  });
}

/** The household hears who comes instead; the pro covering hears where and when. */
export function emailCover(cover: Visit, cancelled: Visit): Promise<void> {
  return quietly("cover notice", async () => {
    const household = emailOf(cover.household_id);
    if (household) await sendEmail(household, coverFoundEmail(facts(cover), cancelled.cleaner_name), "cover-found", cover.id);
    const pro = emailOf(cover.cleaner_id);
    if (pro) await sendEmail(pro, coverVisitEmail(facts(cover)), "cover-visit", cover.id);
  });
}
