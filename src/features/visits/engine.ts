import "server-only";
import type Stripe from "stripe";
import { lockedQuote } from "@/lib/pricing";
import { rateFor, serviceById } from "@/lib/services";
import { getPublicCleaner } from "@/features/cleaners/queries";
import {
  canChangeFreely,
  captureIsDue,
  cancellationCharge,
  datesToPlan,
  holdIsDue,
  holdMayBeTried,
  holdNeedsRenewing,
  londonDate,
  moveAnswerBy,
  noShowWindow,
  shouldRetryHold,
  visitLabel,
  visitTimes,
  VISIT_RULES,
  type Canceller,
} from "@/lib/visits";
import { BRAND } from "@/lib/brand";
import { formatPence } from "@/lib/money";
import { transaction } from "@/server/db/connection";
import { recordServerError } from "@/server/errors";
import { payments } from "@/server/payments";
import type { HoldState } from "@/features/payments/gateway";
import { findHouseholdByCustomer, findProByAccount, getHouseholdBilling, getProPayouts, saveHouseholdCard, setProPayouts } from "@/features/payments/queries";
import {
  clearHold,
  countMovesFor,
  findVisitByIntent,
  getMove,
  getVisit,
  insertMove,
  insertVisit,
  lastPlannedStart,
  listAcceptedForPlanning,
  listDueForCapture,
  listDueForHold,
  listHeldWithExpiry,
  listLapsed,
  listOpenForHousehold,
  listOpenFrom,
  listOpenMoves,
  listWaitingOnPro,
  markCancelled,
  markCompleted,
  markConfirmed,
  markNoShow,
  markSkipped,
  forgetEvent,
  hasLiveVisitAt,
  markEventSeen,
  markUnconfirmed,
  moveVisitTo,
  recordHoldAttempt,
  resolveNoShow,
  setMoveStatus,
  type NoShowMoney,
  type PlanRow,
  type Visit,
  type VisitMove,
} from "./queries";
import { emailCover, emailHoldProblem, emailMoveAnswered, emailMoveAsked, emailMoveWithdrawn, emailNoShow, emailVisitCancelled, emailVisitSkipped } from "./emails";
import { moveNowClashes, moveOptionsFor } from "./moves";
import { emailReviewAsk } from "@/features/reviews/emails";

// Every change to a visit's money goes through one lock per visit, so the payment round, a cancel button and a webhook
// never act on the same hold at once. One lock table per process is enough: Fixture runs as one Node process.
const g = globalThis as unknown as { __fixtureVisitLocks?: Map<string, Promise<unknown>>; __fixtureRound?: Promise<RoundSummary> };
const locks = (g.__fixtureVisitLocks ??= new Map());

async function withVisit<T>(visitId: string, fn: () => Promise<T>): Promise<T> {
  const prev = locks.get(visitId) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  const tail = next.catch(() => undefined);
  locks.set(visitId, tail);
  try {
    return await next;
  } finally {
    if (locks.get(visitId) === tail) locks.delete(visitId);
  }
}

/** Plans an accepted introduction's visits up to the horizon. Returns how many were added. */
function planIntroduction(intro: PlanRow, now: Date): number {
  const last = lastPlannedStart(intro.id);
  const dates = datesToPlan({
    day: intro.day,
    window: intro.window,
    frequency: intro.frequency,
    acceptedAt: new Date(intro.accepted_at),
    lastPlanned: last ? londonDate(new Date(last)) : null,
    now,
  });
  const quote = lockedQuote(intro.rate_pence, intro.fee_pence, intro.fee_visit_pence, intro.hours);
  let added = 0;
  for (const date of dates) {
    const t = visitTimes(date, intro.window, intro.hours);
    const id = insertVisit({ introductionId: intro.id, cleanerId: intro.cleaner_id, startsAt: t.startsAt, endsAt: t.endsAt, hours: intro.hours, proSharePence: quote.proSharePence, feePence: quote.feePence });
    if (id) added++;
  }
  return added;
}

