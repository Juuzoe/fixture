"use server";

import { redirect } from "next/navigation";
import { requireAuth, type SessionUser } from "@/server/auth/session";
import { payments, paymentsDouble } from "@/server/payments";
import { allow } from "@/server/rate-limit";
import type { Canceller } from "@/lib/visits";
import { getHouseholdBilling } from "@/features/payments/queries";
import { answerMove, askMove, assignCover, cancelVisit, clearNoShow, refreshHold, reportNoShow, runPaymentRound, skipVisit, withdrawMove } from "./engine";
import { getVisit, type Visit } from "./queries";
import { MoveSchema, NoShowSchema } from "./schema";

export type VisitActionState = { error?: string };

/** Which side of the visit this user is on, or null when it is not theirs. */
function sideOf(user: SessionUser, v: Visit): Canceller | null {
  if (user.role === "admin") return "fixture";
  if (user.role === "household") return v.household_id === user.id ? "household" : null;
  return v.cleaner_id === user.id ? "pro" : null;
}

/** Where each side sees the visit: the introduction, or for a pro covering someone else's, their home. */
function backTo(user: SessionUser, v: Visit): string {
  if (user.role === "admin") return `/admin/visits/${v.id}`;
  if (user.role === "cleaner" && v.intro_cleaner_id !== user.id) return "/home";
  return `/introductions/${v.introduction_id}`;
}

/**
 * Each of a household's and a pro's changes to a visit emails the other side, so they are counted per account before
 * anything is looked up: guessing at other people's visits runs out as fast as changing one's own does. Thirty an hour
 * is far more than a person with a diary needs. The admin is not counted.
 */
function tooMany(user: SessionUser): VisitActionState | null {
  if (user.role === "admin" || allow("visit-change", user.id, 30, 60 * 60 * 1000)) return null;
  return { error: "That is a lot of changes in an hour. Try again later, or ring to sort it out." };
}

export async function cancelVisitAction(_prev: VisitActionState, formData: FormData): Promise<VisitActionState> {
  const user = await requireAuth("household", "cleaner", "admin");
  const limited = tooMany(user);
  if (limited) return limited;
  const v = getVisit(String(formData.get("visitId") ?? ""));
  const by = v ? sideOf(user, v) : null;
  if (!v || !by) return { error: "That visit is not yours to cancel." };
  // What the confirm said this costs. A household is never charged more than the page it pressed told it.
  const agreed = Number(formData.get("agreedPence") ?? Number.NaN);
  const outcome = await cancelVisit(v.id, by, new Date(), true, by === "household" && Number.isInteger(agreed) && agreed >= 0 ? agreed : undefined);
  if (!outcome.ok) return { error: outcome.error };
  redirect(`${backTo(user, v)}?cancelled=${v.id}`);
}

/** A household skips one visit, 24 hours or more before it. Closer than that the engine refuses and the page offers the late cancellation. */
export async function skipVisitAction(_prev: VisitActionState, formData: FormData): Promise<VisitActionState> {
  const user = await requireAuth("household");
  const limited = tooMany(user);
  if (limited) return limited;
  const v = getVisit(String(formData.get("visitId") ?? ""));
  if (!v || v.household_id !== user.id) return { error: "That visit is not yours to skip." };
  const outcome = await skipVisit(v.id, user.id);
  if (!outcome.ok) return { error: outcome.error };
  redirect(`/introductions/${v.introduction_id}?skipped=${v.id}`);
}

