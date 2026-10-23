import "server-only";
import { all, one } from "@/server/db/connection";
import { serviceById, SERVICES, type ServiceId } from "@/lib/services";
import type { Frequency } from "@/lib/slots";

const daysAgoIso = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
const n = (sql: string, ...params: Array<string | number>) => Number(one<{ n: number }>(sql, ...params)?.n ?? 0);

/** Average visits a month for each rhythm; one-off work is counted separately. */
const VISITS_A_MONTH: Record<Frequency, number> = { weekly: 52 / 12, fortnightly: 26 / 12, monthly: 13 / 12, once: 0 };

export type Headline = {
  households: number;
  householdsNew30: number;
  prosApproved: number;
  prosToVet: number;
  active: number;
  waiting: number;
  waitingOver48h: number;
  /** Accepted over answered, last 90 days; null when nothing was answered. */
  acceptRate: number | null;
  /** Accepted arrangements still running over all that were ever accepted. */
  stillRunning: number | null;
  waitlist: number;
};

export function headline(): Headline {
  const accepted90 = n("SELECT COUNT(*) AS n FROM introductions WHERE decided_at >= ? AND status IN ('accepted', 'ended')", daysAgoIso(90));
  const declined90 = n("SELECT COUNT(*) AS n FROM introductions WHERE decided_at >= ? AND status = 'declined'", daysAgoIso(90));
  const active = n("SELECT COUNT(*) AS n FROM introductions WHERE status = 'accepted'");
  const ended = n("SELECT COUNT(*) AS n FROM introductions WHERE status = 'ended'");
  return {
    households: n("SELECT COUNT(*) AS n FROM users WHERE role = 'household'"),
    householdsNew30: n("SELECT COUNT(*) AS n FROM users WHERE role = 'household' AND created_at >= ?", daysAgoIso(30)),
    prosApproved: n("SELECT COUNT(*) AS n FROM cleaner_profiles WHERE status = 'approved'"),
    prosToVet: n("SELECT COUNT(*) AS n FROM cleaner_profiles WHERE status = 'pending'"),
    active,
    waiting: n("SELECT COUNT(*) AS n FROM introductions WHERE status = 'requested'"),
    waitingOver48h: n("SELECT COUNT(*) AS n FROM introductions WHERE status = 'requested' AND created_at < ?", daysAgoIso(2)),
    acceptRate: accepted90 + declined90 ? accepted90 / (accepted90 + declined90) : null,
    stillRunning: active + ended ? active / (active + ended) : null,
    waitlist: n("SELECT COUNT(*) AS n FROM waitlist"),
  };
}

export type Money = {
  /** Fixture's fee from running recurring arrangements, a month. */
  recurringFeePerMonth: number;
  /** What pros earn from them, a month. */
  recurringProPerMonth: number;
  /** One-off visits accepted in the last 30 days. */
  oneOffFee30: number;
  oneOffPro30: number;
  /** Average fee an hour across running arrangements. */
  averageFeePerHour: number | null;
};

/** Booked, not collected: payments are not live yet, so these are the run rate of accepted introductions. */
export function money(): Money {
  const running = all<{ frequency: Frequency; fee: number; share: number; hours: number; fee_pence: number }>(
    "SELECT frequency, fee_visit_pence AS fee, rate_pence * hours AS share, hours, fee_pence FROM introductions WHERE status = 'accepted'",
  );
  let recurringFeePerMonth = 0;
  let recurringProPerMonth = 0;
  let feeHours = 0;
  let hours = 0;
  for (const r of running) {
    recurringFeePerMonth += r.fee * VISITS_A_MONTH[r.frequency];
    recurringProPerMonth += r.share * VISITS_A_MONTH[r.frequency];
    feeHours += r.fee_pence * r.hours;
    hours += r.hours;
  }
  const oneOff = one<{ fee: number | null; share: number | null }>(
    "SELECT SUM(fee_visit_pence) AS fee, SUM(rate_pence * hours) AS share FROM introductions WHERE frequency = 'once' AND status IN ('accepted', 'ended') AND decided_at >= ?",
    daysAgoIso(30),
  );
  return {
    recurringFeePerMonth: Math.round(recurringFeePerMonth),
    recurringProPerMonth: Math.round(recurringProPerMonth),
    oneOffFee30: Math.round(oneOff?.fee ?? 0),
    oneOffPro30: Math.round(oneOff?.share ?? 0),
    averageFeePerHour: hours ? Math.round(feeHours / hours) : null,
  };
}

export type FunnelStep = { label: string; value: number };