/** Records what the provider says about a visit's hold. Never moves a visit back out of completed or cancelled. */
function applyHold(v: Visit, state: HoldState, now: Date): void {
  if (v.status === "completed" || v.status === "cancelled") return;
  switch (state.status) {
    case "held":
      markConfirmed(v.id, state.paymentIntentId, state.expiresAt, now);
      return;
    case "needs_authentication":
      markUnconfirmed(v.id, "authentication", state.message, state.paymentIntentId);
      return;
    case "declined":
      markUnconfirmed(v.id, "declined", state.message, state.paymentIntentId);
      return;
    case "captured":
      // Captured outside the round, from the Stripe dashboard: record it as the visit's payment.
      markCompleted(v.id, state.capturedPence, state.feePence, now);
      return;
    case "released":
      if (state.expired) markUnconfirmed(v.id, "expired", "The hold lapsed before the visit and needs placing again.", null);
      return;
  }
}

/**
 * Holds one visit's price on the household's card, if the visit is due a hold and nothing is missing.
 * The visit is confirmed only if the hold succeeds; otherwise it is left unconfirmed with the reason.
 */
export async function placeHold(visitId: string, now: Date = new Date()): Promise<Visit | null> {
  const after = await holdLocked(visitId, now);
  await emailHoldProblem(after);
  return after;
}

async function holdLocked(visitId: string, now: Date): Promise<Visit | null> {
  return withVisit(visitId, async () => {
    const v = getVisit(visitId);
    if (!v || (v.status !== "scheduled" && v.status !== "unconfirmed") || !holdIsDue(v.starts_at, now)) return v;
    const billing = getHouseholdBilling(v.household_id);
    // One pace for every caller, read under the lock: a card the bank declined is not tried again sooner than the round
    // would try it, however often a household saves the same card or anything else asks.
    if (!holdMayBeTried(v.status, v.problem, v.hold_attempted_at, billing.card?.savedAt ?? null, now)) return v;
    if (!billing.customerId || !billing.paymentMethodId) {
      markUnconfirmed(v.id, "no_card", "", null);
      return getVisit(v.id);
    }
    const payouts = getProPayouts(v.cleaner_id);
    if (payouts.status !== "enabled" || !payouts.accountId) {
      markUnconfirmed(v.id, "pro_payouts", "", null);
      return getVisit(v.id);
    }
    const pay = await payments();
    // A hold the bank stopped is still open at Stripe; release it before trying again, so only one is ever live.
    if (v.payment_intent_id) await pay.release(v.payment_intent_id, `visit-${v.id}-release-${v.hold_attempts}`);
    const attempt = v.hold_attempts + 1;
    const state = await pay.placeHold({
      amountPence: v.price_pence,
      feePence: v.fee_pence,
      customerId: billing.customerId,
      paymentMethodId: billing.paymentMethodId,
      destinationAccountId: payouts.accountId,
      description: `${serviceById(v.service).name} with ${v.cleaner_name}, ${visitLabel(v.starts_at, v.window)}`,
      metadata: { visit_id: v.id, introduction_id: v.introduction_id },
      idempotencyKey: `visit-${v.id}-hold-${attempt}`,
    });
    recordHoldAttempt(v.id, attempt, now);
    applyHold(v, state, now);
    return getVisit(v.id);
  });
}

/**
 * Takes the full price once the visit's window has closed: the pro's share to them, Fixture's fee to Fixture.
 * A paid visit is what a review rests on, so this is also where the household is asked for one (once, after the second).
 */
export async function captureVisit(visitId: string, now: Date = new Date()): Promise<Visit | null> {
  const after = await captureLocked(visitId, now);
  await emailReviewAsk(after);
  return after;
}

