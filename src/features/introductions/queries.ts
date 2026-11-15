import "server-only";
import { all, one, run } from "@/server/db/connection";
import { newId, nowIso } from "@/lib/ids";
import type { ServiceId } from "@/lib/services";
import type { Day, Frequency, Window } from "@/lib/slots";

export type IntroductionStatus = "requested" | "accepted" | "declined" | "withdrawn" | "ended";

export type Introduction = {
  id: string;
  household_id: string;
  cleaner_id: string;
  service: ServiceId;
  day: Day;
  window: Window;
  hours: number;
  frequency: Frequency;
  rate_pence: number;
  /** Fixture's fee, locked when the introduction was asked for: per hour, and for one visit after the minimum. */
  fee_pence: number;
  fee_visit_pence: number;
  household_note: string;
  cleaner_note: string;
  status: IntroductionStatus;
  created_by: "household" | "admin";
  created_at: string;
  updated_at: string;
  decided_at: string | null;
  household_name: string;
  household_phone: string;
  household_postcode: string;
  household_district: string;
  household_address_line: string;
  household_notes: string;
  cleaner_name: string;
  cleaner_phone: string;
  cleaner_headline: string;
};

const SELECT = `SELECT i.*,
    hu.name AS household_name, hu.phone AS household_phone, hp.postcode AS household_postcode, hp.district AS household_district,
    hp.address_line AS household_address_line, hp.notes AS household_notes,
    cu.name AS cleaner_name, cu.phone AS cleaner_phone, cp.headline AS cleaner_headline
  FROM introductions i
  JOIN users hu ON hu.id = i.household_id
  JOIN household_profiles hp ON hp.user_id = i.household_id
  JOIN users cu ON cu.id = i.cleaner_id
  JOIN cleaner_profiles cp ON cp.user_id = i.cleaner_id`;

export function getIntroduction(id: string): Introduction | null {
  return one<Introduction>(`${SELECT} WHERE i.id = ?`, id) ?? null;
}

export function listForHousehold(householdId: string): Introduction[] {
  return all<Introduction>(`${SELECT} WHERE i.household_id = ? ORDER BY i.created_at DESC`, householdId);
}

export function listForCleaner(cleanerId: string): Introduction[] {
  return all<Introduction>(`${SELECT} WHERE i.cleaner_id = ? ORDER BY CASE i.status WHEN 'requested' THEN 0 WHEN 'accepted' THEN 1 ELSE 2 END, i.created_at DESC`, cleanerId);
}

export function findOpenBetween(householdId: string, cleanerId: string, service: ServiceId): Introduction | null {
  return (
    one<Introduction>(`${SELECT} WHERE i.household_id = ? AND i.cleaner_id = ? AND i.service = ? AND i.status IN ('requested', 'accepted')`, householdId, cleanerId, service) ?? null
  );
}

/** How many times this household has asked this pro since `since`, whatever came of each request. */
export function countAsksBetween(householdId: string, cleanerId: string, since: string): number {
  return (
    one<{ n: number }>("SELECT COUNT(*) AS n FROM introductions WHERE household_id = ? AND cleaner_id = ? AND created_by = 'household' AND created_at > ?", householdId, cleanerId, since)
      ?.n ?? 0
  );
}

export function createIntroduction(input: {
  householdId: string;
  cleanerId: string;
  service: ServiceId;
  day: Day;
  window: Window;
  hours: number;
  frequency: Frequency;
  ratePence: number;
  feePerHourPence: number;
  feeVisitPence: number;
  note: string;
  createdBy: "household" | "admin";
}): string {
  const id = newId();
  const now = nowIso();
  run(
    `INSERT INTO introductions (id, household_id, cleaner_id, service, day, window, hours, frequency, rate_pence, fee_pence, fee_visit_pence, household_note, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', ?, ?, ?)`,
    id,
    input.householdId,
    input.cleanerId,
    input.service,
    input.day,
    input.window,
    input.hours,
    input.frequency,
    input.ratePence,
    input.feePerHourPence,
    input.feeVisitPence,
    input.note,
    input.createdBy,
    now,
    now,
  );
  return id;
}

export function setIntroductionStatus(id: string, status: IntroductionStatus, cleanerNote?: string): void {
  const now = nowIso();
  if (cleanerNote !== undefined) {
    run("UPDATE introductions SET status = ?, cleaner_note = ?, decided_at = ?, updated_at = ? WHERE id = ?", status, cleanerNote, now, now, id);
  } else {
    run("UPDATE introductions SET status = ?, decided_at = ?, updated_at = ? WHERE id = ?", status, now, now, id);
  }
}

export function listAllIntroductions(opts: { status?: IntroductionStatus; page?: number; pageSize?: number }): { rows: Introduction[]; total: number; totalUnfiltered: number } {
  const where = opts.status ? "WHERE i.status = ?" : "";
  const params: Array<string | number> = opts.status ? [opts.status] : [];
  const pageSize = opts.pageSize ?? 25;
  const page = Math.max(1, opts.page ?? 1);
  const total = Number(one<{ n: number }>(`SELECT COUNT(*) AS n FROM introductions i ${where}`, ...params)?.n ?? 0);
  const totalUnfiltered = Number(one<{ n: number }>("SELECT COUNT(*) AS n FROM introductions")?.n ?? 0);
  const rows = all<Introduction>(`${SELECT} ${where} ORDER BY i.created_at DESC LIMIT ? OFFSET ?`, ...params, pageSize, (page - 1) * pageSize);
  return { rows, total, totalUnfiltered };
}

export function countIntroductionsByStatus(): Record<IntroductionStatus, number> {
  const rows = all<{ status: IntroductionStatus; n: number }>("SELECT status, COUNT(*) AS n FROM introductions GROUP BY status");
  const out: Record<IntroductionStatus, number> = { requested: 0, accepted: 0, declined: 0, withdrawn: 0, ended: 0 };
  for (const r of rows) out[r.status] = Number(r.n);
  return out;
}

/** Requests the cleaner has not answered within the given hours: the admin's nudge list. */
export function listWaitingLongerThan(hours: number, limit = 20): Introduction[] {
  const cutoff = new Date(Date.now() - hours * 3_600_000).toISOString();
  return all<Introduction>(`${SELECT} WHERE i.status = 'requested' AND i.created_at < ? ORDER BY i.created_at ASC LIMIT ?`, cutoff, limit);
}

export function listForCleanerAsAdmin(cleanerId: string): Introduction[] {
  return listForCleaner(cleanerId);
}

/** How many households each pro has an accepted introduction with: the "regular households" proof point. */
export function countRegularsByCleaner(): Map<string, number> {
  const rows = all<{ cleaner_id: string; n: number }>(
    "SELECT cleaner_id, COUNT(DISTINCT household_id) AS n FROM introductions WHERE status = 'accepted' GROUP BY cleaner_id",
  );
  return new Map(rows.map((r) => [r.cleaner_id, Number(r.n)]));
}
