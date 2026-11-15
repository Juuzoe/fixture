import "server-only";
import { all, one, run, transaction } from "@/server/db/connection";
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
  /** Set when the household skipped this one visit in good time. The visit is closed as cancelled by the household. */
  skipped_at: string | null;
  /** Set on a moved visit: the start it was planned on. */
  moved_from: string | null;
  /** When the household said nobody came, what they wrote, and where the money stood: see the migration. */
  no_show_reported_at: string | null;
  no_show_note: string;
  no_show_money: NoShowMoney | null;
  no_show_resolved_at: string | null;
  created_at: string;
  updated_at: string;
  household_id: string;
  service: ServiceId;
  /** The window this visit is in: the introduction's, or the one it was moved to. */
  window: Window;
  /** The arrangement's own slot and rhythm, which a moved visit leaves. */
  intro_day: Day;
  intro_window: Window;
  intro_frequency: Frequency;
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
  /** 1 on a visit its pro cancelled whose cover the household then skipped or cancelled: nobody is wanted for it any more. */
  cover_called_off: number;
  /** The household's open request to move this visit, if there is one. */
  move_id: string | null;
  move_to_starts_at: string | null;
  move_to_window: Window | null;
  move_note: string | null;
};

export type NoShowMoney = "released" | "captured";

/**
 * A cover visit (alias c) the household itself skipped or cancelled. The visit it covered is then answered: the
 * household said it wants nobody that day, so it is not waiting for cover and must not be given a second one.
 */
const COVER_CALLED_OFF = "c.status = 'cancelled' AND c.cancelled_by = 'household'";

// A cover visit happens when the visit it covers was due, so it takes that visit's moved window before the arrangement's.
const SELECT = `SELECT v.*, i.household_id, i.service,
    COALESCE(v.moved_window, (SELECT o.moved_window FROM visits o WHERE o.id = v.cover_for), i.window) AS window, i.day AS intro_day, i.window AS intro_window,
    i.frequency AS intro_frequency, i.cleaner_id AS intro_cleaner_id, i.status AS intro_status,
    hu.name AS household_name, hu.phone AS household_phone, hp.district AS household_district, hp.postcode AS household_postcode,
    hp.address_line AS household_address_line, cu.name AS cleaner_name, cu.phone AS cleaner_phone,
    (SELECT c.id FROM visits c WHERE c.cover_for = v.id AND c.status != 'cancelled' LIMIT 1) AS covered_by,
    EXISTS (SELECT 1 FROM visits c WHERE c.cover_for = v.id AND ${COVER_CALLED_OFF}) AS cover_called_off,
    mv.id AS move_id, mv.to_starts_at AS move_to_starts_at, mv.to_window AS move_to_window, mv.note AS move_note
  FROM visits v
  JOIN introductions i ON i.id = v.introduction_id
  JOIN users hu ON hu.id = i.household_id
  JOIN household_profiles hp ON hp.user_id = i.household_id
  JOIN users cu ON cu.id = v.cleaner_id
  LEFT JOIN visit_moves mv ON mv.visit_id = v.id AND mv.status = 'requested'`;

const OPEN = "('scheduled', 'confirmed', 'unconfirmed')";

export function getVisit(id: string): Visit | null {
  return one<Visit>(`${SELECT} WHERE v.id = ?`, id) ?? null;
}

/** Whether an arrangement already has a visit going ahead at this start, planned or a cover: one slot, one visit. */
export function hasLiveVisitAt(introductionId: string, startsAt: string): boolean {
  return Boolean(one(`SELECT 1 AS x FROM visits WHERE introduction_id = ? AND starts_at = ? AND status IN ${OPEN}`, introductionId, startsAt));
}

export function findVisitByIntent(paymentIntentId: string): Visit | null {
  return one<Visit>(`${SELECT} WHERE v.payment_intent_id = ?`, paymentIntentId) ?? null;
}

export function listVisitsForIntroduction(introductionId: string): Visit[] {
  return all<Visit>(`${SELECT} WHERE v.introduction_id = ? ORDER BY v.starts_at, v.cover_for IS NOT NULL`, introductionId);
}

/**
 * The visits a pro is down to do from now, across their introductions and the covers they took, with the ones a
 * household skipped left in, so the pro sees not to go. A skip in an arrangement that has since ended is left out:
 * the ending already told them.
 */
export function listUpcomingForCleaner(cleanerId: string, now: Date, days = 14): Visit[] {
  const until = new Date(now.getTime() + days * 86_400_000).toISOString();
  return all<Visit>(
    `${SELECT} WHERE v.cleaner_id = ? AND (v.status IN ${OPEN} OR (v.skipped_at IS NOT NULL AND i.status = 'accepted')) AND v.ends_at > ? AND v.starts_at <= ? ORDER BY v.starts_at`,
    cleanerId,
    now.toISOString(),
    until,
  );
}