async function captureLocked(visitId: string, now: Date): Promise<Visit | null> {
  return withVisit(visitId, async () => {
    const v = getVisit(visitId);
    if (!v || v.status !== "confirmed" || !v.payment_intent_id || !captureIsDue(v.ends_at, now)) return v;
    const pay = await payments();
    try {
      const r = await pay.capture({ paymentIntentId: v.payment_intent_id, amountPence: v.price_pence, feePence: v.fee_pence, idempotencyKey: `visit-${v.id}-capture` });
      markCompleted(v.id, r.capturedPence, r.feePence, now);
    } catch (e) {
      // The provider's view decides: captured already, or a hold that lapsed and needs the admin.
      applyHold(v, await pay.readHold(v.payment_intent_id), now);
      if (getVisit(v.id)?.status === "confirmed") throw e;
    }
    return getVisit(v.id);
  });
}

export type CancelOutcome = { ok: true; visit: Visit } | { ok: false; error: string };

/**
 * Cancels one visit. A household under the late-cancellation window pays half the price from the hold, all of it to
 * the pro; otherwise the hold is released and nobody is charged. A pro cancelling leaves the visit for cover.
 * The other side is emailed, unless the whole arrangement is ending and gets one email of its own.
 */
export async function cancelVisit(visitId: string, by: Canceller, now: Date = new Date(), notify = true, agreedPence?: number): Promise<CancelOutcome> {
  const outcome = await cancelLocked(visitId, by, now, agreedPence);
  if (outcome.ok && notify) await emailVisitCancelled(outcome.visit);
  return outcome;
}

/** `agreedPence` is what the confirm the household pressed said cancelling costs; unset when nobody was shown a price. */
async function cancelLocked(visitId: string, by: Canceller, now: Date, agreedPence?: number): Promise<CancelOutcome> {
  return withVisit(visitId, async () => {
    const v = getVisit(visitId);
    if (!v) return { ok: false, error: "That visit does not exist." };
    if (v.status === "completed" || v.status === "cancelled") return { ok: false, error: "That visit is already closed." };
    if (new Date(v.starts_at).getTime() <= now.getTime()) return { ok: false, error: "That visit's window has opened, so it can no longer be cancelled here. Call Fixture." };
    const held = v.status === "confirmed" && Boolean(v.payment_intent_id);
    const charge = cancellationCharge(by, v.price_pence, v.starts_at, now, held);
    // The page may be older than the hold: a card saved in another tab places one, and the confirm still says nothing
    // is charged. More than was agreed to is never taken; less is fine.
    if (agreedPence !== undefined && charge.capturePence > agreedPence) {
      return { ok: false, error: `Cancelling this visit now costs ${formatPence(charge.capturePence)}, which is not what this page said when it was opened. Reload the page to see the price before you cancel.` };
    }
    const pay = await payments();
    let captured = { capturedPence: 0, feePence: 0 };
    if (v.payment_intent_id && charge.capturePence > 0) {
      captured = await pay.capture({ paymentIntentId: v.payment_intent_id, amountPence: charge.capturePence, feePence: charge.feePence, idempotencyKey: `visit-${v.id}-late-cancel` });
    } else if (v.payment_intent_id) {
      await pay.release(v.payment_intent_id, `visit-${v.id}-cancel`);
    }
    markCancelled(v.id, by, charge.late, captured.capturedPence, captured.feePence, now);
    return { ok: true, visit: getVisit(v.id)! };
  });
}

function isOpen(v: Visit): boolean {
  return v.status === "scheduled" || v.status === "confirmed" || v.status === "unconfirmed";
}

const NOT_YOURS = "That visit is not yours to change.";
const LATE = "It is now under 24 hours before the window opens, so the late-cancellation rule applies: cancelling costs half the price. Reload the page to see it.";

/**
 * A household skips one visit, 24 hours or more before its window: any hold is released, nothing is charged, and the
 * arrangement and its later visits carry on. Closer than that it is refused, never turned into a charge: the page
 * offers the late cancellation, with its price on the button. The pro is emailed.
 */
export async function skipVisit(visitId: string, householdId: string, now: Date = new Date()): Promise<CancelOutcome> {
  const outcome = await withVisit(visitId, async (): Promise<CancelOutcome> => {
    const v = getVisit(visitId);
    if (!v || v.household_id !== householdId) return { ok: false, error: NOT_YOURS };
    if (!isOpen(v)) return { ok: false, error: "That visit is already closed." };
    if (!canChangeFreely(v.starts_at, now)) return { ok: false, error: LATE };
    if (v.payment_intent_id) await (await payments()).release(v.payment_intent_id, `visit-${v.id}-skip`);
    markSkipped(v.id, now);
    return { ok: true, visit: getVisit(v.id)! };
  });
  if (outcome.ok) await emailVisitSkipped(outcome.visit);
  return outcome;
}

