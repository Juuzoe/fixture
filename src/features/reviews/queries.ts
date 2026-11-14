import "server-only";
import { all, one, run } from "@/server/db/connection";
import { newId, nowIso } from "@/lib/ids";
import type { ServiceId } from "@/lib/services";
import { summaryFromTotals, type RatingSummary } from "./rules";

export type Review = {
  id: string;
  introduction_id: string;
  rating: number;
  body: string;
  /** 1 once the admin has hidden it. */
  hidden: number;
  hidden_reason: string;
  hidden_at: string | null;
  created_at: string;
  updated_at: string;
  household_id: string;
  household_name: string;
  cleaner_id: string;
  cleaner_name: string;
  service: ServiceId;
};

// Who wrote it and who it is about come from the introduction, every time.
const SELECT = `SELECT r.*, i.household_id, i.cleaner_id, i.service, hu.name AS household_name, cu.name AS cleaner_name
  FROM reviews r
  JOIN introductions i ON i.id = r.introduction_id
  JOIN users hu ON hu.id = i.household_id
  JOIN users cu ON cu.id = i.cleaner_id`;

export function getReview(id: string): Review | null {
  return one<Review>(`${SELECT} WHERE r.id = ?`, id) ?? null;
}

export function getReviewForIntroduction(introductionId: string): Review | null {
  return one<Review>(`${SELECT} WHERE r.introduction_id = ?`, introductionId) ?? null;
}

/**
 * The introduction's visits that happened and were paid for (the hold captured) with its own pro. A visit another pro
 * covered is left out: it was not a visit with the pro this introduction's review is about.
 */
export function countPaidVisits(introductionId: string): number {
  return Number(
    one<{ n: number }>(
      `SELECT COUNT(*) AS n FROM visits v JOIN introductions i ON i.id = v.introduction_id
        WHERE v.introduction_id = ? AND v.status = 'completed' AND v.cleaner_id = i.cleaner_id`,
      introductionId,
    )?.n ?? 0,
  );
}

/** Writes the household's review, or changes the one it wrote: one per introduction, kept by the table. */
export function saveReview(introductionId: string, rating: number, body: string): void {
  const now = nowIso();
  run(
    `INSERT INTO reviews (id, introduction_id, rating, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(introduction_id) DO UPDATE SET rating = excluded.rating, body = excluded.body, updated_at = excluded.updated_at`,
    newId(),
    introductionId,
    rating,
    body,
    now,
    now,
  );
}

/** What a profile lists: the reviews the admin has not hidden, newest first. */
export function listVisibleForCleaner(cleanerId: string, limit = 20): Review[] {
  return all<Review>(`${SELECT} WHERE i.cleaner_id = ? AND r.hidden = 0 ORDER BY r.created_at DESC LIMIT ?`, cleanerId, limit);
}

/** The admin's list: every review of the pro, hidden ones included. */
export function listAllForCleaner(cleanerId: string): Review[] {
  return all<Review>(`${SELECT} WHERE i.cleaner_id = ? ORDER BY r.created_at DESC`, cleanerId);
}

/** Each pro's score from their visible reviews. A pro with none is not in the map. */
export function summariesByCleaner(): Map<string, RatingSummary> {
  const rows = all<{ cleaner_id: string; n: number; total: number }>(
    `SELECT i.cleaner_id, COUNT(*) AS n, SUM(r.rating) AS total FROM reviews r JOIN introductions i ON i.id = r.introduction_id
      WHERE r.hidden = 0 GROUP BY i.cleaner_id`,
  );
  const out = new Map<string, RatingSummary>();
  for (const r of rows) {
    const s = summaryFromTotals(Number(r.n), Number(r.total));
    if (s) out.set(r.cleaner_id, s);
  }
  return out;
}

export function summaryForCleaner(cleanerId: string): RatingSummary | null {
  const r = one<{ n: number; total: number | null }>(
    `SELECT COUNT(*) AS n, SUM(r.rating) AS total FROM reviews r JOIN introductions i ON i.id = r.introduction_id
      WHERE r.hidden = 0 AND i.cleaner_id = ?`,
    cleanerId,
  );
  return r ? summaryFromTotals(Number(r.n), Number(r.total ?? 0)) : null;
}

/** Paid visits each pro has done through Fixture, covers included: a pro with none is new here. */
export function countPaidVisitsByCleaner(): Map<string, number> {
  const rows = all<{ cleaner_id: string; n: number }>("SELECT cleaner_id, COUNT(*) AS n FROM visits WHERE status = 'completed' GROUP BY cleaner_id");
  return new Map(rows.map((r) => [r.cleaner_id, Number(r.n)]));
}

/** Hides a review with its reason, or shows it again. Shown again, it keeps when it was last hidden and why: the record of a decision outlasts the decision. */
export function setReviewHidden(id: string, hidden: boolean, reason: string): void {
  if (hidden) run("UPDATE reviews SET hidden = 1, hidden_reason = ?, hidden_at = ? WHERE id = ?", reason, nowIso(), id);
  else run("UPDATE reviews SET hidden = 0 WHERE id = ?", id);
}