/** A pro's visits with a move waiting for their answer, however far off. */
export function listMovesWaitingForCleaner(cleanerId: string): Visit[] {
  return all<Visit>(`${SELECT} WHERE v.cleaner_id = ? AND mv.id IS NOT NULL AND v.status IN ${OPEN} ORDER BY v.starts_at`, cleanerId);
}

/** The visits a household reported as missed in the last few weeks, newest first: the pro's side of a no-show. */
export function listReportedForCleaner(cleanerId: string, now: Date, days = 28): Visit[] {
  const since = new Date(now.getTime() - days * 86_400_000).toISOString();
  return all<Visit>(`${SELECT} WHERE v.cleaner_id = ? AND v.no_show_reported_at >= ? ORDER BY v.no_show_reported_at DESC`, cleanerId, since);
}

/** A household's visits inside the hold window that are not confirmed: the ones it can fix. */
export function listUnconfirmedForHousehold(householdId: string, now: Date): Visit[] {
  const until = new Date(now.getTime() + VISIT_RULES.holdLeadDays * 86_400_000).toISOString();
  return all<Visit>(`${SELECT} WHERE i.household_id = ? AND v.status = 'unconfirmed' AND v.starts_at > ? AND v.starts_at <= ? ORDER BY v.starts_at`, householdId, now.toISOString(), until);
}

/**
 * The admin's list: visits a household reported as missed and the admin has not cleared, first; then holds that failed
 * inside the hold window, and visits a pro cancelled that nobody covers yet.
 */