export type NoShowOutcome = { ok: true; visit: Visit; money: NoShowMoney } | { ok: false; error: string };

/**
 * A household says nobody came, from the window opening until 24 hours after it closes. A hold still on the card is
 * released, never captured, and the visit is closed. A visit already captured is not refunded here: it keeps its
 * payment and carries the report for the admin, who refunds in Stripe. Either way it goes on the admin board, and the
 * pro and the admin are emailed. Reporting twice changes nothing.
 */
export async function reportNoShow(visitId: string, householdId: string, note: string, now: Date = new Date()): Promise<NoShowOutcome> {
  const outcome = await withVisit(visitId, async (): Promise<NoShowOutcome> => {
    let v = getVisit(visitId);
    if (!v || v.household_id !== householdId) return { ok: false, error: NOT_YOURS };
    if (v.no_show_reported_at && v.no_show_money) return { ok: true, visit: v, money: v.no_show_money };
    const when = noShowWindow(v.starts_at, v.ends_at, now);
    if (when === "early") return { ok: false, error: "The window has not opened yet. Until it has, skip or cancel the visit instead." };
    if (when === "closed") return { ok: false, error: `It is more than 24 hours since this visit's window closed. Email ${BRAND.supportEmail} and we look into it.` };
    if (v.status === "confirmed" && v.payment_intent_id) {
      const pay = await payments();
      try {
        await pay.release(v.payment_intent_id, `visit-${v.id}-no-show`);
      } catch (e) {
        // The provider's view decides: captured from the Stripe dashboard in the meantime, or a hold that had lapsed.
        const state = await pay.readHold(v.payment_intent_id);
        if (state.status === "captured") applyHold(v, state, now);
        else if (state.status !== "released") throw e;
        v = getVisit(v.id)!;
      }
    }
    if (v.status === "completed") markNoShow(v.id, "captured", note, now);
    else if (v.status === "confirmed" || (v.status === "unconfirmed" && v.problem === "expired")) markNoShow(v.id, "released", note, now);
    else if (v.status === "cancelled") return { ok: false, error: "That visit was cancelled, so nobody was due to come." };
    else return { ok: false, error: "That visit was never confirmed, so nobody was due to come and nothing was held." };
    const after = getVisit(v.id)!;
    return { ok: true, visit: after, money: after.no_show_money ?? "released" };
  });
  if (outcome.ok) await emailNoShow(outcome.visit);
  return outcome;
}

/** The admin has dealt with a reported no-show, so it leaves the board. */
export async function clearNoShow(visitId: string, now: Date = new Date()): Promise<boolean> {
  return withVisit(visitId, async () => resolveNoShow(visitId, now));
}

export type MoveOutcome = { ok: true; visit: Visit } | { ok: false; error: string };

/**
 * A household asks to move one visit to another window of its week. Nothing moves yet: the pro's profile lists the
 * windows they are free as a rule, not what they have agreed to, so every booking on Fixture is the pro's yes, and so
 * is this. The window must still be one moveOptionsFor offers. The pro is emailed.
 */
