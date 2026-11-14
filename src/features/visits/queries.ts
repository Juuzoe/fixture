import "server-only";
import { all, one, run } from "@/server/db/connection";
import { newId, nowIso } from "@/lib/ids";
import type { ServiceId } from "@/lib/services";
import type { Day, Frequency, Window } from "@/lib/slots";
import { VISIT_RULES, type Canceller, type HoldProblem } from "@/lib/visits";

export type VisitStatus = "scheduled" | "confirmed" | "unconfirmed" | "completed" | "cancelled";

export type Visit = {
  id: string;
  introduction_id: string;
  cleaner_id: string;
  cover_for: string | null;
  starts_at: string;
  ends_at: string;
  hours: number;
  pro_share_pence: number;
  fee_pence: number;
  price_pence: number;
  status: VisitStatus;
  problem: HoldProblem | null;
  problem_detail: string;
  payment_intent_id: string | null;
  hold_expires_at: string | null;
  hold_attempts: number;
  hold_attempted_at: string | null;
  held_at: string | null;
  captured_pence: number;
  fee_captured_pence: number;
  captured_at: string | null;
  cancelled_by: Canceller | null;
  cancelled_late: number;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
  household_id: string;
  service: ServiceId;
  window: Window;
  intro_cleaner_id: string;
  intro_status: string;
  household_name: string;
  household_phone: string;
  household_district: string;
  household_postcode: string;
  household_address_line: string;
  cleaner_name: string;
  cleaner_phone: string;
  /** Set on a visit its pro cancelled: the cover visit that replaced it, if one is live. */
  covered_by: string | null;
};

const SELECT = `SELECT v.*, i.household_id, i.service, i.window, i.cleaner_id AS intro_cleaner_id, i.status AS intro_status,
    hu.name AS household_name, hu.phone AS household_phone, hp.district AS household_district, hp.postcode AS household_postcode,
    hp.address_line AS household_address_line, cu.name AS cleaner_name, cu.phone AS cleaner_phone,
    (SELECT c.id FROM visits c WHERE c.cover_for = v.id AND c.status != 'cancelled' LIMIT 1) AS covered_by
  FROM visits v
  JOIN introductions i ON i.id = v.introduction_id
  JOIN users hu ON hu.id = i.household_id
  JOIN household_profiles hp ON hp.user_id = i.household_id
  JOIN users cu ON cu.id = v.cleaner_id`;

const OPEN = "('scheduled', 'confirmed', 'unconfirmed')";

export function getVisit(id: string): Visit | null {
  return one<Visit>(`${SELECT} WHERE v.id = ?`, id) ?? null;
}

export function findVisitByIntent(paymentIntentId: string): Visit | null {
  return one<Visit>(`${SELECT} WHERE v.payment_intent_id = ?`, paymentIntentId) ?? null;
}

export function listVisitsForIntroduction(introductionId: string): Visit[] {
  return all<Visit>(`${SELECT} WHERE v.introduction_id = ? ORDER BY v.starts_at, v.cover_for IS NOT NULL`, introductionId);
}

/** The visits a pro is down to do from now, across their introductions and the covers they took. */
export function listUpcomingForCleaner(cleanerId: string, now: Date, days = 14): Visit[] {
  const until = new Date(now.getTime() + days * 86_400_000).toISOString();
  return all<Visit>(`${SELECT} WHERE v.cleaner_id = ? AND v.status IN ${OPEN} AND v.ends_at > ? AND v.starts_at <= ? ORDER BY v.starts_at`, cleanerId, now.toISOString(), until);
}

/** A household's visits inside the hold window that are not confirmed: the ones it can fix. */
export function listUnconfirmedForHousehold(householdId: string, now: Date): Visit[] {
  const until = new Date(now.getTime() + VISIT_RULES.holdLeadDays * 86_400_000).toISOString();
  return all<Visit>(`${SELECT} WHERE i.household_id = ? AND v.status = 'unconfirmed' AND v.starts_at > ? AND v.starts_at <= ? ORDER BY v.starts_at`, householdId, now.toISOString(), until);
}