/** A household asks its pro to move one visit to another window of the same week. The pro answers. */
export async function askMoveAction(_prev: VisitActionState, formData: FormData): Promise<VisitActionState> {
  const user = await requireAuth("household");
  const limited = tooMany(user);
  if (limited) return limited;
  const parsed = MoveSchema.safeParse({ visitId: formData.get("visitId") ?? "", to: formData.get("to") ?? "", note: formData.get("note") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Pick a window." };
  const v = getVisit(parsed.data.visitId);
  if (!v || v.household_id !== user.id) return { error: "That visit is not yours to move." };
  const outcome = await askMove(v.id, user.id, parsed.data.to, parsed.data.note);
  if (!outcome.ok) return { error: outcome.error };
  redirect(`/introductions/${v.introduction_id}?moveAsked=${v.id}`);
}

/** The household takes back a move its pro has not answered. */
export async function withdrawMoveAction(_prev: VisitActionState, formData: FormData): Promise<VisitActionState> {
  const user = await requireAuth("household");
  const limited = tooMany(user);
  if (limited) return limited;
  const v = getVisit(String(formData.get("visitId") ?? ""));
  if (!v || v.household_id !== user.id || !v.move_id) return { error: "There is no request of yours to take back on that visit." };
  const outcome = await withdrawMove(v.move_id, user.id);
  if (!outcome.ok) return { error: outcome.error };
  redirect(`/introductions/${v.introduction_id}?moveWithdrawn=${v.id}`);
}

/** The pro's yes or no to a move. Only the pro who does that visit can answer. */
export async function answerMoveAction(_prev: VisitActionState, formData: FormData): Promise<VisitActionState> {
  const user = await requireAuth("cleaner");
  const limited = tooMany(user);
  if (limited) return limited;
  const decision = String(formData.get("decision") ?? "");
  const v = getVisit(String(formData.get("visitId") ?? ""));
  if (!v || v.cleaner_id !== user.id || !v.move_id) return { error: "There is no request for you to answer on that visit." };
  if (decision !== "accept" && decision !== "decline") return { error: "Choose accept or decline." };
  // The answer is to the request the pro was looking at. If the household has taken that one back and asked for another
  // window since, a yes pressed on the old page must not move the visit somewhere the pro never saw.
  const shown = String(formData.get("moveId") ?? "");
  if (shown !== v.move_id) return { error: "The household changed this request after this page was opened. Reload the page to see what they are asking for now." };
  const outcome = await answerMove(v.move_id, user.id, decision === "accept");
  if (!outcome.ok) return { error: outcome.error };
  redirect(`/introductions/${v.introduction_id}?${decision === "accept" ? "moved" : "moveDeclined"}=${v.id}`);
}

/** A household says nobody came. The hold is released, or a visit already charged is flagged for the admin. */
export async function reportNoShowAction(_prev: VisitActionState, formData: FormData): Promise<VisitActionState> {
  const user = await requireAuth("household");
  const limited = tooMany(user);
  if (limited) return limited;
  const parsed = NoShowSchema.safeParse({ visitId: formData.get("visitId") ?? "", note: formData.get("note") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "That report could not be read." };
  const v = getVisit(parsed.data.visitId);
  if (!v || v.household_id !== user.id) return { error: "That visit is not yours to report." };
  const outcome = await reportNoShow(v.id, user.id, parsed.data.note);
  if (!outcome.ok) return { error: outcome.error };
  redirect(`/introductions/${v.introduction_id}?reported=${v.id}`);
}

/** The admin has dealt with a reported no-show: it leaves the board. */
export async function clearNoShowAction(formData: FormData): Promise<void> {
  await requireAuth("admin");
  const visitId = String(formData.get("visitId") ?? "");
  if (!getVisit(visitId)) throw new Error("No such visit");
  await clearNoShow(visitId);
  redirect(`/admin/visits/${visitId}?cleared=1`);
}

/** Stripe only: what the page needs to ask the household's bank to confirm a stopped hold. */
export async function holdConfirmation(visitId: string): Promise<{ clientSecret: string; paymentMethodId: string } | { error: string }> {
  const user = await requireAuth("household");
  // A Stripe request each time, on the platform's account: paced like every other change to a visit.
  const limited = tooMany(user);
  if (limited?.error) return { error: limited.error };
  const v = getVisit(visitId);
  if (!v || v.household_id !== user.id || !v.payment_intent_id) return { error: "That visit has no hold waiting for you." };
  const pm = getHouseholdBilling(user.id).paymentMethodId;
  if (!pm) return { error: "Save a card first." };
  return { clientSecret: await (await payments()).holdClientSecret(v.payment_intent_id), paymentMethodId: pm };
}

/** After the household confirmed with their bank: read the hold back. With the double, this is the bank's confirm too. */
export async function confirmHoldAction(_prev: VisitActionState, formData: FormData): Promise<VisitActionState> {
  const user = await requireAuth("household");
  const limited = tooMany(user);
  if (limited) return limited;
  const v = getVisit(String(formData.get("visitId") ?? ""));
  if (!v || v.household_id !== user.id || !v.payment_intent_id) return { error: "That visit has no hold waiting for you." };
  const double = await paymentsDouble();
  if (double) await double.authenticateHold(v.payment_intent_id);
  const after = await refreshHold(v.id);
  if (after?.status !== "confirmed") return { error: after?.problem_detail || "The bank did not confirm the hold. Try again, or save a different card on Your details." };
  redirect(`/introductions/${v.introduction_id}?confirmed=${v.id}`);
}

/** The admin runs the payment round now instead of waiting for the next one. */
export async function runPaymentRoundNow(): Promise<void> {
  await requireAuth("admin");
  const s = await runPaymentRound();
  const q = new URLSearchParams({ round: "1", held: String(s.held), captured: String(s.captured), unconfirmed: String(s.unconfirmed), planned: String(s.planned), lapsed: String(s.lapsed), renewed: String(s.renewed), failed: String(s.failed) });
  redirect(`/admin/board?${q}`);
}

export async function assignCoverAction(_prev: VisitActionState, formData: FormData): Promise<VisitActionState> {
  await requireAuth("admin");
  const visitId = String(formData.get("visitId") ?? "");
  const outcome = await assignCover(visitId, String(formData.get("cleanerId") ?? ""));
  if (!outcome.ok) return { error: outcome.error };
  redirect(`/admin/visits/${outcome.coverId}?covering=1`);
}