export async function askMove(visitId: string, householdId: string, toStartsAt: string, note: string, now: Date = new Date()): Promise<MoveOutcome> {
  const outcome = await withVisit(visitId, async (): Promise<{ ok: true; visit: Visit; move: VisitMove } | { ok: false; error: string }> => {
    const v = getVisit(visitId);
    if (!v || v.household_id !== householdId) return { ok: false, error: NOT_YOURS };
    if (!isOpen(v)) return { ok: false, error: "That visit is already closed." };
    if (v.cover_for) return { ok: false, error: "A visit someone is covering is arranged by Fixture. Call us to move it." };
    if (!canChangeFreely(v.starts_at, now)) return { ok: false, error: LATE };
    if (v.move_id) return { ok: false, error: "You have already asked to move this visit. Take that request back first." };
    // Every ask emails the pro. Asking and taking back in a loop would fill their inbox, so one visit gets a few asks.
    if (countMovesFor(v.id) >= VISIT_RULES.maxMoveRequests) {
      return { ok: false, error: `You have asked to move this visit ${VISIT_RULES.maxMoveRequests} times. Ring ${v.cleaner_name.split(" ")[0]} to agree a time instead.` };
    }
    const to = moveOptionsFor(v, now).find((o) => o.startsAt === toStartsAt);
    if (!to) return { ok: false, error: "That window is no longer free. Pick another." };
    const id = insertMove({ visitId: v.id, fromStartsAt: v.starts_at, toStartsAt: to.startsAt, toEndsAt: to.endsAt, toWindow: to.window, note, at: now });
    const move = id ? getMove(id) : null;
    if (!move) return { ok: false, error: "That request could not be saved. Try again." };
    return { ok: true, visit: getVisit(v.id)!, move };
  });
  if (!outcome.ok) return outcome;
  await emailMoveAsked(outcome.visit, outcome.move);
  return { ok: true, visit: outcome.visit };
}

/**
 * The pro's yes or no to a move. Yes puts the visit in the new window at the same price, with its hold untouched: the
 * payment round places one that is now due and replaces one that would lapse before the new window closes. No leaves
 * it where it was. An answer after the time to answer has passed is refused. The household is emailed.
 */
export async function answerMove(moveId: string, proId: string, accept: boolean, now: Date = new Date()): Promise<MoveOutcome> {
  const asked = getMove(moveId);
  if (!asked) return { ok: false, error: "That request does not exist." };
  // What the household is told once the lock is let go: the answer, or that the time for one ran out.
  type Told = { move: VisitMove; answer: "accepted" | "declined" | "lapsed"; fromWindow: Visit["window"] };
  const { result, told } = await withVisit(asked.visit_id, async (): Promise<{ result: MoveOutcome; told: Told | null }> => {
    const refuse = (error: string, told: Told | null = null) => ({ result: { ok: false as const, error }, told });
    const move = getMove(moveId);
    const v = getVisit(asked.visit_id);
    if (!move || !v || v.cleaner_id !== proId) return refuse("That request is not yours to answer.");
    if (move.status !== "requested") return refuse("That request has already been answered or taken back.");
    if (!isOpen(v)) {
      setMoveStatus(move.id, "withdrawn", now);
      return refuse("That visit is no longer on, so there is nothing to move.");
    }
    if (now.getTime() > moveAnswerBy(v.starts_at, move.to_starts_at).getTime()) {
      setMoveStatus(move.id, "lapsed", now);
      return refuse("The time to answer has passed, so the visit stays where it was.", { move, answer: "lapsed", fromWindow: v.window });
    }
    if (!accept) {
      setMoveStatus(move.id, "declined", now);
      return { result: { ok: true, visit: v }, told: { move, answer: "declined", fromWindow: v.window } };
    }
    if (moveNowClashes(v, { startsAt: move.to_starts_at, endsAt: move.to_ends_at, window: move.to_window })) {
      return refuse("You now have another visit in that window. Decline this move, or free the window first.");
    }
    // Together or not at all: a visit moved with its request still open would be offered for an answer a second time.
    const placed = transaction(() => {
      if (!moveVisitTo(v.id, move.to_starts_at, move.to_ends_at, move.to_window)) return false;
      setMoveStatus(move.id, "accepted", now);
      return true;
    });
    if (!placed) return refuse("The visit could not be moved there. Decline, and ask the household to pick another window.");
    return { result: { ok: true, visit: getVisit(v.id)! }, told: { move, answer: "accepted", fromWindow: v.window } };
  });
  if (told) {
    const moved = getVisit(asked.visit_id);
    // Moved nearer, the visit may be inside the hold window already: hold it now rather than at the next round.
    if (moved && told.answer === "accepted" && moved.status === "scheduled" && holdIsDue(moved.starts_at, now)) {
      await placeHold(moved.id, now).catch((e) => console.error(`[payments] hold after moving visit ${moved.id} failed:`, e));
    }
    const after = getVisit(asked.visit_id);
    if (after) await emailMoveAnswered(after, told.move, told.answer, told.fromWindow);
  }
  return result;
}