/** The admin's list: holds that failed inside the hold window, and visits a pro cancelled that nobody covers yet. */
export function listNeedingFixture(now: Date, limit = 20): Visit[] {
  const until = new Date(now.getTime() + VISIT_RULES.holdLeadDays * 86_400_000).toISOString();
  return all<Visit>(
    `${SELECT} WHERE v.starts_at > ? AND (
       (v.status = 'unconfirmed' AND v.starts_at <= ?)
       OR (v.status = 'cancelled' AND v.cancelled_by = 'pro' AND NOT EXISTS (SELECT 1 FROM visits c WHERE c.cover_for = v.id AND c.status != 'cancelled'))
     ) ORDER BY v.starts_at LIMIT ?`,
    now.toISOString(),
    until,
    limit,
  );
}

export type PlanRow = { id: string; day: Day; window: Window; frequency: Frequency; hours: number; rate_pence: number; fee_pence: number; fee_visit_pence: number; cleaner_id: string; accepted_at: string };

export function listAcceptedForPlanning(introductionId?: string): PlanRow[] {
  const where = introductionId ? "AND id = ?" : "";
  return all<PlanRow>(
    `SELECT id, day, window, frequency, hours, rate_pence, fee_pence, fee_visit_pence, cleaner_id, COALESCE(decided_at, updated_at) AS accepted_at
       FROM introductions WHERE status = 'accepted' ${where}`,
    ...(introductionId ? [introductionId] : []),
  );
}

/** The start of the last visit planned for an introduction, not counting covers. */
export function lastPlannedStart(introductionId: string): string | null {
  return one<{ s: string | null }>("SELECT MAX(starts_at) AS s FROM visits WHERE introduction_id = ? AND cover_for IS NULL", introductionId)?.s ?? null;
}

export function insertVisit(input: {
  introductionId: string;
  cleanerId: string;
  coverFor?: string;
  startsAt: string;
  endsAt: string;
  hours: number;
  proSharePence: number;
  feePence: number;
}): string | null {
  const id = newId();
  const now = nowIso();
  const r = run(
    `INSERT OR IGNORE INTO visits (id, introduction_id, cleaner_id, cover_for, starts_at, ends_at, hours, pro_share_pence, fee_pence, price_pence, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?)`,
    id,
    input.introductionId,
    input.cleanerId,
    input.coverFor ?? null,
    input.startsAt,
    input.endsAt,
    input.hours,
    input.proSharePence,
    input.feePence,
    input.proSharePence + input.feePence,
    now,
    now,
  );
  return Number(r.changes) > 0 ? id : null;
}

export function listDueForCapture(now: Date): Visit[] {
  return all<Visit>(`${SELECT} WHERE v.status = 'confirmed' AND v.ends_at <= ? ORDER BY v.ends_at`, now.toISOString());
}

/** Visits inside the hold window without a live hold. The round decides which to try again (shouldRetryHold). */
export function listDueForHold(now: Date): Visit[] {
  const until = new Date(now.getTime() + VISIT_RULES.holdLeadDays * 86_400_000).toISOString();
  return all<Visit>(`${SELECT} WHERE v.status IN ('scheduled', 'unconfirmed') AND v.starts_at > ? AND v.starts_at <= ? ORDER BY v.starts_at`, now.toISOString(), until);
}

export function listHeldWithExpiry(): Visit[] {
  return all<Visit>(`${SELECT} WHERE v.status = 'confirmed' AND v.hold_expires_at IS NOT NULL AND v.hold_expires_at < v.ends_at`);
}

/** Visits whose window opened without a hold: they never went ahead on Fixture. */
export function listLapsed(now: Date): Visit[] {
  return all<Visit>(`${SELECT} WHERE v.status IN ('scheduled', 'unconfirmed') AND v.starts_at <= ?`, now.toISOString());
}

/** Open visits from now on for one introduction, for ending it. */
export function listOpenFrom(introductionId: string, now: Date): Visit[] {
  return all<Visit>(`${SELECT} WHERE v.introduction_id = ? AND v.status IN ${OPEN} AND v.starts_at > ? ORDER BY v.starts_at`, introductionId, now.toISOString());
}