/** Households who joined in the last 30 days, and how far they got. */
export function funnel30(): FunnelStep[] {
  const since = daysAgoIso(30);
  const joined = n("SELECT COUNT(*) AS n FROM users WHERE role = 'household' AND created_at >= ?", since);
  const slots = n(
    "SELECT COUNT(*) AS n FROM users u JOIN household_profiles hp ON hp.user_id = u.id WHERE u.role = 'household' AND u.created_at >= ? AND hp.slots <> '[]'",
    since,
  );
  const asked = n("SELECT COUNT(DISTINCT i.household_id) AS n FROM introductions i JOIN users u ON u.id = i.household_id WHERE u.created_at >= ?", since);
  const accepted = n(
    "SELECT COUNT(DISTINCT i.household_id) AS n FROM introductions i JOIN users u ON u.id = i.household_id WHERE u.created_at >= ? AND i.status IN ('accepted', 'ended')",
    since,
  );
  return [
    { label: "Signed up", value: joined },
    { label: "Set their slots", value: slots },
    { label: "Asked a pro", value: asked },
    { label: "Had one accept", value: accepted },
  ];
}

export type WeekCount = { weekStart: string; asked: number; accepted: number };

/** Introductions asked for each week, the last eight weeks, oldest first. */
export function introductionsByWeek(weeks = 8): WeekCount[] {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7) - 7 * (weeks - 1));
  const rows = all<{ created_at: string; status: string }>("SELECT created_at, status FROM introductions WHERE created_at >= ?", start.toISOString());
  const out: WeekCount[] = Array.from({ length: weeks }, (_, i) => ({ weekStart: new Date(start.getTime() + i * 7 * 86_400_000).toISOString(), asked: 0, accepted: 0 }));
  for (const r of rows) {
    const i = Math.floor((new Date(r.created_at).getTime() - start.getTime()) / (7 * 86_400_000));
    if (i < 0 || i >= weeks) continue;
    out[i]!.asked += 1;
    if (r.status === "accepted" || r.status === "ended") out[i]!.accepted += 1;
  }
  return out;
}

export type ServiceRow = { id: ServiceId; name: string; active: number; requests30: number; acceptRate: number | null };

export function byService(): ServiceRow[] {
  const rows = all<{ service: ServiceId; active: number; requests30: number; accepted: number; declined: number }>(
    `SELECT service,
       SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) AS active,
       SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS requests30,
       SUM(CASE WHEN status IN ('accepted', 'ended') THEN 1 ELSE 0 END) AS accepted,
       SUM(CASE WHEN status = 'declined' THEN 1 ELSE 0 END) AS declined
     FROM introductions GROUP BY service`,
    daysAgoIso(30),
  );
  const by = new Map(rows.map((r) => [r.service, r]));
  return SERVICES.map((s) => {
    const r = by.get(s.id);
    const answered = Number(r?.accepted ?? 0) + Number(r?.declined ?? 0);
    return { id: s.id, name: serviceById(s.id).name, active: Number(r?.active ?? 0), requests30: Number(r?.requests30 ?? 0), acceptRate: answered ? Number(r!.accepted) / answered : null };
  });
}

export type DocAlert = { id: string; name: string; problem: string; due: string | null };

/** Approved pros whose insurance runs out within 30 days, or whose DBS is more than a year old. */
export function documentAlerts(): DocAlert[] {
  const soon = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
  const yearAgo = new Date(Date.now() - 365 * 86_400_000).toISOString().slice(0, 10);
  const rows = all<{ user_id: string; name: string; insurance_expires_on: string | null; dbs_issued_on: string | null }>(
    `SELECT c.user_id, u.name, c.insurance_expires_on, c.dbs_issued_on FROM cleaner_profiles c JOIN users u ON u.id = c.user_id
     WHERE c.status = 'approved' AND ((c.insurance_expires_on IS NOT NULL AND c.insurance_expires_on <= ?) OR (c.dbs_issued_on IS NOT NULL AND c.dbs_issued_on <= ?))
     ORDER BY u.name`,
    soon,
    yearAgo,
  );
  const out: DocAlert[] = [];
  for (const r of rows) {
    if (r.insurance_expires_on && r.insurance_expires_on <= soon) out.push({ id: r.user_id, name: r.name, problem: "Insurance runs out", due: r.insurance_expires_on });
    if (r.dbs_issued_on && r.dbs_issued_on <= yearAgo) out.push({ id: r.user_id, name: r.name, problem: "DBS over a year old", due: r.dbs_issued_on });
  }
  return out;
}

export type Signup = { id: string; name: string; role: "household" | "cleaner"; created_at: string };

export function recentSignups(limit = 8): Signup[] {
  return all<Signup>("SELECT id, name, role, created_at FROM users WHERE role IN ('household', 'cleaner') ORDER BY created_at DESC LIMIT ?", limit);
}