/** The household takes back a move the pro has not answered. The pro is emailed. */
export async function withdrawMove(moveId: string, householdId: string, now: Date = new Date()): Promise<MoveOutcome> {
  const asked = getMove(moveId);
  if (!asked) return { ok: false, error: "That request does not exist." };
  const outcome = await withVisit(asked.visit_id, async (): Promise<{ ok: true; visit: Visit; move: VisitMove } | { ok: false; error: string }> => {
    const move = getMove(moveId);
    const v = getVisit(asked.visit_id);
    if (!move || !v || v.household_id !== householdId) return { ok: false, error: NOT_YOURS };
    if (move.status !== "requested") return { ok: false, error: "That request has already been answered." };
    setMoveStatus(move.id, "withdrawn", now);
    return { ok: true, visit: getVisit(v.id)!, move };
  });
  if (!outcome.ok) return outcome;
  await emailMoveWithdrawn(outcome.visit, outcome.move);
  return { ok: true, visit: outcome.visit };
}

/** A move the pro did not answer in time: it lapses, the visit stays put, and the household is told. */
async function lapseMove(m: VisitMove, now: Date): Promise<void> {
  const lapsed = await withVisit(m.visit_id, async () => {
    if (getMove(m.id)?.status !== "requested") return false;
    setMoveStatus(m.id, "lapsed", now);
    return true;
  });
  const v = lapsed ? getVisit(m.visit_id) : null;
  if (v) await emailMoveAnswered(v, m, "lapsed", v.window);
}

/** After the household confirmed a stopped hold with their bank on the page, reads where it stands. */
export async function refreshHold(visitId: string, now: Date = new Date()): Promise<Visit | null> {
  const after = await withVisit(visitId, async () => {
    const v = getVisit(visitId);
    if (!v?.payment_intent_id) return v;
    applyHold(v, await (await payments()).readHold(v.payment_intent_id), now);
    return getVisit(v.id);
  });
  await emailHoldProblem(after);
  // A hold captured from the Stripe dashboard is recorded here, not by the round.
  await emailReviewAsk(after);
  return after;
}

/**
 * Gives a visit its pro cancelled to another pro, at the price the household agreed: the cover pro gets the same share.
 * The cover visit is held like any other, so it is confirmed only if the household's card takes the hold.
 */
export async function assignCover(visitId: string, coverProId: string, now: Date = new Date()): Promise<{ ok: true; coverId: string } | { ok: false; error: string }> {
  const v = getVisit(visitId);
  if (!v || v.status !== "cancelled" || v.cancelled_by !== "pro") return { ok: false, error: "Only a visit its pro cancelled can be covered." };
  // Cover is given to the visit the arrangement planned, never to a cover visit: when a cover pro cancels, the visit
  // they covered is uncovered again and is the one to give. One slot never gets two live visits, or two charges.
  if (v.cover_for) return { ok: false, error: "That is a cover visit. Give cover to the visit it covered." };
  if (v.intro_status !== "accepted") return { ok: false, error: "That arrangement has ended." };
  if (v.cover_called_off) return { ok: false, error: "The household called off the cover for that visit, so nobody is wanted for it." };
  if (new Date(v.starts_at).getTime() <= now.getTime()) return { ok: false, error: "That visit's window has opened." };
  if (v.covered_by || hasLiveVisitAt(v.introduction_id, v.starts_at)) return { ok: false, error: "Someone already covers that visit." };
  if (coverProId === v.cleaner_id) return { ok: false, error: "The pro who cancelled cannot cover their own visit." };
  const pro = getPublicCleaner(coverProId);
  if (!pro || rateFor(pro.services, v.service) === undefined) return { ok: false, error: "That pro is not approved for this service." };
  const id = insertVisit({ introductionId: v.introduction_id, cleanerId: coverProId, coverFor: v.id, startsAt: v.starts_at, endsAt: v.ends_at, hours: v.hours, proSharePence: v.pro_share_pence, feePence: v.fee_pence });
  if (!id) return { ok: false, error: "That cover could not be saved." };
  if (holdIsDue(v.starts_at, now)) await placeHold(id, now);
  const cover = getVisit(id);
  if (cover) await emailCover(cover, v);
  return { ok: true, coverId: id };
}