export function listNeedingFixture(now: Date, limit = 20): Visit[] {
  const until = new Date(now.getTime() + VISIT_RULES.holdLeadDays * 86_400_000).toISOString();
  return all<Visit>(
    `${SELECT} WHERE (v.no_show_reported_at IS NOT NULL AND v.no_show_resolved_at IS NULL)
       OR (v.starts_at > ? AND (
         (v.status = 'unconfirmed' AND v.starts_at <= ?)
         OR (v.status = 'cancelled' AND v.cancelled_by = 'pro' AND v.no_show_reported_at IS NULL AND v.cover_for IS NULL AND i.status = 'accepted'
             AND NOT EXISTS (SELECT 1 FROM visits c WHERE c.cover_for = v.id AND (c.status != 'cancelled' OR (${COVER_CALLED_OFF}))))
       ))
     ORDER BY v.no_show_reported_at IS NULL, v.starts_at LIMIT ?`,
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

/**
 * The start of the last visit planned for an introduction, not counting covers. A moved visit counts where it was
 * planned, not where it went, or the rhythm would follow it to another weekday.
 */
export function lastPlannedStart(introductionId: string): string | null {
  return one<{ s: string | null }>("SELECT MAX(COALESCE(moved_from, starts_at)) AS s FROM visits WHERE introduction_id = ? AND cover_for IS NULL", introductionId)?.s ?? null;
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
  transaction(() => cancelRows(id, by, late, capturedPence, feePence, at));
}

/** The two writes of a cancellation. Its callers wrap it, with whatever else they record, in one transaction. */
function cancelRows(id: string, by: Canceller, late: boolean, capturedPence: number, feePence: number, at: Date): void {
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
  // A visit that is off cannot be moved: a request still waiting for the pro goes with it.
  closeOpenMove(id, "withdrawn", at);
}

/** A household's skip: closed as its own cancellation in good time, with nothing taken. */
export function markSkipped(id: string, at: Date): void {
  // One transaction: a skip half-written is a plain cancellation, and its pro would never be told it was a skip.
  transaction(() => {
    cancelRows(id, "household", false, 0, 0, at);
    run("UPDATE visits SET skipped_at = ?, updated_at = ? WHERE id = ?", at.toISOString(), nowIso(), id);
  });
}

/**
 * A household's report that nobody came. With the hold released the visit is closed as cancelled by its pro, which is
 * what it costs the household: nothing. Already captured, the visit stays completed and only carries the report.
 */
export function markNoShow(id: string, money: NoShowMoney, note: string, at: Date): void {
  // One transaction: half-written, a released no-show is a pro's cancellation with no report, and never reaches the board.
  transaction(() => {
    if (money === "released") cancelRows(id, "pro", false, 0, 0, at);
    run("UPDATE visits SET no_show_reported_at = ?, no_show_note = ?, no_show_money = ?, updated_at = ? WHERE id = ?", at.toISOString(), note, money, nowIso(), id);
  });
}

/** The admin has dealt with a reported no-show: it leaves the board and stays on the visit. */
export function resolveNoShow(id: string, at: Date): boolean {
  const r = run("UPDATE visits SET no_show_resolved_at = ?, updated_at = ? WHERE id = ? AND no_show_reported_at IS NOT NULL AND no_show_resolved_at IS NULL", at.toISOString(), nowIso(), id);
  return Number(r.changes) > 0;
}

export type MoveStatus = "requested" | "accepted" | "declined" | "withdrawn" | "lapsed";

export type VisitMove = {
  id: string;
  visit_id: string;
  from_starts_at: string;
  to_starts_at: string;
  to_ends_at: string;
  to_window: Window;
  note: string;
  status: MoveStatus;
  created_at: string;
  answered_at: string | null;
};

export function getMove(id: string): VisitMove | null {
  return one<VisitMove>("SELECT * FROM visit_moves WHERE id = ?", id) ?? null;
}

/** Every move still waiting for its pro: the payment round lapses the ones whose time to answer has gone. */
export function listOpenMoves(): VisitMove[] {
  return all<VisitMove>("SELECT * FROM visit_moves WHERE status = 'requested' ORDER BY created_at");
}

/** How many times a move has been asked for one visit, whatever became of each request. */
export function countMovesFor(visitId: string): number {
  return Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM visit_moves WHERE visit_id = ?", visitId)?.n ?? 0);
}

/** Null when the visit already has a request waiting: one at a time. */
export function insertMove(input: { visitId: string; fromStartsAt: string; toStartsAt: string; toEndsAt: string; toWindow: Window; note: string; at: Date }): string | null {
  const id = newId();
  const r = run(
    "INSERT OR IGNORE INTO visit_moves (id, visit_id, from_starts_at, to_starts_at, to_ends_at, to_window, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    id,
    input.visitId,
    input.fromStartsAt,
    input.toStartsAt,
    input.toEndsAt,
    input.toWindow,
    input.note,
    input.at.toISOString(),
  );
  return Number(r.changes) > 0 ? id : null;
}

export function setMoveStatus(id: string, status: Exclude<MoveStatus, "requested">, at: Date): void {
  run("UPDATE visit_moves SET status = ?, answered_at = ? WHERE id = ? AND status = 'requested'", status, at.toISOString(), id);
}

function closeOpenMove(visitId: string, status: Exclude<MoveStatus, "requested">, at: Date): void {
  run("UPDATE visit_moves SET status = ?, answered_at = ? WHERE visit_id = ? AND status = 'requested'", status, at.toISOString(), visitId);
}

/**
 * Puts a visit in the window its pro agreed to. Its price, its hold and its place in the rhythm stay as they were:
 * the first start it was planned on is kept, and the payment round replaces a hold that would now lapse too soon.
 * A visit moved back to the start it was planned on is no longer a moved visit, and stops saying so.
 * False when another visit of the same arrangement already starts then.
 */
export function moveVisitTo(id: string, startsAt: string, endsAt: string, window: Window): boolean {
  try {
    // Every right-hand side reads the row as it was before this statement.
    run(
      `UPDATE visits SET
         moved_from = CASE WHEN COALESCE(moved_from, starts_at) = ? THEN NULL ELSE COALESCE(moved_from, starts_at) END,
         moved_window = CASE WHEN COALESCE(moved_from, starts_at) = ? THEN NULL ELSE ? END,
         starts_at = ?, ends_at = ?, updated_at = ? WHERE id = ?`,
      startsAt,
      startsAt,
      window,
      startsAt,
      endsAt,
      nowIso(),
      id,
    );
    return true;
  } catch {
    return false;
  }
}

/** The pro's other visits that are still on and touch a stretch of time: what a move must not land on. */
export function listBusy(cleanerId: string, exceptVisitId: string, from: string, to: string): Array<{ startsAt: string; endsAt: string }> {
  return all<{ startsAt: string; endsAt: string }>(
    `SELECT starts_at AS startsAt, ends_at AS endsAt FROM visits WHERE cleaner_id = ? AND id != ? AND status IN ${OPEN} AND starts_at < ? AND ends_at > ?`,
    cleanerId,
    exceptVisitId,
    to,
    from,
  );
}

/** The pro's other accepted arrangements, each with the start its last planned visit was planned on. */
export function listOtherArrangements(cleanerId: string, exceptIntroductionId: string): Array<{ day: Day; window: Window; frequency: Frequency; last_planned: string | null }> {
  return all<{ day: Day; window: Window; frequency: Frequency; last_planned: string | null }>(
    `SELECT i.day, i.window, i.frequency,
        (SELECT MAX(COALESCE(v.moved_from, v.starts_at)) FROM visits v WHERE v.introduction_id = i.id AND v.cover_for IS NULL) AS last_planned
       FROM introductions i WHERE i.cleaner_id = ? AND i.status = 'accepted' AND i.id != ?`,
    cleanerId,
    exceptIntroductionId,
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