export function listOpenForHousehold(householdId: string, now: Date): Visit[] {
  return all<Visit>(`${SELECT} WHERE i.household_id = ? AND v.status IN ('scheduled', 'unconfirmed') AND v.starts_at > ? ORDER BY v.starts_at`, householdId, now.toISOString());
}

export function listWaitingOnPro(cleanerId: string, now: Date): Visit[] {
  return all<Visit>(`${SELECT} WHERE v.cleaner_id = ? AND v.status IN ('scheduled', 'unconfirmed') AND v.starts_at > ? ORDER BY v.starts_at`, cleanerId, now.toISOString());
}

export function recordHoldAttempt(id: string, attempt: number, at: Date): void {
  run("UPDATE visits SET hold_attempts = ?, hold_attempted_at = ?, updated_at = ? WHERE id = ?", attempt, at.toISOString(), nowIso(), id);
}

export function markConfirmed(id: string, paymentIntentId: string, expiresAt: string | null, at: Date): void {
  run(
    "UPDATE visits SET status = 'confirmed', problem = NULL, problem_detail = '', payment_intent_id = ?, hold_expires_at = ?, held_at = COALESCE(held_at, ?), updated_at = ? WHERE id = ?",
    paymentIntentId,
    expiresAt,
    at.toISOString(),
    nowIso(),
    id,
  );
}

export function markUnconfirmed(id: string, problem: HoldProblem, detail: string, paymentIntentId: string | null): void {
  run("UPDATE visits SET status = 'unconfirmed', problem = ?, problem_detail = ?, payment_intent_id = ?, hold_expires_at = NULL, updated_at = ? WHERE id = ?", problem, detail, paymentIntentId, nowIso(), id);
}

export function markCompleted(id: string, capturedPence: number, feePence: number, at: Date): void {
  run("UPDATE visits SET status = 'completed', captured_pence = ?, fee_captured_pence = ?, captured_at = ?, updated_at = ? WHERE id = ?", capturedPence, feePence, at.toISOString(), nowIso(), id);
}

export function markCancelled(id: string, by: Canceller, late: boolean, capturedPence: number, feePence: number, at: Date): void {
  run(
    `UPDATE visits SET status = 'cancelled', cancelled_by = ?, cancelled_late = ?, cancelled_at = ?, captured_pence = ?, fee_captured_pence = ?,
       captured_at = CASE WHEN ? > 0 THEN ? ELSE captured_at END, updated_at = ? WHERE id = ?`,
    by,
    late ? 1 : 0,
    at.toISOString(),
    capturedPence,
    feePence,
    capturedPence,
    at.toISOString(),
    nowIso(),
    id,
  );
}

/** A replaced hold: back to scheduled, so the round places a new one. */
export function clearHold(id: string): void {
  run("UPDATE visits SET status = 'scheduled', payment_intent_id = NULL, hold_expires_at = NULL, updated_at = ? WHERE id = ?", nowIso(), id);
}

export function markEventSeen(id: string, type: string): boolean {
  const r = run("INSERT OR IGNORE INTO stripe_events (id, type, received_at) VALUES (?, ?, ?)", id, type, nowIso());
  return Number(r.changes) > 0;
}

/** Takes back markEventSeen for an event whose handling threw, so the retry Stripe sends is handled. */
export function forgetEvent(id: string): void {
  run("DELETE FROM stripe_events WHERE id = ?", id);
}

export const COVER_BOOST_DAYS = 28;

/** Cover visits each pro took in the last COVER_BOOST_DAYS days and did not drop: the matcher's temporary boost. */
export function countRecentCovers(now: Date = new Date()): Map<string, number> {
  const since = new Date(now.getTime() - COVER_BOOST_DAYS * 86_400_000).toISOString();
  const rows = all<{ cleaner_id: string; n: number }>(
    "SELECT cleaner_id, COUNT(*) AS n FROM visits WHERE cover_for IS NOT NULL AND created_at >= ? AND NOT (status = 'cancelled' AND cancelled_by = 'pro') GROUP BY cleaner_id",
    since,
  );
  return new Map(rows.map((r) => [r.cleaner_id, Number(r.n)]));
}