/** Plans an introduction's visits as the pro accepts, and holds any that are already inside the hold window. */
export async function startVisits(introductionId: string, now: Date = new Date()): Promise<void> {
  for (const intro of listAcceptedForPlanning(introductionId)) planIntroduction(intro, now);
  for (const v of listOpenFrom(introductionId, now)) if (v.status === "scheduled" && holdIsDue(v.starts_at, now)) await placeHold(v.id, now);
}

/** Cancels every visit still to come when an introduction ends, each under the same rules as a single cancel. */
export async function stopVisits(introductionId: string, by: Canceller, now: Date = new Date()): Promise<void> {
  for (const v of listOpenFrom(introductionId, now)) await cancelVisit(v.id, by, now, false);
}

/** A new card can confirm visits the old one could not: tries every one inside the hold window. */
export async function retryForHousehold(householdId: string, now: Date = new Date()): Promise<void> {
  for (const v of listOpenForHousehold(householdId, now)) if (holdIsDue(v.starts_at, now)) await placeHold(v.id, now);
}

/** A pro whose payouts were just switched on: their waiting visits can be held now. */
export async function retryForPro(proId: string, now: Date = new Date()): Promise<void> {
  for (const v of listWaitingOnPro(proId, now)) if (holdIsDue(v.starts_at, now)) await placeHold(v.id, now);
}

export type RoundSummary = { at: string; planned: number; held: number; unconfirmed: number; captured: number; renewed: number; lapsed: number; failed: number };

/**
 * The payment round, run every few minutes by src/instrumentation.ts and on demand from the admin board:
 * plan visits ahead, capture the ones that happened, renew holds that would lapse, hold the ones coming up, close
 * the ones whose window opened without a hold, and lapse the moves a pro did not answer in time. One failure is logged
 * and counted; the round carries on.
 */
