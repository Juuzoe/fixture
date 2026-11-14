import "server-only";
import { BRAND } from "@/lib/brand";
import { serviceById } from "@/lib/services";
import { momentLabel, moveAnswerBy, visitLabel } from "@/lib/visits";
import { findUserById } from "@/server/auth/users";
import {
  coverFoundEmail,
  coverVisitEmail,
  holdProblemEmail,
  moveAnsweredEmail,
  moveAskedEmail,
  moveWithdrawnEmail,
  noShowAdminEmail,
  noShowProEmail,
  payoutsNeededEmail,
  visitCancelledEmail,
  visitSkippedEmail,
  type VisitFacts,
} from "@/server/mail/notices";
import { sendEmail } from "@/server/mail/send";
import type { Visit, VisitMove } from "./queries";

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

/** A visit done by a pro other than the arrangement's own: they cannot open the arrangement's page, and have no later visits in it. */
function isCover(v: Visit): boolean {
  return v.cleaner_id !== v.intro_cleaner_id;
}

/** The pro hears that one visit is off, and that the rest carry on. */
export function emailVisitSkipped(v: Visit): Promise<void> {
  return quietly("skip notice", async () => {
    if (!v.skipped_at) return;
    const to = emailOf(v.cleaner_id);
    if (to) await sendEmail(to, visitSkippedEmail(facts(v), isCover(v)), "visit-skipped", v.id);
  });
}

/** The pro is asked to move one visit. `v` is the visit as it stands, with the request on it. */
export function emailMoveAsked(v: Visit, move: VisitMove): Promise<void> {
  return quietly("move request", async () => {
    const to = emailOf(v.cleaner_id);
    if (!to) return;
    const m = { to: visitLabel(move.to_starts_at, move.to_window), answerBy: momentLabel(moveAnswerBy(move.from_starts_at, move.to_starts_at)), note: move.note };
    await sendEmail(to, moveAskedEmail(facts(v), m), "move-asked", move.id);
  });
}

/** The household hears the pro's answer, or that none came in time. `fromWindow` is the window the visit was asked out of. */
export function emailMoveAnswered(v: Visit, move: VisitMove, outcome: "accepted" | "declined" | "lapsed", fromWindow: Visit["window"]): Promise<void> {
  return quietly("move answer", async () => {
    const to = emailOf(v.household_id);
    if (!to) return;
    const m = { from: visitLabel(move.from_starts_at, fromWindow), to: visitLabel(move.to_starts_at, move.to_window) };
    await sendEmail(to, moveAnsweredEmail(facts(v), outcome, m), "move-answered", move.id);
  });
}

/** The pro hears that a move they had not answered is no longer wanted. */
export function emailMoveWithdrawn(v: Visit, move: VisitMove): Promise<void> {
  return quietly("move withdrawal", async () => {
    const to = emailOf(v.cleaner_id);
    if (to) await sendEmail(to, moveWithdrawnEmail(facts(v), visitLabel(move.to_starts_at, move.to_window)), "move-withdrawn", move.id);
  });
}

/** A reported no-show goes to the pro, for their side of it, and to the admin, who has it on the board. */
export function emailNoShow(v: Visit): Promise<void> {
  return quietly("no-show notice", async () => {
    if (!v.no_show_reported_at || !v.no_show_money) return;
    const n = { money: v.no_show_money, note: v.no_show_note };
    const pro = emailOf(v.cleaner_id);
    if (pro) await sendEmail(pro, noShowProEmail(facts(v), n, isCover(v)), "no-show-reported", `${v.id}:pro`);
    await sendEmail(BRAND.supportEmail, noShowAdminEmail(facts(v), { ...n, visitId: v.id, paymentIntentId: v.payment_intent_id }), "no-show-reported", `${v.id}:admin`);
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
