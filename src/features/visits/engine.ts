import "server-only";
import type Stripe from "stripe";
import { lockedQuote } from "@/lib/pricing";
import { rateFor, serviceById } from "@/lib/services";
import { getPublicCleaner } from "@/features/cleaners/queries";
import {
  captureIsDue,
  cancellationCharge,
  datesToPlan,
  holdIsDue,
  holdNeedsRenewing,
  londonDate,
  shouldRetryHold,
  visitLabel,
  visitTimes,
  type Canceller,
} from "@/lib/visits";
import { payments } from "@/server/payments";
import type { HoldState } from "@/features/payments/gateway";
import { findHouseholdByCustomer, findProByAccount, getHouseholdBilling, getProPayouts, saveHouseholdCard, setProPayouts } from "@/features/payments/queries";
import {
  clearHold,
  findVisitByIntent,
  getVisit,
  insertVisit,
  lastPlannedStart,
  listAcceptedForPlanning,
  listDueForCapture,
  listDueForHold,
  listHeldWithExpiry,
  listLapsed,
  listOpenForHousehold,
  listOpenFrom,
  listWaitingOnPro,
  markCancelled,
  markCompleted,
  markConfirmed,
  forgetEvent,
  markEventSeen,
  markUnconfirmed,
  recordHoldAttempt,
  type PlanRow,
  type Visit,
} from "./queries";
import { emailCover, emailHoldProblem, emailVisitCancelled } from "./emails";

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

/** Takes the full price once the visit's window has closed: the pro's share to them, Fixture's fee to Fixture. */
export async function captureVisit(visitId: string, now: Date = new Date()): Promise<Visit | null> {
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
export async function cancelVisit(visitId: string, by: Canceller, now: Date = new Date(), notify = true): Promise<CancelOutcome> {
  const outcome = await cancelLocked(visitId, by, now);
  if (outcome.ok && notify) await emailVisitCancelled(outcome.visit);
  return outcome;
}

async function cancelLocked(visitId: string, by: Canceller, now: Date): Promise<CancelOutcome> {
  return withVisit(visitId, async () => {
    const v = getVisit(visitId);
    if (!v) return { ok: false, error: "That visit does not exist." };
    if (v.status === "completed" || v.status === "cancelled") return { ok: false, error: "That visit is already closed." };
    if (new Date(v.starts_at).getTime() <= now.getTime()) return { ok: false, error: "That visit's window has opened, so it can no longer be cancelled here. Call Fixture." };
    const held = v.status === "confirmed" && Boolean(v.payment_intent_id);
    const charge = cancellationCharge(by, v.price_pence, v.starts_at, now, held);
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

/** After the household confirmed a stopped hold with their bank on the page, reads where it stands. */
export async function refreshHold(visitId: string, now: Date = new Date()): Promise<Visit | null> {
  const after = await withVisit(visitId, async () => {
    const v = getVisit(visitId);
    if (!v?.payment_intent_id) return v;
    applyHold(v, await (await payments()).readHold(v.payment_intent_id), now);
    return getVisit(v.id);
  });
  await emailHoldProblem(after);
  return after;
}

/**
 * Gives a visit its pro cancelled to another pro, at the price the household agreed: the cover pro gets the same share.
 * The cover visit is held like any other, so it is confirmed only if the household's card takes the hold.
 */
export async function assignCover(visitId: string, coverProId: string, now: Date = new Date()): Promise<{ ok: true; coverId: string } | { ok: false; error: string }> {
  const v = getVisit(visitId);
  if (!v || v.status !== "cancelled" || v.cancelled_by !== "pro") return { ok: false, error: "Only a visit its pro cancelled can be covered." };
  if (v.covered_by) return { ok: false, error: "Someone already covers that visit." };
  if (new Date(v.starts_at).getTime() <= now.getTime()) return { ok: false, error: "That visit's window has opened." };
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
 * plan visits ahead, capture the ones that happened, renew holds that would lapse, hold the ones coming up, and close
 * the ones whose window opened without a hold. One failure is logged and counted; the round carries on.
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