export async function runPaymentRound(now: Date = new Date()): Promise<RoundSummary> {
  // Two rounds at once would only queue on the same locks; the second waits for the first instead.
  if (g.__fixtureRound) return g.__fixtureRound;
  g.__fixtureRound = (async () => {
    const s: RoundSummary = { at: now.toISOString(), planned: 0, held: 0, unconfirmed: 0, captured: 0, renewed: 0, lapsed: 0, failed: 0 };
    const attempt = async (what: string, id: string, fn: () => Promise<void>) => {
      try {
        await fn();
      } catch (e) {
        s.failed++;
        console.error(`[payments] ${what} failed for visit ${id}:`, e);
        // The visit's id stays in the server log: the list on /admin/health groups the same failure across visits.
        recordServerError(e, { source: "job", route: `payment round: ${what}` });
      }
    };
    for (const intro of listAcceptedForPlanning()) s.planned += planIntroduction(intro, now);
    for (const v of listDueForCapture(now)) {
      await attempt("capture", v.id, async () => {
        if ((await captureVisit(v.id, now))?.status === "completed") s.captured++;
      });
    }
    for (const v of listHeldWithExpiry()) {
      if (!holdNeedsRenewing(v.hold_expires_at, v.ends_at, now) || !v.payment_intent_id) continue;
      await attempt("renew", v.id, async () => {
        await withVisit(v.id, async () => {
          const fresh = getVisit(v.id);
          if (fresh?.status !== "confirmed" || !fresh.payment_intent_id) return;
          // Read again under the lock: a move accepted since the list was made changes when the visit ends, and with it
          // whether the hold lasts long enough.
          if (!holdNeedsRenewing(fresh.hold_expires_at, fresh.ends_at, now)) return;
          await (await payments()).release(fresh.payment_intent_id, `visit-${fresh.id}-renew-${fresh.hold_attempts}`);
          clearHold(fresh.id);
          s.renewed++;
        });
      });
    }
    for (const v of listDueForHold(now)) {
      const billing = getHouseholdBilling(v.household_id);
      if (v.status === "unconfirmed" && !shouldRetryHold(v.problem, v.hold_attempted_at, billing.card?.savedAt ?? null, now)) continue;
      await attempt("hold", v.id, async () => {
        const after = await placeHold(v.id, now);
        if (after?.status === "confirmed") s.held++;
        else if (after?.status === "unconfirmed") s.unconfirmed++;
      });
    }
    for (const v of listLapsed(now)) {
      await attempt("close", v.id, async () => {
        await withVisit(v.id, async () => {
          const fresh = getVisit(v.id);
          if (!fresh || (fresh.status !== "scheduled" && fresh.status !== "unconfirmed")) return;
          if (fresh.payment_intent_id) await (await payments()).release(fresh.payment_intent_id, `visit-${fresh.id}-lapse`);
          markCancelled(fresh.id, "fixture", false, 0, 0, now);
          s.lapsed++;
        });
      });
    }
    for (const m of listOpenMoves()) {
      // Measured from where the visit is now, as the page and the pro's answer measure it.
      const visit = getVisit(m.visit_id);
      if (!visit || now.getTime() <= moveAnswerBy(visit.starts_at, m.to_starts_at).getTime()) continue;
      await attempt("lapsing a move", m.visit_id, () => lapseMove(m, now));
    }
    return s;
  })();
  try {
    return await g.__fixtureRound;
  } finally {
    g.__fixtureRound = undefined;
  }
}

/**
 * One verified Stripe event. Payment events re-read the hold from Stripe rather than trusting the event's copy, because
 * events can arrive late and out of order. Each event is handled once.
 */
export async function handleStripeEvent(event: Stripe.Event, now: Date = new Date()): Promise<"handled" | "duplicate" | "ignored"> {
  if (!markEventSeen(event.id, event.type)) return "duplicate";
  try {
    return await applyStripeEvent(event, now);
  } catch (e) {
    // The route answers 500 and Stripe sends the event again. Left marked as seen, that retry would be dropped.
    forgetEvent(event.id);
    throw e;
  }
}

async function applyStripeEvent(event: Stripe.Event, now: Date): Promise<"handled" | "ignored"> {
  switch (event.type) {
    case "payment_intent.amount_capturable_updated":
    case "payment_intent.succeeded":
    case "payment_intent.canceled":
    case "payment_intent.payment_failed":
    case "payment_intent.requires_action": {
      const pi = event.data.object;
      const v = findVisitByIntent(pi.id);
      if (!v) return "ignored";
      await refreshHold(v.id, now);
      return "handled";
    }
    case "setup_intent.succeeded": {
      // The card was confirmed in the browser but the booking did not finish saving it, say a closed tab.
      const si = event.data.object;
      const customer = typeof si.customer === "string" ? si.customer : si.customer?.id;
      const householdId = customer ? findHouseholdByCustomer(customer) : null;
      if (!householdId || !customer || getHouseholdBilling(householdId).card) return "ignored";
      const result = await (await payments()).completeSetup(si.id, customer);
      if (!result.ok) return "ignored";
      saveHouseholdCard(householdId, result.card);
      await retryForHousehold(householdId, now);
      return "handled";
    }
    case "account.updated": {
      const account = event.data.object;
      const proId = findProByAccount(account.id);
      if (!proId) return "ignored";
      const status = account.charges_enabled && account.payouts_enabled ? "enabled" : account.details_submitted ? "restricted" : "onboarding";
      const before = getProPayouts(proId).status;
      setProPayouts(proId, account.id, status);
      if (status === "enabled" && before !== "enabled") await retryForPro(proId, now);
      return "handled";
    }
    default:
      return "ignored";
  }
}
